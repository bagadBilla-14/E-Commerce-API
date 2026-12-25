const Stripe = require("stripe");
const Order = require("../models/Order")
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const mongoose = require("mongoose");

const CURRENCY = process.env.CURRENCY || "inr";

const ALLOWED_TRANSITIONS = {
    paid: ["shipped"],
    shipped: ["delivered"],
};

const ORDER_STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];

exports.createCheckout = async (req, res) => {
    try {
        await req.user.populate("cart.product");

        const validItems = req.user.cart.filter(
            (item) => item.product && item.product.isActive
        )
        if (validItems.length === 0) {
            return res.status(400).json({
                message: "Cart is empty"
            })
        }

        const short = validItems.find(
            (item) => item.quantity > item.product.stock
        )

        if (short) {
            return res.status(400).json({
                message: `Low on stock ${short.product.name}`
            })
        }


        const orderItems = validItems.map((item) => ({
            product: item.product._id,
            name: item.product.name,
            price: item.product.price,
            quantity: item.quantity,
        }));

        const totalAmount = orderItems.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
        );

        const order = await Order.create({
            user: req.user._id,
            items: orderItems,
            totalAmount,
        });


        let session;
        try {
            session = await stripe.checkout.sessions.create({
                mode: "payment",
                line_items: orderItems.map((item) => ({
                    price_data: {
                        currency: CURRENCY,
                        product_data: { name: item.name },
                        unit_amount: item.price,
                    },
                    quantity: item.quantity,
                })),
                success_url: `${process.env.CLIENT_URL}/success`,
                cancel_url: `${process.env.CLIENT_URL}/cancel`,
                metadata: { orderId: order._id.toString() },
            });
        } catch (stripeErr) {
            order.status = "cancelled";
            await order.save();
            throw stripeErr;
        }

        order.stripeSessionId = session.id;
        await order.save();

        res.status(200).json({
            orderId: order._id,
            url: session.url,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
}

exports.getMyOrders = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const filter = { user: req.user._id };

        if (status && ORDER_STATUSES.includes(status)) {
            filter.status = status;
        }

        const pageNum = Math.max(1, Number(page) || 1);
        const limitNum = Math.max(1, Number(limit) || 10);
        const skip = (pageNum - 1) * limitNum;

        const orders = await Order.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)

        const total = await Order.countDocuments(filter);

        res.status(200).json({
            total,
            page: pageNum,
            orders
        })
    } catch (err) {
        console.error('Error in getMyOrders', err);
        res.status(500).json({
            message: "Failed to fetch orders"
        })
    }
}

exports.getMyOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid order ID"
            })
        }

        const order = await Order.findById(id);

        if (!order || !order.user.equals(req.user._id)) {
            return res.status(404).json({
                message: "Order not found"
            })
        }

        res.json(order);
    } catch (err) {
        return res.status(500).json({ message: "Failed to fetch order" });
    }
}

exports.getAllOrdersAdmin = async (req, res) => {
    try {
        const { status, user, page = 1, limit = 10 } = req.query;
        const filter = {};

        if (status && ORDER_STATUSES.includes(status)) {
            filter.status = status;
        }

        if (user) {
            if (!mongoose.isValidObjectId(user)) {
                return res.status(400).json({ message: "Invalid user ID" });
            }
            filter.user = user;
        }

        const pageNum = Math.max(1, Number(page) || 1);
        const limitNum = Math.max(1, Number(limit) || 10);
        const skip = (pageNum - 1) * limitNum;

        const [orders, total] = await Promise.all([
            Order.find(filter)
                .populate("user", "username email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Order.countDocuments(filter),
        ]);

        return res.status(200).json({
            total,
            page: pageNum,
            orders,
        });
    } catch (error) {
        console.error("Error in getAllOrders:", error);
        return res.status(500).json({ message: "Failed to fetch orders" });
    }
}

exports.getOrderByIdAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }

        const order = await Order.findById(id).populate("user", "username email");

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        return res.status(200).json(order);
    } catch (error) {
        console.error("Error in getOrderByIdAdmin:", error);
        return res.status(500).json({ message: "Failed to fetch order" });
    }
}

exports.updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }

        const { status } = req.body;
        if (!status) {
            return res.status(400).json({ message: "New status is required" });
        }

        const order = await Order.findById(id);
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        const allowedNext = ALLOWED_TRANSITIONS[order.status] || [];
        if (!allowedNext.includes(status)) {
            return res.status(400).json({
                message: `Cannot move from ${order.status} to ${status}`,
            });
        }

        order.status = status;
        await order.save();

        return res.status(200).json(order);
    } catch (error) {
        console.error("Error in updateOrderStatus:", error);
        return res.status(500).json({ message: "Failed to update order status" });
    }
}