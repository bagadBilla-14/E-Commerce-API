const { z } = require("zod");


exports.signupSchema = z.object({
    username: z.string().trim().min(2, "Username must be at least 2 characters").max(50),
    email: z.string().trim().toLowerCase().email("Invalid email address").max(254),

    password: z.string().min(6, "Password must be at least 6 characters").max(72),
});

exports.loginSchema = z.object({
    email: z.string().trim().toLowerCase().email("Invalid email address"),
    password: z.string().min(1, "Password is required").max(128),
});


const productFields = {
    name: z.string().trim().min(1, "Name is required").max(100),
    description: z.string().trim().max(1000),
    category: z.string().trim().max(50),
    price: z.number().int("Price must be a whole number (smallest currency unit)").min(1),
    stock: z.number().int("Stock must be a whole number").min(0),
    isActive: z.boolean(),
};

exports.createProductSchema = z.object({
    name: productFields.name,
    price: productFields.price,
    description: productFields.description.optional(),
    category: productFields.category.optional(),
    stock: productFields.stock.optional(),
});

exports.updateProductSchema = z
    .object(productFields)
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "Provide at least one field to update",
    });


exports.addToCartSchema = z.object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),
    quantity: z.number().int("Quantity must be a whole number").min(1).optional(),
});


exports.updateOrderStatusSchema = z.object({
    status: z.enum(["shipped", "delivered"]),
});