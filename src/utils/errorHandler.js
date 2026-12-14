const logger = require("../config/logger.config");
const BaseError = require("../errors/BaseError");
const { StatusCodes } = require("http-status-codes");

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof BaseError && err.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
            error: err.details || {},
            data: {}
        });
    }

    if (err && err.type === "entity.parse.failed") {
        return res.status(StatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Malformed JSON request body",
            error: {},
            data: {}
        });
    }

    if (err && err.name === "CastError") {
        return res.status(StatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Invalid request data",
            error: {},
            data: {}
        });
    }

    if (err && err.name === "ValidationError") {
        return res.status(StatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Invalid problem data",
            error: { fields: Object.keys(err.errors || {}) },
            data: {}
        });
    }

    const details = err && err.stack ? err.stack : String(err);
    logger.error("Unhandled request error: " + details);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Something went wrong",
        error: {},
        data: {}
    });
}

module.exports = errorHandler;
