import { Request, Response } from "express";
import { Transaction } from "sequelize";
import { sequelize } from "../../../config/connection/databaseConfig";
import { QuestionModel as Question, Option, Order } from "../../../model";
import { LMSR } from "../../../domain/lmsr";
import { submitOrder, trySettleQueuedLimits, resolveMarket, redeem,submitBracketOrder } from "../../../services/orderService";
import { OrderSide, OrderType, OrderStatus, TimeInForce } from "../../../model/order";
import { logger } from "../../../utils/logger";

const LOCK = Transaction.LOCK.UPDATE;
const FEE_RATE = Number(process.env.TRADE_FEE_RATE ?? 0.02);
const num = (x: string | number) => (typeof x === "string" ? parseFloat(x) : x);

async function loadMarket(questionId: number, tx?: Transaction) {
  const q = await Question.findByPk(questionId, tx ? { transaction: tx, lock: LOCK } : {});
  if (!q) throw new Error("Question not found");
  const opts = await Option.findAll({
    where: { questionId },
    order: [["index", "ASC"]],
    ...(tx ? { transaction: tx, lock: LOCK } : {})
  });
  if (!opts.length) throw new Error("Options not found");
  return { q, opts };
}
const quantities = (opts: Option[]) => opts.map(o => num(o.quantity));

export class OrderController {
  // GET /orders/quote-buy?questionId=&outcomeIndex=&shares=&includeFees=true
  public async quoteBuy(req: Request, res: Response): Promise<void> {
    try {
      const questionId = Number(req.query.questionId);
      const outcomeIndex = Number(req.query.outcomeIndex);
      const shares = Number(req.query.shares);
      const includeFees = String(req.query.includeFees ?? "true") === "true";

      const { q, opts } = await loadMarket(questionId);
      if (outcomeIndex < 0 || outcomeIndex >= opts.length) throw new Error("Invalid outcomeIndex");

      const lmsr = new LMSR(num(q.liquidity));
      const k = opts[outcomeIndex].index;
      const Q = quantities(opts);
      const midPrice = lmsr.prices(Q)[k];

      const netCost = lmsr.buyCost(Q, k, shares);
      const fee = includeFees ? netCost * FEE_RATE : 0;
      const grossCost = netCost + fee;

      res.json({
        success: true,
        message: "BUY quote",
        data: { side: "BUY", shares, price: midPrice, netCost, fee, grossCost, feeRate: FEE_RATE }
      });
    } catch (error: any) {
      logger.error("Quote BUY error:", error);
      res.status(400).json({ success: false, message: error.message || "Quote failed" });
    }
  }

  // GET /orders/quote-sell?questionId=&outcomeIndex=&shares=&includeFees=true
  public async quoteSell(req: Request, res: Response): Promise<void> {
    try {
      const questionId = Number(req.query.questionId);
      const outcomeIndex = Number(req.query.outcomeIndex);
      const shares = Number(req.query.shares);
      const includeFees = String(req.query.includeFees ?? "true") === "true";

      const { q, opts } = await loadMarket(questionId);
      if (outcomeIndex < 0 || outcomeIndex >= opts.length) throw new Error("Invalid outcomeIndex");

      const lmsr = new LMSR(num(q.liquidity));
      const k = opts[outcomeIndex].index;
      const Q = quantities(opts);
      const midPrice = lmsr.prices(Q)[k];

      const grossProceeds = lmsr.sellProceeds(Q, k, shares);
      const fee = includeFees ? grossProceeds * FEE_RATE : 0;
      const netProceeds = grossProceeds - fee;

      res.json({
        success: true,
        message: "SELL quote",
        data: { side: "SELL", shares, price: midPrice, grossProceeds, fee, netProceeds, feeRate: FEE_RATE }
      });
    } catch (error: any) {
      logger.error("Quote SELL error:", error);
      res.status(400).json({ success: false, message: error.message || "Quote failed" });
    }
  }

  // GET /orders/quote-by-budget?questionId=&outcomeIndex=&budgetGross=
  public async quoteByBudget(req: Request, res: Response): Promise<void> {
    try {
      const questionId = Number(req.query.questionId);
      const outcomeIndex = Number(req.query.outcomeIndex);
      const budgetGross = Number(req.query.budgetGross);

      const { q, opts } = await loadMarket(questionId);
      if (outcomeIndex < 0 || outcomeIndex >= opts.length) throw new Error("Invalid outcomeIndex");

      const lmsr = new LMSR(num(q.liquidity));
      const k = opts[outcomeIndex].index;
      const Q = quantities(opts);

      const netBudget = budgetGross / (1 + FEE_RATE);
      const shares = lmsr.buySharesForBudget(Q, k, netBudget);

      res.json({
        success: true,
        message: "BUY quote by gross budget",
        data: { shares, budgetGross, feeRate: FEE_RATE }
      });
    } catch (error: any) {
      logger.error("Quote-by-budget error:", error);
      res.status(400).json({ success: false, message: error.message || "Quote by budget failed" });
    }
  }

    public async submitTPSL(req: Request, res: Response): Promise<void> {
    try {
      const idemp = (req.header("Idempotency-Key") || req.body.idempotencyKey || null) as string | null;


  //     userId: number;
  // questionId: number;
  // outcomeIndex: number;
  // shares: number;
  // takeProfitPrice?: number;  // Optional: target price for take profit (uses LIMIT SELL)
  // stopLossPrice?: number;    // Optional: trigger price for stop loss (uses STOP SELL)
  // timeInForce?: TimeInForce;
  // idempotencyKey?: string | null;


      const payload = {
        userId: Number(req.body.userId),
        questionId: Number(req.body.questionId),
        outcomeIndex: Number(req.body.outcomeIndex),
        shares: Number(req.body.shares),
        takeProfitPrice: Number(req.body.takeProfitPrice),
        stopLossPrice: Number(req.body.stopLossPrice),
        timeInForce: req.body.timeInForce ? String(req.body.timeInForce).toUpperCase() as TimeInForce : undefined,
        idempotencyKey: idemp
      };

      const ord = await submitBracketOrder(payload as any);
      res.status(ord[0].status === OrderStatus.NEW ? 202 : 201).json({
        success: true,
        message: "Order submitted",
        data: ord
      });
    } catch (error: any) {
      logger.error("Submit order error:", error);
      res.status(400).json({ success: false, message: error.message || "Order failed" });
    }
  }


