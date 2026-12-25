const rateLimit = require("express-rate-limit");

exports.authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { message: "Too many attempts , please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false
})

exports.apiLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { message: "Too many requests, please try again later" },
    standardHeaders: true,
    legacyHeaders: false,
})