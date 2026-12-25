const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, trim: true },

    email: { type: String, required: true, unique: true },

    password: { type: String, required: true, minLength: 6, select: false },

    isAdmin: { type: Boolean, default: false },

    cart: [
        {
            product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
            quantity: { type: Number, default: 1, min: 1 },
        },
    ],
});

userSchema.pre("save", async function()  {
    if (!this.isModified("password")) return;   
    this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (plain) {
    return bcrypt.compare(plain, this.password);
}

module.exports = mongoose.model("User", userSchema);