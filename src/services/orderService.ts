// src/services/orderService.ts
import { Transaction, Op } from "sequelize";
import { sequelize } from "../config/connection/databaseConfig";
import { Wallet, User, QuestionModel as Question, Option, Position, LedgerEntry, Redemption } from "../model";
import { QuestionStatus as MarketStatus } from "../model/questionModel";
import { Order, OrderSide, OrderType, OrderStatus, TimeInForce } from "../model/order";
import { LMSR } from "../domain/lmsr";
import { BadRequestError, ConflictError, NotFoundError } from "../infra/error";
import { emitMarketPrices, emitOrderUpdate, emitTrade } from "../config/server/socket";
import { v4 as uuidv4 } from "uuid";

const LOCK = Transaction.LOCK.UPDATE;
const num = (x: string | number) => (typeof x === "string" ? parseFloat(x) : x);

// ---- fees / precision ----
const MONEY_EPS = 1e-12;
const FEE_RATE = Number(process.env.TRADE_FEE_RATE ?? 0.02); // 2%
const TREASURY_USER_ID = Number(process.env.TREASURY_USER_ID ?? 1);

// ================================
//  HELPER: Available Balance / Shares
// ================================

async function getOpenBuyCommitment(userId: number, tx: Transaction): Promise<number> {
  const orders = await Order.findAll({
    where: {
      userId,
      side: OrderSide.BUY,
      type: OrderType.LIMIT,
      status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] },
    },
    attributes: ["maxCost", "triggerPrice", "remainingShares"],
    transaction: tx,
  });

  return orders.reduce((sum, o) => {
    const shares = num(o.remainingShares);
    if (shares <= 0) return sum;

    const fromMaxCost = o.maxCost ? num(o.maxCost) : 0;
    const fromPrice =
      o.triggerPrice != null
        ? shares * num(o.triggerPrice) * (1 + FEE_RATE)
        : 0;

    return sum + Math.max(fromMaxCost, fromPrice);
  }, 0);
}

async function getOpenSellCommitment(
  userId: number,
  questionId: number,
  optionId: number,
  tx: Transaction
): Promise<number> {
  const orders = await Order.findAll({
    where: {
      userId,
      questionId,
      optionId,
      side: OrderSide.SELL,
      type: OrderType.LIMIT,
      status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] },
    },
    attributes: ["remainingShares"],
    transaction: tx,
  });

  return orders.reduce((sum, o) => sum + num(o.remainingShares), 0);
}

// ---------- helpers ----------
async function fetchState(questionId: number, tx: Transaction) {
  const [question, options] = await Promise.all([
    Question.findByPk(questionId, { transaction: tx, lock: LOCK }),
    Option.findAll({ where: { questionId }, order: [["index", "ASC"]], transaction: tx, lock: LOCK })
  ]);
  if (!question) throw new NotFoundError("Question not found");
  return { question, options };
}
function makeLmsr(question: Question) {
  return new LMSR(num(question.liquidity)); // your column is "liquidity"
}
function quantities(options: Option[]) { return options.map(o => num(o.quantity)); }

async function credit(userId: number, amount: number, reason: string, refId: string, tx: Transaction) {
  if (amount <= 0) return;
  const w = await Wallet.findOne({ where: { userId }, transaction: tx, lock: LOCK });
  if (!w) throw new ConflictError(`Wallet not found for user ${userId}`);
  const bal = num(w.balance);
  await w.update({ balance: String(bal + amount) }, { transaction: tx });
  await LedgerEntry.create({ userId, amount: String(amount), reason, refId }, { transaction: tx });
}
async function debit(userId: number, amount: number, reason: string, refId: string, tx: Transaction) {
  if (amount <= 0) return;
  const w = await Wallet.findOne({ where: { userId }, transaction: tx, lock: LOCK });
  if (!w) throw new ConflictError(`Wallet not found for user ${userId}`);
  const bal = num(w.balance);
  // const locked = num(w.lockedBalance);
  // if (lock) {
  //   if (bal + MONEY_EPS < amount) throw new ConflictError("Insufficient balance");
  //   await w.update({ balance: String(bal - amount), lockedBalance: String(locked + amount) }, { transaction: tx });
  // } else if (fromLocked) {
  //   if (locked + MONEY_EPS < amount) throw new ConflictError("Insufficient locked balance");
  //   await w.update({ lockedBalance: String(locked - amount) }, { transaction: tx });
  // } else {
  //   if (bal + MONEY_EPS < amount) throw new ConflictError("Insufficient balance");
  //   await w.update({ balance: String(bal - amount) }, { transaction: tx });
  // }
  if (bal + MONEY_EPS < amount) throw new ConflictError("Insufficient balance");
  await w.update({ balance: String(bal - amount) }, { transaction: tx });
  await LedgerEntry.create({ userId, amount: String(-amount), reason, refId }, { transaction: tx });
}
async function upsertPosition(userId: number, questionId: number, option: Option, deltaShares: number, tx: Transaction) {
  const [pos] = await Position.findOrCreate({
    where: { userId, questionId, optionId: option.id },
    defaults: { userId, questionId, optionId: option.id, shares: "0" },
    transaction: tx, lock: LOCK
  });
  const newShares = num(pos.shares) + deltaShares;
  if (newShares < -MONEY_EPS) throw new ConflictError("Position cannot go negative");
  await pos.update({ shares: String(Math.max(0, newShares)) }, { transaction: tx });
}
async function applyPoolDelta(option: Option, deltaShares: number, tx: Transaction) {
  const q = num(option.quantity);
  const newQ = q + deltaShares;
  if (newQ < -MONEY_EPS) throw new ConflictError("Pool quantity < 0");
  await option.update({ quantity: String(Math.max(0, newQ)) }, { transaction: tx });
}
async function emitPrices(questionId: number, options: Option[], lmsr: LMSR) {
  const q = quantities(options);
  const prices = lmsr.prices(q);
  emitMarketPrices(questionId, { questionId, q, prices, ts: Date.now() });
}

