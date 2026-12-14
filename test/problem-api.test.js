const assert = require("node:assert/strict");
const test = require("node:test");
const Module = require("node:module");

const statusCodes = {
    BAD_REQUEST: 400,
    NOT_FOUND: 404,
    INTERNAL_SERVER_ERROR: 500
};
const logMessages = [];
const sanitizeCalls = [];
let createdProblem;
let foundProblem;
let deletedProblem;

const fakeProblemModel = {
    create: async (data) => {
        createdProblem = data;
        return data;
    },
    findById: async () => foundProblem,
    findByIdAndDelete: async () => deletedProblem,
    find: async () => []
};
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
    const parentFile = parent && parent.filename ? parent.filename : "";
    if (request === "http-status-codes") {
        return { StatusCodes: statusCodes };
    }
    if ((request === "../config/logger.config") &&
        (parentFile.endsWith("/src/utils/errorHandler.js") || parentFile.endsWith("/src/repositories/problem.repository.js"))) {
        return { error: (message) => logMessages.push(message) };
    }
    if (request === "../utils/markdownSanitizer" && parentFile.endsWith("/src/services/problem.service.js")) {
        return (content) => {
            sanitizeCalls.push(content);
            return "safe:" + content;
        };
    }
    if (request === "../models" && parentFile.endsWith("/src/repositories/problem.repository.js")) {
        return { Problem: fakeProblemModel };
    }
    return originalLoad.call(this, request, parent, isMain);
};

const BaseError = require("../src/errors/BaseError");
const BadRequest = require("../src/errors/badrequest.error");
const NotFound = require("../src/errors/notFound.error");
const ProblemService = require("../src/services/problem.service");
const ProblemRepository = require("../src/repositories/problem.repository");
const errorHandler = require("../src/utils/errorHandler");
Module._load = originalLoad;

function callErrorHandler(error, headersSent) {
    const response = { statusCode: undefined, body: undefined };
    let forwarded;
    const res = {
        headersSent: Boolean(headersSent),
        status(code) {
            response.statusCode = code;
            return this;
        },
        json(body) {
            response.body = body;
            return this;
        }
    };
    errorHandler(error, {}, res, (nextError) => {
        forwarded = nextError;
    });
    return { response, forwarded };
}

test("rejects invalid create bodies as a 400", async () => {
    const repository = { createProblem: async () => assert.fail("repository should not be called") };
    const service = new ProblemService(repository);
    await assert.rejects(service.createProblem(null), (error) =>
        error instanceof BadRequest &&
        error.statusCode === 400 &&
        error.details.fields.includes("body")
    );
    await assert.rejects(service.createProblem({ title: "  ", description: "valid" }), (error) =>
        error instanceof BadRequest &&
        error.details.fields.includes("title")
    );
});

test("sanitizes editorial and description without mutating the request", async () => {
    sanitizeCalls.length = 0;
    const input = {
        title: "  A problem  ",
        description: "<script>alert(1)</script>",
        editorial: "<script>alert(2)</script>",
        difficulty: "medium",
        testCases: [],
        codeStubs: []
    };
    let received;
    const service = new ProblemService({ createProblem: async (data) => (received = data) });
    await service.createProblem(input);
    assert.equal(input.description, "<script>alert(1)</script>");
    assert.equal(input.editorial, "<script>alert(2)</script>");
    assert.equal(received.title, "A problem");
    assert.equal(received.description, "safe:<script>alert(1)</script>");
    assert.equal(received.editorial, "safe:<script>alert(2)</script>");
    assert.equal(received.difficulty, "medium");
    assert.deepEqual(sanitizeCalls, [input.description, input.editorial]);
});

test("persists all supported create fields", async () => {
    createdProblem = undefined;
    const repository = new ProblemRepository();
    const input = {
        title: "Two Sum",
        description: "Find two values",
        difficulty: "hard",
        editorial: "An explanation",
        testCases: [{ input: "1", output: "2" }],
        codeStubs: [{ language: "PYTHON", userSnippet: "pass" }]
    };
    await repository.createProblem(input);
    assert.deepEqual(createdProblem, input);
});

test("returns 404 errors when get or delete cannot find a problem", async () => {
    foundProblem = null;
    deletedProblem = null;
    const repository = new ProblemRepository();
    await assert.rejects(repository.getProblem("missing-id"), (error) =>
        error instanceof NotFound && error.statusCode === 404
    );
    await assert.rejects(repository.deleteProblem("missing-id"), (error) =>
        error instanceof NotFound && error.statusCode === 404
    );
});

test("maps known client errors and never returns raw internal exceptions", () => {
    const badRequest = callErrorHandler(new BadRequest("problem data", { fields: ["title"] }));
    assert.equal(badRequest.response.statusCode, 400);
    assert.deepEqual(badRequest.response.body.error, { fields: ["title"] });

    const notFound = callErrorHandler(new NotFound("Problem", "abc"));
    assert.equal(notFound.response.statusCode, 404);

    const castError = new Error("CastError details containing secret");
    castError.name = "CastError";
    const castResult = callErrorHandler(castError);
    assert.equal(castResult.response.statusCode, 400);
    assert.equal(castResult.response.body.message, "Invalid request data");
    assert.doesNotMatch(JSON.stringify(castResult.response.body), /secret|stack/i);

    const validationError = new Error("ValidationError details containing secret");
    validationError.name = "ValidationError";
    validationError.errors = { title: {}, description: {} };
    const validationResult = callErrorHandler(validationError);
    assert.equal(validationResult.response.statusCode, 400);
    assert.deepEqual(validationResult.response.body.error.fields, ["title", "description"]);
    assert.doesNotMatch(JSON.stringify(validationResult.response.body), /secret|stack/i);

    const malformedJson = callErrorHandler(Object.assign(new Error("bad JSON secret"), { type: "entity.parse.failed" }));
    assert.equal(malformedJson.response.statusCode, 400);
    assert.equal(malformedJson.response.body.message, "Malformed JSON request body");

    const unknown = callErrorHandler(new Error("database password is secret"));
    assert.equal(unknown.response.statusCode, 500);
    assert.equal(unknown.response.body.message, "Something went wrong");
    assert.doesNotMatch(JSON.stringify(unknown.response.body), /secret|stack/i);
    assert.match(logMessages.at(-1), /database password is secret/);
});

test("forwards errors after response headers are sent", () => {
    const error = new Error("already started");
    const result = callErrorHandler(error, true);
    assert.equal(result.forwarded, error);
});
