import { Router } from "express";
import OrderController from "../../components/controllers/order/orderController";
import OrderValidator from "../../components/validators/order/OrderValidator";
import { validateRequest } from '../../middleware/validation';
import { auth } from "../../middleware/auth";


/**
 * @constant {express.Router}
 */
const router: Router = Router();

// Quotes
router.get("/orders/quote-buy",  OrderValidator.quoteBuy(), validateRequest, OrderController.quoteBuy);
router.get("/orders/quote-sell", OrderValidator.quoteSell(), validateRequest, OrderController.quoteSell);
router.get("/orders/quote-by-budget", OrderValidator.quoteByBudget(), validateRequest, OrderController.quoteByBudget);

// Orders
router.post('/orders/submit-order',auth, OrderValidator.submitOrder(), validateRequest, OrderController.submitOrder);
router.post('/orders/submit-tpsl',auth, OrderValidator.submitTPSL(), validateRequest, OrderController.submitTPSL);
router.post("/orders/:id/cancel",auth, OrderValidator.cancel(), validateRequest, OrderController.cancel);

router.get("/orders", OrderValidator.list(), validateRequest, OrderController.list);
router.get("/orders/:id", OrderValidator.getById(), validateRequest, OrderController.getById);

// Queue settlement (usually automatic, but endpoint provided)
router.post("/markets/:id/settle-queued", OrderValidator.settleQueued(), validateRequest, OrderController.settleQueued);

// Resolution & Redemption
router.post("/admin/markets/:id/resolve", OrderValidator.resolve(), validateRequest, OrderController.resolve);
router.post("/markets/:id/redeem", OrderValidator.redeem(), validateRequest, OrderController.redeem);

export default router;
    