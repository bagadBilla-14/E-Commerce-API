require('dotenv').config();
const helmet = require("helmet");
const express = require('express');
const cors = require("cors");
const connectDB = require('./db/db');
const authRoutes = require("./routes/authRoutes")
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const webhookRoutes = require("./routes/webhookRoutes");
const { notFound, errorHandler } = require("./middleware/errorMidlleware");
const { authLimit, apiLimit } = require("./middleware/rateLimiter");
const { validateEnv } = require("./config/validateEnv");

const app = express();
validateEnv();

app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}))

const PORT = process.env.PORT || 3000;

app.use("/api/webhooks", webhookRoutes);

app.use(express.json({ limit: "10kb" }));

app.use("/api/auth/login", authLimit);
app.use("/api/auth/signup", authLimit);
app.use("/api", apiLimit);

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

app.use(express.static("public", { extensions: ["html"] }));

app.use(notFound);
app.use(errorHandler);

connectDB();

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});