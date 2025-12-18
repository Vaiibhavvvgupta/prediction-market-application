import { query, body, param } from "express-validator";

export class OrderValidator {
  private static instance: OrderValidator;
  public static getInstance(): OrderValidator {
    if (!OrderValidator.instance) OrderValidator.instance = new OrderValidator();
    return OrderValidator.instance;
  }

  // GET /orders/quote-buy
  quoteBuy() {
    return [
      query("questionId").exists().withMessage("questionId required").isInt({ gt: 0 }).withMessage("enter valid questionId"),
      query("outcomeIndex").exists().withMessage("outcomeIndex required").isInt({ min: 0 }),
      query("shares").exists().withMessage("shares required").isFloat({ gt: 0 }),
      query("includeFees").optional().isBoolean().withMessage("includeFees must be boolean")
    ];
  }

  // GET /orders/quote-sell
  quoteSell() {
    return [
      query("questionId").exists().isInt({ gt: 0 }),
      query("outcomeIndex").exists().isInt({ min: 0 }),
      query("shares").exists().isFloat({ gt: 0 }),
      query("includeFees").optional().isBoolean()
    ];
  }

  // GET /orders/quote-by-budget
  quoteByBudget() {
    return [
      query("questionId").exists().isInt({ gt: 0 }),
      query("outcomeIndex").exists().isInt({ min: 0 }),
      query("budgetGross").exists().withMessage("budgetGross required").isFloat({ gt: 0 })
    ];
  }

    submitTPSL() {
    return [
      body("userId").exists().withMessage("userId required").isInt({ gt: 0 }),
      body("questionId").exists().withMessage("questionId required").isInt({ gt: 0 }).withMessage("questionId must be greater that one"),
      body("outcomeIndex").exists().withMessage("outcomeIndex required").isInt({ min: 0 }),
      body("timeInForce").optional().isIn(["GTC", "IOC", "gtc", "ioc"]),
      body("shares").exists().withMessage("shares required").isFloat({ gt: 0 }).withMessage("shares must be greater than zero"),
      body("takeProfitPrice").optional().isFloat({ gt: 0 }),
      body("stopLossPrice").optional().isFloat({ gt: 0 }),
      body("idempotencyKey").optional().isUUID().withMessage("idempotencyKey must be UUID"),
    ]
  }

  // POST /orders/submit-order
  submitOrder() {
    console.log("entere")
    return [
      body("userId").exists().withMessage("userId required").isInt({ gt: 0 }),
      body("questionId").exists().withMessage("questionId required").isInt({ gt: 0 }).withMessage("questionId must be greater that one"),
      body("outcomeIndex").exists().withMessage("outcomeIndex required").isInt({ min: 0 }),
      body("side").exists().withMessage("side required").isIn(["BUY", "SELL", "buy", "sell"]).withMessage("side must be BUY or SELL"),
      body("type").exists().withMessage("type required").isIn(["MARKET", "LIMIT", "market", "limit"]).withMessage("type must be MARKET or LIMIT"),
      body("shares").exists().withMessage("shares required").isFloat({ gt: 0 }).withMessage("shares must be greater than zero"),

      body("timeInForce").optional().isIn(["GTC", "IOC", "gtc", "ioc"]),
      body("maxCost").optional().isFloat({ gt: 0 }),
      body("minProceeds").optional().isFloat({ gt: 0 }),
      body("idempotencyKey").optional().isUUID().withMessage("idempotencyKey must be UUID"),

      // cross-field logic
      body().custom((val) => {
        const side = String(val.side || "").toUpperCase();
        const type = String(val.type || "").toUpperCase();
        if (type === "LIMIT" && side === "BUY" && !(val.maxCost > 0)) {
          throw new Error("LIMIT BUY requires maxCost");
        }
        if (type === "LIMIT" && side === "SELL" && !(val.minProceeds > 0)) {
          throw new Error("LIMIT SELL requires minProceeds");
        }
        if (type === "MARKET" && (val.maxCost != null || val.minProceeds != null)) {
          throw new Error("MARKET order must not include maxCost/minProceeds");
        }
        return true;
      })
    ];
  }

  // POST /orders/:id/cancel
  cancel() {
    return [
      param("id").exists().isInt({ gt: 0 }),
      body("userId").exists().isInt({ gt: 0 })
    ];
  }

  // GET /orders
  list() {
    return [
      query("userId").optional().isInt({ gt: 0 }),
      query("questionId").optional().isInt({ gt: 0 }),
      query("status").optional().isIn(["NEW","PARTIALLY_FILLED","FILLED","CANCELLED","REJECTED"]),
      query("type").optional().isIn(["MARKET","LIMIT"]),
      query("side").optional().isIn(["BUY","SELL"]),
      query("limit").optional().isInt({ gt: 0, lt: 201 }),
      query("offset").optional().isInt({ min: 0 })
    ];
  }

  // GET /orders/:id
  getById() {
    return [ param("id").exists().isInt({ gt: 0 }) ];
  }

  // POST /markets/:id/settle-queued
  settleQueued() {
    return [ param("id").exists().isInt({ gt: 0 }) ];
  }

  // POST /admin/markets/:id/resolve
  resolve() {
    return [
      param("id").exists().isInt({ gt: 0 }),
      body("winningOutcomeIndex").exists().isInt({ min: 0 }),
      body("cancelResting").optional().isBoolean()
    ];
  }

  // POST /markets/:id/redeem
  redeem() {
    return [
      param("id").exists().isInt({ gt: 0 }),
      body("userId").exists().isInt({ gt: 0 })
    ];
  }
}

export default OrderValidator.getInstance();
