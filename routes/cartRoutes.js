const router = require("express").Router();
const { addToCart, removeItem, getCart } = require("../controllers/cartControllers");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate")
const { addToCartSchema } = require("../validators/schemas")

router.get("/", protect, getCart);
router.post("/", protect, validate(addToCartSchema), addToCart)
router.delete("/:productId", protect, removeItem)

module.exports = router;