// payload validation (LIMIT guards)
function validateSubmitPayload(p: {
  side: OrderSide; type: OrderType; maxCost?: number; minProceeds?: number; atPrice?: string | number;
}) {
  if (p.type === OrderType.LIMIT) {
    const hasLimit = p.atPrice != null;
    if (p.side === OrderSide.BUY && !hasLimit && (p.maxCost == null || !(p.maxCost > 0))) {
      throw new BadRequestError("LIMIT BUY needs atPrice (limit) or maxCost");
    }
    if (p.side === OrderSide.SELL && !hasLimit && (p.minProceeds == null || !(p.minProceeds > 0))) {
      throw new BadRequestError("LIMIT SELL needs atPrice (limit) or minProceeds");
    }
  } else {
    if (p.maxCost != null || p.minProceeds != null || p.atPrice != null) {
      throw new BadRequestError("MARKET order must not include atPrice/maxCost/minProceeds");
    }
  }
}

// ---------- price/slippage helpers (NEW) ----------
function inferLimitPrice(side: OrderSide, ord: Order): number | null {
  if (ord.triggerPrice) return num(ord.triggerPrice); // explicit per-share limit
  const sRem = num(ord.remainingShares || ord.shares);
  if (sRem <= 0) return null;
  if (side === OrderSide.BUY) {
    return ord.maxCost ? num(ord.maxCost) / sRem : null;
  } else {
    return ord.minProceeds ? num(ord.minProceeds) / sRem : null;
  }
}
function evalBuyBlock(lmsr: LMSR, q: number[], k: number, shares: number) {
  const total = lmsr.buyCost(q, k, shares);   // gross before fee
  const fee = total * FEE_RATE;               // fee on buy
  const gross = total + fee;                  // user pays gross
  const avg = total / shares;                 // avg price/share before fee
  return { total, fee, gross, avg };
}
function evalSellBlock(lmsr: LMSR, q: number[], k: number, shares: number) {
  const proceeds = lmsr.sellProceeds(q, k, shares); // gross proceeds
  const fee = proceeds * FEE_RATE;                  // fee on sell
  const net = proceeds - fee;                       // user receives net
  const avg = proceeds / shares;                    // avg gross price/share
  return { proceeds, fee, net, avg };
}

// ---------- fees-aware fill functions ----------
/**
 * BUY:
 * - cost = LMSR buy cost
 * - fee  = cost * FEE_RATE
 * - user debited: (cost + fee)
 * - treasury credited: fee
 * Returns: { filledShares, spentGross, fee, avgPrice }
 */
async function fillBuy(
  userId: number, questionId: number, option: Option, lmsr: LMSR, options: Option[],
  desiredShares: number, budgetGuard: number | null, refOrderId: number, tx: Transaction
) {
  const k = option.index; const q = quantities(options);
  let sharesToFill = desiredShares;
  if (budgetGuard != null) {
    const affordable = lmsr.buySharesForBudget(q, k, budgetGuard);
    sharesToFill = Math.min(sharesToFill, affordable);
  }
  if (sharesToFill <= 0) return { filledShares: 0, spentGross: 0, fee: 0, avgPrice: 0 };

  const cost = lmsr.buyCost(q, k, sharesToFill);
  const fee = cost * FEE_RATE;
  const total = cost + fee;
  const avgPrice = cost / sharesToFill;

  // money legs
  await debit(userId, total, "ORDER_BUY", String(refOrderId), tx);
  // await debit(userId, fee, "FEE_BUY", String(refOrderId), tx);
  await credit(TREASURY_USER_ID, fee, "FEE_BUY", String(refOrderId), tx);

  // inventory & pool
  await upsertPosition(userId, questionId, option, +sharesToFill, tx);
  await applyPoolDelta(option, +sharesToFill, tx);

  return { filledShares: sharesToFill, spentGross: total, fee, avgPrice };
}

/**
 * SELL:
 * - proceeds = LMSR sell proceeds
 * - fee      = proceeds * FEE_RATE
 * - user credited: (proceeds - fee)
 * - treasury credited: fee
 * Returns: { filledShares, gotNet, fee, avgPrice }
 */
