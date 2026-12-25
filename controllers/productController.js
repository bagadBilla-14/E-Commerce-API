const mongoose = require("mongoose");
const Product = require("../models/Product");

exports.getProducts = async (req, res) => {
    try {
        const { search, category, minPrice, maxPrice, page = 1, limit = 10 } = req.query;
        const filter = { isActive: true };
        if (category) filter.category = category;
        if (search) filter.$text = { $search: search };
        if (minPrice !== undefined || maxPrice !== undefined) {
            const price = {};
            if (minPrice !== undefined && minPrice !== "") price.$gte = Number(minPrice);
            if (maxPrice !== undefined && maxPrice !== "") price.$lte = Number(maxPrice);

            if (Object.keys(price).length > 0) {
                filter.price = price;
            }
        }

        const products = await Product.find(filter)
            .skip((page - 1) * limit)
            .limit(Number(limit));

        const total = await Product.countDocuments(filter);

        res.json({ total, page: Number(page), products })

    } catch (err) {
        res.status(500).json({
            message: "Server Error"
        })
    }
};

exports.getProductById = async (req, res) => {

    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid product ID"
            })
        }

        const product = await Product.findById(id);

        if (!product || product.isActive === false) {
            return res.status(404).json({
                message: "Product not found"
            })
        }

        res.json(product)
    } catch (err) {
        res.status(500).json({ message: "Server error" })
    }
}

exports.createProduct = async (req, res) => {
    try {
        const { name, description, category, price, stock } = req.body
        const product = await Product.create({ name, description, category, price, stock });
        res.status(201).json({ message: "Product successfully created" })
    } catch (err) {
        res.status(400).json({
            message: "Some random error"
        })
    }
}

exports.updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid product ID" });
        }

        // only allow these fields, and only if they were actually sent
        const allowed = ["name", "description", "category", "price", "stock", "isActive"];
        const updates = {};
        allowed.forEach((field) => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });

        const updatedProduct = await Product.findByIdAndUpdate(id, updates, {
            new: true,           // return the updated document
            runValidators: true, // enforce schema rules (min: 0 etc.)
        });

        if (!updatedProduct) {
            return res.status(404).json({ message: "Product not found" });
        }

        res.status(200).json({
            message: "Details updated successfully",
            updatedProduct,
        });
    } catch (err) {
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).json({ message: err.message });
        }
        res.status(500).json({ message: "Server error" });
    }
};

exports.deleteProduct = async (req, res) => {
    try {
        const { id } = req.params
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid product ID"
            })
        }

        const deletedProduct = await Product.findById(id);
        if (!deletedProduct) {
            return res.status(400).json({
                message: "Invalid product ID"
            })
        }

        deletedProduct.isActive = false;
        deletedProduct.save();

        res.status(200).json({
            message: "product deleted successfully",
            deletedProduct
        })
    } catch (err) {
        res.status(500).json({
            message: 'Server error"'
        })
    }
}

exports.getAllProductsAdmin = async (req, res) => {
    try {

        const { search, category, minPrice, maxPrice, isActive, page = 1, limit = 10 } = req.query;
        const filter = {};

        if (isActive === "true") filter.isActive = true;
        if (isActive === "false") filter.isActive = false;

        if (category) filter.category = category;
        if (search) filter.$text = { $search: search };

        const price = {};
        if (minPrice !== undefined && minPrice !== "") price.$gte = Number(minPrice);
        if (maxPrice !== undefined && maxPrice !== "") price.$lte = Number(maxPrice);
        if (Object.keys(price).length > 0) filter.price = price;

        const products = await Product.find(filter)
            .skip((page - 1) * limit)
            .limit(Number(limit));

        const total = await Product.countDocuments(filter)

        res.json({
            total, page: Number(page), products
        });
    } catch (err) {
        res.status(500).json({
            message: "Server error"
        })
    }
}

exports.getProductByIdAdmin = async (req, res) => {
    try {

        const { id } = req.params
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid product ID"
            })
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                message: "Unable to find product"
            })
        }
        res.status(201).json({ product })

    } catch (errr) {
        res.status(500).json({
            message: "Server error"
        })
    }
}