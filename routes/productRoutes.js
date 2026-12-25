const router = require("express").Router();
const { getProducts, getProductById, getAllProductsAdmin, getProductByIdAdmin, createProduct, updateProduct, deleteProduct, } = require("../controllers/productController");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate")
const { createProductSchema, updateProductSchema } = require("../validators/schemas")

router.get("/admin/all", protect, adminOnly, getAllProductsAdmin);
router.get("/admin/:id", protect, adminOnly, getProductByIdAdmin);

router.get("/", getProducts);
router.get("/:id", getProductById);

router.post("/", protect, adminOnly, validate(createProductSchema), createProduct);
router.put("/:id", protect, adminOnly, validate(updateProductSchema), updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

module.exports = router;