async function fillSell(
  userId: number, questionId: number, option: Option, lmsr: LMSR, options: Option[],
  desiredShares: number, proceedsGuard: number | null, userMaxSellable: number, refOrderId: number, tx: Transaction
) {
  const k = option.index; const q = quantities(options);
  let sharesToFill = Math.min(desiredShares, userMaxSellable, q[k]);
  if (sharesToFill <= 0) return { filledShares: 0, gotNet: 0, fee: 0, avgPrice: 0 };

  if (proceedsGuard != null) {
    const achievable = lmsr.sellSharesForProceeds(q, k, proceedsGuard, sharesToFill);
    sharesToFill = Math.min(sharesToFill, achievable);
  }
  if (sharesToFill <= 0) return { filledShares: 0, gotNet: 0, fee: 0, avgPrice: 0 };

  const proceeds = lmsr.sellProceeds(q, k, sharesToFill);
  const fee = proceeds * FEE_RATE;
  const net = proceeds - fee;
  const avgPrice = proceeds / sharesToFill;

  // inventory & pool first (burn)
  await upsertPosition(userId, questionId, option, -sharesToFill, tx);
  await applyPoolDelta(option, -sharesToFill, tx);

  // money legs
  await credit(userId, net, "ORDER_SELL", String(refOrderId), tx);
  await credit(TREASURY_USER_ID, fee, "FEE_SELL", String(refOrderId), tx);

  return { filledShares: sharesToFill, gotNet: net, fee, avgPrice };
}

