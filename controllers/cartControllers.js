const mongoose = require("mongoose");
const Product = require("../models/Product")

exports.addToCart = async (req, res) => {

    try {
        const { productId, quantity = 1 } = req.body

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                message: "Invalid product ID"
            })
        }

        const parsedQty = Number(quantity);
        if (
            typeof quantity === "boolean" ||
            quantity === "" ||
            quantity === null ||
            !Number.isInteger(parsedQty) ||
            parsedQty < 1
        ) {
            return res.status(400).json({
                message: "Quantity must be a whole number of at least 1"
            });
        }

        const product = await Product.findById(productId);

        if (!product || !product.isActive) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        if (product.stock === 0) {
            return res.status(400).json({
                message: "Out of stock"
            })
        }

        if (product.stock < parsedQty) {
            return res.status(400).json({
                message: "Low on stock"
            })
        }

        const alreadyInCart = req.user.cart.some(
            (item) => item.product.toString() === String(productId)
        );

        if (alreadyInCart) {
            return res.status(409).json({
                message: "Already in your cart"
            })
        }

        req.user.cart.push({ product: productId, quantity: parsedQty });
        await req.user.save();

        res.status(200).json({
            message: "Added to cart",
            cart: req.user.cart
        })
    } catch (err) {
        res.status(500).json({
            message: "Server error"
        })
    }

}

exports.removeItem = async (req, res) => {
    try {
        const { productId } = req.params;
        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const itemIndex = req.user.cart.findIndex(
            (item) => item.product.toString() === productId
        );

        if (itemIndex === -1) {
            return res.status(404).json({
                message: "Product not in cart"
            })
        }

        req.user.cart[itemIndex].quantity -= 1;

        if (req.user.cart[itemIndex].quantity < 1) {
            req.user.cart.splice(itemIndex, 1);
        }

        await req.user.save();

        res.status(200).json({
            message: "Cart updated",
            Cart: req.user.cart
        })
    } catch (err) {
        res.status(500).json({
            message: "Server error"
        })
    }
}

exports.getCart = async (req, res) => {

    try {
        await req.user.populate("cart.product")

        const validItems = req.user.cart.filter(
            (item) => item.product && item.product.isActive
        );

        const items = validItems.map((item) => {
            const { _id, name, price, stock } = item.product
            const quantity = item.quantity

            return {
                product: _id,
                name,
                price,
                quantity,
                lineTotal: price * quantity,
                outOfStock: stock === 0,
                lowOnStock: quantity > stock
            };
        });

        const cartTotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

        res.status(200).json({
            items,
            cartTotal
        });
    } catch (err) {
        console.error(err)
        res.status(500).json({
            message: "Server error"
        })
    }
}