const router = require("express").Router();
const { signup, login } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { loginSchema, signupSchema } = require("../validators/schemas")

router.post("/signup", validate(signupSchema), signup);
router.post("/login", validate(loginSchema), login);
router.get("/me", protect, (req, res) => res.json(req.user));

module.exports = router;