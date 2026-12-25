const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    category: {
        type: String,
        trim: true
    },
    price: {
        type: Number,
        required: true,
        min: 0,
        validate: {
            validator: Number.isInteger,
            message: "Price must be a whole number in the smallest currency unit",
        }
    },
    stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
        validate: {
            validator: Number.isInteger,
            message: "Stock must be a whole number"
        }
    },
    isActive: {
        type: Boolean,
        defalut: true
    },

}, { timestamps: true },)

productSchema.index({ name: "text", description: "text" });
module.exports = mongoose.model("Product", productSchema);