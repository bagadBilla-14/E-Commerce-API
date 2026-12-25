exports.notFound = (req, res, next) => {
    const error = new Error(`Route not found -${req.method} ${req.originalUrl}`);
    res.status(404).json({
        message: error
    });
    next();
}

exports.errorHandler = (err, req, res, next) => {
    console.error(err);
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            message: "Invalid JSON body"
        })
    }

    const status = err.status;
    const message = err.message;

    res.status(status).json({ message });
};