export async function submitBracketOrder(payload: {
  userId: number;
  questionId: number;
  outcomeIndex: number;
  shares: number;
  takeProfitPrice?: number;  // Optional: target price for take profit (uses LIMIT SELL)
  stopLossPrice?: number;    // Optional: trigger price for stop loss (uses STOP SELL)
  timeInForce?: TimeInForce;
  idempotencyKey?: string | null;
}) {
  const { userId, questionId, outcomeIndex, shares, takeProfitPrice, stopLossPrice, timeInForce = TimeInForce.GTC, idempotencyKey = null } = payload;

  if (!takeProfitPrice && !stopLossPrice) {
    throw new BadRequestError("Must provide at least one of takeProfitPrice or stopLossPrice");
  }
  if (takeProfitPrice != null && (takeProfitPrice <= 0 || takeProfitPrice >= 1)) {
    throw new BadRequestError("takeProfitPrice must be between 0 and 1");
  }
  if (stopLossPrice != null && (stopLossPrice <= 0 || stopLossPrice >= 1)) {
    throw new BadRequestError("stopLossPrice must be between 0 and 1");
  }
  if (shares <= 0) {
    throw new BadRequestError("shares must be positive");
  }

  const orders: Order[] = [];
  await sequelize.transaction(
    { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
    async (tx) => {
      if (idempotencyKey) {
        const existing = await Order.findOne({ where: { idempotencyKey }, transaction: tx, lock: LOCK });
        if (existing) return [existing];  // Idempotent
      }

      const user = await User.findByPk(userId, { transaction: tx, lock: LOCK });
      if (!user) throw new NotFoundError("User not found");

      const { question, options } = await fetchState(questionId, tx);
      if (question.status !== MarketStatus.OPEN) throw new ConflictError("Market not open");

      if (outcomeIndex < 0 || outcomeIndex >= options.length) throw new BadRequestError("Invalid outcome index");

      const option = options[outcomeIndex];

// === CRITICAL: Check available shares AFTER considering all open LIMIT SELL orders ===
      const openSellCommitment = await getOpenSellCommitment(userId, questionId, option.id, tx);

      const pos = await Position.findOne({
        where: { userId, questionId, optionId: option.id },
        transaction: tx,
        lock: LOCK,
      });

      const heldShares = pos ? num(pos.shares) : 0;
      const availableShares = heldShares - openSellCommitment;

      if (availableShares + MONEY_EPS < shares) {
        throw new ConflictError(
          `Insufficient available shares for bracket order. ` +
          `You have ${heldShares} shares, but ${openSellCommitment} are already reserved in open sell orders. ` +
          `Available: ${availableShares.toFixed(4)}, Requested: ${shares}`
        );
      }

      const ocoGroupId = (takeProfitPrice && stopLossPrice) ? uuidv4() : null;  // Link only if both

      if (takeProfitPrice) {
        const tpOrder = await Order.create({
          userId,
          questionId,
          optionId: option.id,
          type: OrderType.LIMIT,
          side: OrderSide.SELL,
          status: OrderStatus.NEW,
          timeInForce,
          shares: String(shares),
          remainingShares: String(shares),
          cost: "0",
          fee: "0",
          maxCost: null,
          triggerPrice: String(takeProfitPrice),
          ocoGroupId,
          idempotencyKey: idempotencyKey ? `${idempotencyKey}-tp` : null,
        }, { transaction: tx });
        orders.push(tpOrder);
      }

      if (stopLossPrice) {
        const slOrder = await Order.create({
          userId,
          questionId,
          optionId: option.id,
          type: OrderType.LIMIT,
          side: OrderSide.SELL,
          status: OrderStatus.NEW,
          timeInForce,
          shares: String(shares),
          remainingShares: String(shares),
          cost: "0",
          fee: "0",
          maxCost: null,
          triggerPrice: String(stopLossPrice),
          ocoGroupId,
          idempotencyKey: idempotencyKey ? `${idempotencyKey}-sl` : null,
        }, { transaction: tx });
        orders.push(slOrder);
      }
    }
  );

  // Try immediate settle (e.g., if already triggered)
  await trySettleQueuedLimits(questionId);

  return orders;
}

// ---------- public API ----------
export async function submitOrder(payload: {
  userId: number; questionId: number; outcomeIndex: number; atPrice?: string | number;
  side: OrderSide.BUY | OrderSide.SELL; type: OrderType.MARKET | OrderType.LIMIT; shares: number;
  timeInForce?: TimeInForce.GTC | TimeInForce.IOC; maxCost?: number; minProceeds?: number; idempotencyKey?: string | null;
}) {
  const { userId, questionId, outcomeIndex, side, type, shares,maxCost,atPrice } = payload;
  validateSubmitPayload(payload);
  const tif = payload.timeInForce ?? (type === OrderType.MARKET ? TimeInForce.IOC : TimeInForce.GTC);
  const idKey = payload.idempotencyKey ?? null;

  const order = await sequelize.transaction(
    { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
    async (tx) => {
      if (idKey) {
        const existing = await Order.findOne({ where: { idempotencyKey: idKey }, transaction: tx, lock: LOCK });
        if (existing) return existing;
      }

      const user = await User.findByPk(userId, { transaction: tx, lock: LOCK });
      if (!user) throw new NotFoundError("User not found");

      const { question, options } = await fetchState(questionId, tx);
      if (question.status !== MarketStatus.OPEN) throw new ConflictError("Market not open");
      if (outcomeIndex < 0 || outcomeIndex >= options.length) throw new BadRequestError("Invalid outcome index");

      const option = options[outcomeIndex];
      const lmsr = makeLmsr(question);

      // ================================
      //  CRITICAL: Available Balance / Shares Check
      // ================================
      if (side === OrderSide.BUY && type === OrderType.LIMIT) {
        const openCommitment = await getOpenBuyCommitment(userId, tx);
        const thisMaxCost = Math.max(
          maxCost ?? 0,
          atPrice ? shares * num(atPrice) * (1 + FEE_RATE) : 0
        );

        const wallet = await Wallet.findOne({
          where: { userId },
          transaction: tx,
          lock: LOCK,
        });
        if (!wallet) throw new ConflictError("Wallet not found");

        const available = num(wallet.balance) - openCommitment;
        if (available + MONEY_EPS < thisMaxCost) {
          throw new ConflictError(
            `Insufficient available balance. Need ${thisMaxCost.toFixed(
              4
            )}, have ${available.toFixed(4)} after open orders.`
          );
        }
      }


      if (side === OrderSide.SELL && type === OrderType.LIMIT) {
        const openCommitment = await getOpenSellCommitment(
          userId,
          questionId,
          option.id,
          tx
        );

        const pos = await Position.findOne({
          where: { userId, questionId, optionId: option.id },
          transaction: tx,
          lock: LOCK,
        });

        const held = pos ? num(pos.shares) : 0;
        const available = held - openCommitment;

        if (available + MONEY_EPS < shares) {
          throw new ConflictError(
            `Insufficient available shares. You have ${held} shares, but ${openCommitment} are reserved in open sell orders.`
          );
        }
      }

      const ord = await Order.create({
        userId, questionId, optionId: option.id,
        type, side, status: OrderStatus.NEW, timeInForce: tif,
        triggerPrice: payload.atPrice != null ? String(payload.atPrice) : null, // per-share limit (optional)
        shares: String(shares), remainingShares: String(shares),
        cost: "0", fee: "0",
        maxCost: payload.maxCost != null ? String(payload.maxCost) : null,       // BUY slippage cap (gross incl fee)
        minProceeds: payload.minProceeds != null ? String(payload.minProceeds) : null, // SELL slippage cap (net)
        idempotencyKey: idKey
      }, { transaction: tx });

      let filled = 0, walletImpact = 0, feeAcc = 0, avgPrice = 0;

      if (type === OrderType.MARKET) {
        // MARKET behaves as your original implementation (partials allowed for IOC)
        if (side === OrderSide.BUY) {
          const res = await fillBuy(userId, questionId, option, lmsr, options, shares, null, ord.id, tx);
          filled += res.filledShares; walletImpact += res.spentGross; feeAcc += res.fee; avgPrice += res.avgPrice;
        } else {
          const pos = await Position.findOne({ where: { userId, questionId, optionId: option.id }, transaction: tx, lock: LOCK });
          const have = pos ? num(pos.shares) : 0;
          if (have <= 0) throw new ConflictError("No shares to sell");
          const res = await fillSell(userId, questionId, option, lmsr, options, shares, null, have, ord.id, tx);
          filled += res.filledShares; walletImpact += res.gotNet; feeAcc += res.fee; avgPrice += res.avgPrice;
        }
      } else {
        // LIMIT orders with AON + slippage caps
        const sRem = shares;
        const pLimit = payload.atPrice != null
          ? num(payload.atPrice)
          : (side === OrderSide.BUY
              ? (payload.maxCost ? payload.maxCost / sRem : null)
              : (payload.minProceeds ? payload.minProceeds / sRem : null));

        if (tif === TimeInForce.IOC) {
          const qNow = quantities(options);

          if (side === OrderSide.BUY) {
            if (pLimit == null && payload.maxCost == null) {
              throw new BadRequestError("LIMIT BUY needs atPrice (limit) or maxCost");
            }
            const { total, fee, gross, avg } = evalBuyBlock(lmsr, qNow, option.index, sRem);

            const slippageOK = (payload.maxCost == null) || (gross <= payload.maxCost + MONEY_EPS); // gross incl fee ≤ maxCost
            const limitOK = (pLimit == null) || (avg <= pLimit + MONEY_EPS);                         // avg price ≤ limit

            const w = await Wallet.findOne({ where: { userId }, transaction: tx, lock: LOCK });
            if (!w) throw new ConflictError(`Wallet not found for user ${userId}`);
            const haveBal = num(w.balance);

            if (slippageOK && limitOK && haveBal + MONEY_EPS >= gross) {
              const res = await fillBuy(userId, questionId, option, lmsr, options, sRem, null, ord.id, tx);
              filled = res.filledShares; walletImpact = res.spentGross; feeAcc = res.fee; avgPrice = res.avgPrice;
            } else {
              await ord.update({ status: OrderStatus.CANCELLED }, { transaction: tx });
            }
          } else {
            if (pLimit == null && payload.minProceeds == null) {
              throw new BadRequestError("LIMIT SELL needs atPrice (limit) or minProceeds");
            }
            const pos = await Position.findOne({ where: { userId, questionId, optionId: option.id }, transaction: tx, lock: LOCK });
            const have = pos ? num(pos.shares) : 0;
            if (have < sRem - MONEY_EPS) throw new ConflictError("Insufficient shares for AON LIMIT SELL");

            const { proceeds, fee, net, avg } = evalSellBlock(lmsr, quantities(options), option.index, sRem);

            const slipOK = (payload.minProceeds == null) || (net + MONEY_EPS >= payload.minProceeds); // net ≥ minProceeds
            const limitOK = (pLimit == null) || (avg + MONEY_EPS >= pLimit);                           // avg ≥ limit

            if (slipOK && limitOK) {
              const res = await fillSell(userId, questionId, option, lmsr, options, sRem, null, have, ord.id, tx);
              filled = res.filledShares; walletImpact = res.gotNet; feeAcc = res.fee; avgPrice = res.avgPrice;
            } else {
              await ord.update({ status: OrderStatus.CANCELLED }, { transaction: tx });
            }
          }
        } else {
          // GTC LIMIT: do not attempt now; matcher will execute when both limit & slippage caps fit for the full block.
          // status stays NEW
        }
      }

      const remaining = Math.max(0, shares - filled);
      let status =
        remaining === 0 ? OrderStatus.FILLED
        : (type === OrderType.MARKET
            ? (tif === TimeInForce.IOC ? (filled > 0 ? OrderStatus.PARTIALLY_FILLED : OrderStatus.CANCELLED)
                                       : OrderStatus.PARTIALLY_FILLED)
            : OrderStatus.NEW); // LIMIT GTC remains NEW if not filled immediately

      await ord.update({
        remainingShares: String(remaining),
        cost: String(walletImpact),  // BUY: gross spent (incl. fee) | SELL: net proceeds
        saleAtPrice: filled > 0 ? String(avgPrice) : (ord as any).saleAtPrice,
        fee: String(feeAcc),
        status
      }, { transaction: tx });

      // realtime
      await emitPrices(questionId, await Option.findAll({ where: { questionId }, order: [["index", "ASC"]], transaction: tx }), lmsr);
      emitTrade(questionId, { orderId: ord.id, side, type, filledShares: filled, cash: walletImpact, fee: feeAcc, optionId: option.id, userId, ts: Date.now() });
      emitOrderUpdate(userId, { orderId: ord.id, status, remaining, filled, cash: walletImpact, fee: feeAcc });

      return ord;
    }
  );

  // cascade fills on resting limits
  await trySettleQueuedLimits(questionId);
  return order;
}

// export async function trySettleQueuedLimits(questionId: number) {
//   let progressed = true;
//   let loops = 0;
//   while (progressed && loops < 20) {
//     progressed = false;
//     loops++;
//     await sequelize.transaction(
//       { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
//       async (tx) => {
//         const { question, options } = await fetchState(questionId, tx);
//         if (question.status !== MarketStatus.OPEN) return;
//         const lmsr = makeLmsr(question);

//         const queued = await Order.findAll({
//           where: {
//             questionId,
//             type: { [Op.in]: [OrderType.LIMIT] },
//             status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] }
//           },
//           order: [["createdAt", "ASC"]],
//           limit: 25,
//           transaction: tx,
//           lock: LOCK
//         });

//         for (const ord of queued) {
//           if (num(ord.remainingShares) <= MONEY_EPS) {
//             await ord.update({ status: OrderStatus.FILLED, remainingShares: "0" }, { transaction: tx });
//             continue;
//           }

//           const option = options.find(o => o.id === ord.optionId)!;

//           type FillRes = { filledShares: number, spentGross?: number, gotNet?: number, fee: number, avgPrice?: number };
//           let res: FillRes = { filledShares: 0, spentGross: 0, gotNet: 0, fee: 0, avgPrice: 0 };

//           if (ord.type === OrderType.LIMIT) {
//             // ---- AON LIMIT with slippage caps ----
//             const sRem = num(ord.remainingShares);
//             const pLimit = inferLimitPrice(ord.side, ord);
//             const qNow = quantities(options);

//             if (ord.side === OrderSide.BUY) {
//               const { total, fee, gross, avg } = evalBuyBlock(lmsr, qNow, option.index, sRem);

//               const hasCap = !!ord.maxCost;
//               const budgetRemaining = hasCap ? (num(ord.maxCost) - num(ord.cost)) : Infinity;
//               const slipOK = !hasCap || (gross <= budgetRemaining + MONEY_EPS);     // slippage cap: gross incl fee ≤ remaining maxCost
//               const limitOK = (pLimit == null) || (avg <= pLimit + MONEY_EPS);       // avg price ≤ limit

//               // Balance check
//               const w = await Wallet.findOne({ where: { userId: ord.userId }, transaction: tx, lock: LOCK });
//               if (!w) throw new ConflictError(`Wallet not found for user ${ord.userId}`);
//               const haveBal = num(w.balance);

//               if (slipOK && limitOK && haveBal + MONEY_EPS >= gross) {
//                 res = await fillBuy(ord.userId, questionId, option, lmsr, options, sRem, null, ord.id, tx);

//                 const remaining = Math.max(0, sRem - res.filledShares);
//                 const newCost = num(ord.cost) + (res.spentGross ?? 0);
//                 const newFee = num(ord.fee) + res.fee;
//                 const status = remaining === 0 ? OrderStatus.FILLED : OrderStatus.PARTIALLY_FILLED;

//                 await ord.update({
//                   remainingShares: String(remaining),
//                   cost: String(newCost),
//                   fee: String(newFee),
//                   status
//                 }, { transaction: tx });

//                 progressed = true;
//                 emitTrade(questionId, { orderId: ord.id, side: ord.side, type: ord.type, filledShares: res.filledShares, cash: res.spentGross ?? 0, fee: res.fee, optionId: option.id, userId: ord.userId, ts: Date.now() });
//                 emitOrderUpdate(ord.userId, { orderId: ord.id, status, remaining, filled: res.filledShares, cash: res.spentGross ?? 0, fee: res.fee });

//                 if (ord.ocoGroupId && status === OrderStatus.FILLED) {
//                   await Order.update(
//                     { status: OrderStatus.CANCELLED },
//                     {
//                       where: {
//                         ocoGroupId: ord.ocoGroupId,
//                         id: { [Op.ne]: ord.id },
//                         status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] }
//                       },
//                       transaction: tx
//                     }
//                   );
//                 }
//               }
//             } else {
//               // SELL
//               const pos = await Position.findOne({ where: { userId: ord.userId, questionId, optionId: option.id }, transaction: tx, lock: LOCK });
//               const have = pos ? num(pos.shares) : 0;
//               if (have < sRem - MONEY_EPS) continue; // cannot AON sell without enough shares

//               const { proceeds, fee, net, avg } = evalSellBlock(lmsr, qNow, option.index, sRem);

//               const hasMin = !!ord.minProceeds;
//               const minRem = hasMin ? (num(ord.minProceeds) - num(ord.cost)) : -Infinity;
//               const slipOK = !hasMin || (net + MONEY_EPS >= minRem);                // slippage cap: net ≥ remaining minProceeds
//               const limitOK = (pLimit == null) || (avg + MONEY_EPS >= pLimit);       // limit: avg ≥ pLimit

//               if (slipOK && limitOK) {
//                 res = await fillSell(ord.userId, questionId, option, lmsr, options, sRem, null, have, ord.id, tx);

//                 const remaining = Math.max(0, sRem - res.filledShares);
//                 const newCost = num(ord.cost) + (res.gotNet ?? 0); // SELL stores net in cost
//                 const newFee = num(ord.fee) + res.fee;
//                 const status = remaining === 0 ? OrderStatus.FILLED : OrderStatus.PARTIALLY_FILLED;

//                 await ord.update({
//                   remainingShares: String(remaining),
//                   cost: String(newCost),
//                   fee: String(newFee),
//                   status
//                 }, { transaction: tx });

//                 progressed = true;
//                 emitTrade(questionId, { orderId: ord.id, side: ord.side, type: ord.type, filledShares: res.filledShares, cash: res.gotNet ?? 0, fee: res.fee, optionId: option.id, userId: ord.userId, ts: Date.now() });
//                 emitOrderUpdate(ord.userId, { orderId: ord.id, status, remaining, filled: res.filledShares, cash: res.gotNet ?? 0, fee: res.fee });

//                 if (ord.ocoGroupId && status === OrderStatus.FILLED) {
//                   await Order.update(
//                     { status: OrderStatus.CANCELLED },
//                     {
//                       where: {
//                         ocoGroupId: ord.ocoGroupId,
//                         id: { [Op.ne]: ord.id },
//                         status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] }
//                       },
//                       transaction: tx
//                     }
//                   );
//                 }
//               }
//             }
//           } else {
//             // keep (if you add STOP types later)
//             continue;
//           }
//         }

//         await emitPrices(questionId, await Option.findAll({ where: { questionId }, order: [["index", "ASC"]], transaction: tx }), lmsr);
//       }
//     );
//   }
// }

// ---------- resolution & redemption ----------

export async function trySettleQueuedLimits(questionId: number) {
  let progressed = true;
  let loops = 0;

  const EPS = 1e-12;

  while (progressed && loops < 20) {
    progressed = false;
    loops++;

    await sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
      async (tx) => {
        const { question, options } = await fetchState(questionId, tx);
        if (question.status !== MarketStatus.OPEN) return;
        const lmsr = makeLmsr(question);

        const queued = await Order.findAll({
          where: {
            questionId,
            type: { [Op.in]: [OrderType.LIMIT] },          // we keep LIMIT type; triggers handled below
            status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] }
          },
          order: [["createdAt", "ASC"]],
          limit: 25,
          transaction: tx,
          lock: LOCK
        });

        // Helper to get current LMSR price for an option index
        const currentPrices = lmsr.prices(quantities(options));
        const getCurrent = (opt: Option) => currentPrices[opt.index];

        // Cache OCO groups so we can infer TP vs SL
        const groupCache = new Map<string, Order[]>();
        async function getGroup(ocoId: string): Promise<Order[]> {
          if (groupCache.has(ocoId)) return groupCache.get(ocoId)!;
          const rows = await Order.findAll({
            where: { ocoGroupId: ocoId, questionId },
            transaction: tx,
            lock: LOCK
          });
          groupCache.set(ocoId, rows);
          return rows;
        }

        for (const ord of queued) {
          if (num(ord.remainingShares) <= MONEY_EPS) {
            await ord.update({ status: OrderStatus.FILLED, remainingShares: "0" }, { transaction: tx });
            continue;
          }

          const option = options.find(o => o.id === ord.optionId)!;
          const qNow = quantities(options);

          type FillRes = { filledShares: number, spentGross?: number, gotNet?: number, fee: number, avgPrice?: number };
          let res: FillRes = { filledShares: 0, spentGross: 0, gotNet: 0, fee: 0, avgPrice: 0 };

          if (ord.type !== OrderType.LIMIT) continue; // safety

          const sRem = num(ord.remainingShares);
          const pLimit = inferLimitPrice(ord.side, ord);
          const curPx = getCurrent(option);

          // ---------- OCO trigger-direction logic for SELL bracket ----------
          // We infer: in an OCO pair, the higher trigger is TP (fires on price ↑),
          // the lower trigger is SL (fires on price ↓).
          if (ord.side === OrderSide.SELL && ord.triggerPrice != null && ord.ocoGroupId) {
            const group = await getGroup(ord.ocoGroupId);
            const triggers = group
              .filter(g => g.side === OrderSide.SELL && g.triggerPrice != null)
              .map(g => num(g.triggerPrice!));
            if (triggers.length >= 2) {
              const maxTrig = Math.max(...triggers);
              const minTrig = Math.min(...triggers);
              const thisTrig = num(ord.triggerPrice);
              const isTP = Math.abs(thisTrig - maxTrig) <= EPS;
              const isSL = Math.abs(thisTrig - minTrig) <= EPS;

              // Enforce trigger: TP fires only when curPx >= trigger; SL fires only when curPx <= trigger
              if (isTP && curPx + EPS < thisTrig) continue;  // not yet reached TP
              if (isSL && curPx - EPS > thisTrig) continue;  // not yet reached SL
            } else {
              // Single SELL with trigger in a "group": default to classic limit semantics (no early fire)
              // If you want single-trigger SELL to require curPx >= trigger, uncomment next line:
              // if (curPx + EPS < num(ord.triggerPrice)) continue;
            }
          }

          if (ord.side === OrderSide.BUY) {
            // ---- BUY LIMIT (AON + slippage cap) ----
            const { total, fee, gross, avg } = evalBuyBlock(lmsr, qNow, option.index, sRem);

            const hasCap = !!ord.maxCost;
            const budgetRemaining = hasCap ? (num(ord.maxCost) - num(ord.cost)) : Infinity;
            const slipOK = !hasCap || (gross <= budgetRemaining + MONEY_EPS);     // gross incl fee ≤ remaining maxCost
            const limitOK = (pLimit == null) || (avg <= pLimit + MONEY_EPS);       // avg ≤ per-share limit

            // Balance check
            const w = await Wallet.findOne({ where: { userId: ord.userId }, transaction: tx, lock: LOCK });
            if (!w) throw new ConflictError(`Wallet not found for user ${ord.userId}`);
            const haveBal = num(w.balance);

            if (slipOK && limitOK && haveBal + MONEY_EPS >= gross) {
              res = await fillBuy(ord.userId, questionId, option, lmsr, options, sRem, null, ord.id, tx);

              const remaining = Math.max(0, sRem - res.filledShares);
              const newCost = num(ord.cost) + (res.spentGross ?? 0);
              const newFee = num(ord.fee) + res.fee;
              const status = remaining === 0 ? OrderStatus.FILLED : OrderStatus.PARTIALLY_FILLED;

              await ord.update({ remainingShares: String(remaining), cost: String(newCost), fee: String(newFee), status }, { transaction: tx });

              progressed = true;
              emitTrade(questionId, { orderId: ord.id, side: ord.side, type: ord.type, filledShares: res.filledShares, cash: res.spentGross ?? 0, fee: res.fee, optionId: option.id, userId: ord.userId, ts: Date.now() });
              emitOrderUpdate(ord.userId, { orderId: ord.id, status, remaining, filled: res.filledShares, cash: res.spentGross ?? 0, fee: res.fee });

              if (ord.ocoGroupId && status === OrderStatus.FILLED) {
                await Order.update(
                  { status: OrderStatus.CANCELLED },
                  {
                    where: {
                      ocoGroupId: ord.ocoGroupId,
                      id: { [Op.ne]: ord.id },
                      status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] }
                    },
                    transaction: tx
                  }
                );
              }
            }
          } else {
            // ---- SELL LIMIT (AON + slippage cap, with trigger respected) ----
            const pos = await Position.findOne({ where: { userId: ord.userId, questionId, optionId: option.id }, transaction: tx, lock: LOCK });
            const have = pos ? num(pos.shares) : 0;
            if (have < sRem - MONEY_EPS) continue; // cannot AON sell without enough shares

            const { proceeds, fee, net, avg } = evalSellBlock(lmsr, qNow, option.index, sRem);

            const hasMin = !!ord.minProceeds;
            const minRem = hasMin ? (num(ord.minProceeds) - num(ord.cost)) : -Infinity;
            const slipOK = !hasMin || (net + MONEY_EPS >= minRem);                // net ≥ remaining minProceeds
            const limitOK = (pLimit == null) || (avg + MONEY_EPS >= pLimit);       // avg ≥ per-share limit

            // If this order is the SL leg in an OCO, you may want to IGNORE limitOK and rely only on minProceeds.
            // Uncomment to make SL more "market-like":
            // if (ord.ocoGroupId && ord.triggerPrice != null) {
            //   const group = await getGroup(ord.ocoGroupId);
            //   const trigs = group.filter(g => g.side === OrderSide.SELL && g.triggerPrice != null).map(g => num(g.triggerPrice!));
            //   if (trigs.length >= 2 && Math.abs(num(ord.triggerPrice) - Math.min(...trigs)) <= EPS) {
            //     // SL leg: rely on slippage/minProceeds only
            //     if (!slipOK) continue;
            //   } else {
            //     if (!(slipOK && limitOK)) continue;
            //   }
            // } else {
            //   if (!(slipOK && limitOK)) continue;
            // }

            if (!(slipOK && limitOK)) continue;

            res = await fillSell(ord.userId, questionId, option, lmsr, options, sRem, null, have, ord.id, tx);

            const remaining = Math.max(0, sRem - res.filledShares);
            const newCost = num(ord.cost) + (res.gotNet ?? 0); // SELL stores net in cost
            const newFee = num(ord.fee) + res.fee;
            const saleAt = res.avgPrice;
            const status = remaining === 0 ? OrderStatus.FILLED : OrderStatus.PARTIALLY_FILLED;

            await ord.update({ remainingShares: String(remaining), cost: String(newCost), fee: String(newFee), status , saleAtPrice: String(saleAt)}, { transaction: tx });

            progressed = true;
            emitTrade(questionId, { orderId: ord.id, side: ord.side, type: ord.type, filledShares: res.filledShares, cash: res.gotNet ?? 0, fee: res.fee, optionId: option.id, userId: ord.userId, ts: Date.now() });
            emitOrderUpdate(ord.userId, { orderId: ord.id, status, remaining, filled: res.filledShares, cash: res.gotNet ?? 0, fee: res.fee });

            if (ord.ocoGroupId && status === OrderStatus.FILLED) {
              await Order.update(
                { status: OrderStatus.CANCELLED },
                {
                  where: {
                    ocoGroupId: ord.ocoGroupId,
                    id: { [Op.ne]: ord.id },
                    status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] }
                  },
                  transaction: tx
                }
              );
            }
          }
        }

        // push updated prices after the pass
        await emitPrices(questionId, await Option.findAll({ where: { questionId }, order: [["index", "ASC"]], transaction: tx }), lmsr);
      }
    );
  }
}

