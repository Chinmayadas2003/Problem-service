const BaseError = require("./BaseError");
const { StatusCodes } = require("http-status-codes");

class NotFound extends BaseError {
    constructor(resourceName, identifier) {
        super(
            "NotFound",
            StatusCodes.NOT_FOUND,
            resourceName + " with id " + identifier + " was not found",
            { resource: resourceName, id: identifier }
        );
    }
}

module.exports = NotFound;
