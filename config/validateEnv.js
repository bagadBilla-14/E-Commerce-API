const REQUIRED_ENV_VARS = [
    "MONGODB_URI",
    "JWT_SECRET",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "CLIENT_URL",
];

exports.validateEnv = () => {
    const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]?.trim());
    if (missing.length > 0) {
        console.erroe(
            `FATAL : Missing required environmental variable(s) : ${missing.join(", ")}`
        );
        process.exit(1);
    }
}