export async function resolveMarket(opts: { questionId: number; winningOutcomeIndex: number; cancelResting?: boolean; }) {
  const { questionId, winningOutcomeIndex } = opts;
  const cancelResting = opts.cancelResting ?? true;

  return await sequelize.transaction(
    { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
    async (tx) => {
      const { question, options } = await fetchState(questionId, tx);
      if (question.status !== MarketStatus.OPEN) throw new ConflictError("Market not open for resolving");
      if (winningOutcomeIndex < 0 || winningOutcomeIndex >= options.length) throw new BadRequestError("Invalid outcome index");
      const winner = options[winningOutcomeIndex];

      await question.update({ status: MarketStatus.RESOLVED, resolvedOptionId: winner.id }, { transaction: tx });

      if (cancelResting) {
        await Order.update(
          { status: OrderStatus.CANCELLED },
          {
            where: {
              questionId,
              type: OrderType.LIMIT,
              status: { [Op.in]: [OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED] }
            },
            transaction: tx
          }
        );
      }

      const lmsr = makeLmsr(question);
      await emitPrices(questionId, await Option.findAll({ where: { questionId }, order: [["index", "ASC"]], transaction: tx }), lmsr);
      return { questionId, winningOptionId: winner.id };
    }
  );
}

export async function redeem(opts: { userId: number; questionId: number; }) {
  const { userId, questionId } = opts;

  return await sequelize.transaction(
    { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
    async (tx) => {
      const question = await Question.findByPk(questionId, { transaction: tx, lock: LOCK });
      if (!question) throw new NotFoundError("Question not found");
      if (question.status !== MarketStatus.RESOLVED || !question.resolvedOptionId) {
        throw new ConflictError("Market not resolved");
      }

      const existing = await Redemption.findOne({ where: { userId, questionId }, transaction: tx, lock: LOCK });
      if (existing) return existing;

      const pos = await Position.findOne({
        where: { userId, questionId, optionId: question.resolvedOptionId },
        transaction: tx, lock: LOCK
      });
      const winningShares = pos ? num(pos.shares) : 0;
      const payout = winningShares; // 1 per share

      const redemption = await Redemption.create({ userId, questionId, payout: String(payout) }, { transaction: tx });

      if (payout > 0) {
        await credit(userId, payout, "REDEMPTION", String(redemption.id), tx);
        // optional: zero the position
        // if (pos) await pos.update({ shares: "0" }, { transaction: tx });
      }

      emitOrderUpdate(userId, { type: "REDEEM", questionId, payout, redemptionId: redemption.id, ts: Date.now() });
      return redemption;
    }
  );
}
