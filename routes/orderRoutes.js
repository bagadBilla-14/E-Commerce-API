const router = require("express").Router();
const { createCheckout, getMyOrders, getMyOrderById, getAllOrdersAdmin, getOrderByIdAdmin, updateOrderStatus } = require("../controllers/orderContorller");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate")
const { updateOrderStatusSchema } = require("../validators/schemas");


router.post("/checkout", protect, createCheckout);
router.get("/", protect, getMyOrders);
router.get("/:id", protect, getMyOrderById);
router.get("/admin/all", protect, adminOnly, getAllOrdersAdmin);
router.get("/admin/:id", protect, adminOnly, getOrderByIdAdmin);
router.put("/admin/:id/status", protect, adminOnly, validate(updateOrderStatusSchema), updateOrderStatus);
module.exports = router;