  // POST /orders/submit-order
  public async submitOrder(req: Request, res: Response): Promise<void> {
    try {
      const idemp = (req.header("Idempotency-Key") || req.body.idempotencyKey || null) as string | null;
      const payload = {
        userId: Number(req.body.userId),
        questionId: Number(req.body.questionId),
        outcomeIndex: Number(req.body.outcomeIndex),
        side: String(req.body.side).toUpperCase() as OrderSide,
        type: String(req.body.type).toUpperCase() as OrderType,
        shares: Number(req.body.shares),
        timeInForce: req.body.timeInForce ? String(req.body.timeInForce).toUpperCase() as TimeInForce : undefined,
        maxCost: req.body.maxCost != null ? Number(req.body.maxCost) : undefined,       // LIMIT BUY gross
        minProceeds: req.body.minProceeds != null ? Number(req.body.minProceeds) : undefined, // LIMIT SELL net
        idempotencyKey: idemp
      };

      const ord = await submitOrder(payload as any);
      res.status(ord.status === OrderStatus.NEW ? 202 : 201).json({
        success: true,
        message: "Order submitted",
        data: ord
      });
    } catch (error: any) {
      logger.error("Submit order error:", error);
      res.status(400).json({ success: false, message: error.message || "Order failed" });
    }
  }

  // POST /orders/:id/cancel
  public async cancel(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const userId = Number(req.body.userId); // use auth context in prod

      const ord = await sequelize.transaction(async (tx) => {
        const o = await Order.findByPk(id, { transaction: tx, lock: LOCK });
        if (!o) throw new Error("Order not found");
        if (o.userId !== userId) throw new Error("Not owner");
        if (o.type !== OrderType.LIMIT) throw new Error("Only LIMIT orders are cancellable");
        if (![OrderStatus.NEW, OrderStatus.PARTIALLY_FILLED].includes(o.status as any)) throw new Error("Order not cancellable");
        await o.update({ status: OrderStatus.CANCELLED }, { transaction: tx });
        return o;
      });

      res.json({ success: true, message: "Order cancelled", data: ord });
    } catch (error: any) {
      logger.error("Cancel order error:", error);
      res.status(400).json({ success: false, message: error.message || "Cancel failed" });
    }
  }

  // GET /orders
  public async list(req: Request, res: Response): Promise<void> {
    try {
      const where: any = {};
      if (req.query.userId) where.userId = Number(req.query.userId);
      if (req.query.questionId) where.questionId = Number(req.query.questionId);
      if (req.query.status) where.status = String(req.query.status).toUpperCase();
      if (req.query.type) where.type = String(req.query.type).toUpperCase();
      if (req.query.side) where.side = String(req.query.side).toUpperCase();

      const limit = Math.min(Number(req.query.limit) || 50, 200);
      const offset = Number(req.query.offset) || 0;

      const rows = await Order.findAll({ where, limit, offset, order: [["createdAt", "DESC"]] });
      res.json({
        success: true,
        message: "Orders list",
        data: { orders: rows, nextOffset: rows.length === limit ? offset + limit : null }
      });
    } catch (error: any) {
      logger.error("List orders error:", error);
      res.status(400).json({ success: false, message: error.message || "List failed" });
    }
  }

  // GET /orders/:id
  public async getById(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const ord = await Order.findByPk(id);
      if (!ord) throw new Error("Order not found");
      res.json({ success: true, message: "Order", data: ord });
    } catch (error: any) {
      logger.error("Get order error:", error);
      res.status(404).json({ success: false, message: error.message || "Not found" });
    }
  }

  // POST /markets/:id/settle-queued
  public async settleQueued(req: Request, res: Response): Promise<void> {
    try {
      const questionId = Number(req.params.id);
      await trySettleQueuedLimits(questionId);
      res.json({ success: true, message: "Queued limits settled", data: { questionId } });
    } catch (error: any) {
      logger.error("Settle queued error:", error);
      res.status(400).json({ success: false, message: error.message || "Settle queued failed" });
    }
  }

  // POST /admin/markets/:id/resolve
  public async resolve(req: Request, res: Response): Promise<void> {
    try {
      const questionId = Number(req.params.id);
      const winningOutcomeIndex = Number(req.body.winningOutcomeIndex);
      const cancelResting = req.body.cancelResting == null ? true : !!req.body.cancelResting;

      const out = await resolveMarket({ questionId, winningOutcomeIndex, cancelResting });
      res.json({ success: true, message: "Market resolved", data: out });
    } catch (error: any) {
      logger.error("Resolve market error:", error);
      res.status(400).json({ success: false, message: error.message || "Resolve failed" });
    }
  }

  // POST /markets/:id/redeem
  public async redeem(req: Request, res: Response): Promise<void> {
    try {
      const questionId = Number(req.params.id);
      const userId = Number(req.body.userId);

      const out = await redeem({ userId, questionId });
      res.json({ success: true, message: "Redeemed", data: out });
    } catch (error: any) {
      logger.error("Redeem error:", error);
      res.status(400).json({ success: false, message: error.message || "Redeem failed" });
    }
  }
}

export default new OrderController();
