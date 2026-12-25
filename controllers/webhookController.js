const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const stripe = require("../config/stripe");

exports.stripeWebhook = async (req, res) => {
    const signature = req.headers["stripe-signature"];
    let event;

    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        console.error("Webhook signature check failed:", err.message);
        return res.status(400).json({ message: "Invalid signature" });
    }

    try {
        if (event.type === "checkout.session.completed") {
            const session = event.data.object;

            if (session.payment_status !== "paid") {
                return res.status(200).json({ received: true });
            }

            const orderId = session.metadata && session.metadata.orderId;
            if (!orderId) {
                console.error("Session has no orderId in metadata:", session.id);
                return res.status(200).json({ received: true });
            }

            const order = await Order.findOneAndUpdate(
                { _id: orderId, status: "pending" },
                { status: "paid", paidAt: new Date() },
                { new: true }
            );

            if (!order) {
                return res.status(200).json({ received: true });
            }

            for (const item of order.items) {
                const result = await Product.updateOne(
                    { _id: item.product, stock: { $gte: item.quantity } },
                    { $inc: { stock: -item.quantity } }
                );

                if (result.modifiedCount === 0) {
                    console.error(
                        `STOCK PROBLEM: order ${order._id} paid but product ${item.product} (${item.name}) had too little stock`
                    );
                }
            }

            await User.updateOne({ _id: order.user }, { $set: { cart: [] } });
        }

        if (event.type === "checkout.session.expired") {
            const orderId = event.data.object.metadata && event.data.object.metadata.orderId;
            if (orderId) {
                await Order.updateOne(
                    { _id: orderId, status: "pending" },
                    { status: "cancelled" }
                );
            }
        }

        res.status(200).json({ received: true });
    } catch (err) {
        console.error("Webhook processing failed:", err);
        res.status(500).json({ message: "Webhook processing failed" });
    }
};