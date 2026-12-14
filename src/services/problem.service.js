const sanitizeMarkdownContent = require("../utils/markdownSanitizer");
const BadRequest = require("../errors/badrequest.error");

const allowedDifficulties = ["easy", "medium", "hard"];

class ProblemService {
    constructor(problemRepository) {
        this.problemRepository = problemRepository;
    }

    async createProblem(problemData) {
        if (!problemData || typeof problemData !== "object" || Array.isArray(problemData)) {
            throw new BadRequest("problem data", { fields: ["body"] });
        }

        const invalidFields = ["title", "description"].filter((field) =>
            typeof problemData[field] !== "string" || problemData[field].trim().length === 0
        );
        if (problemData.difficulty !== undefined && !allowedDifficulties.includes(problemData.difficulty)) {
            invalidFields.push("difficulty");
        }
        if (problemData.editorial !== undefined && problemData.editorial !== null && typeof problemData.editorial !== "string") {
            invalidFields.push("editorial");
        }
        if (problemData.testCases !== undefined && !Array.isArray(problemData.testCases)) {
            invalidFields.push("testCases");
        }
        if (problemData.codeStubs !== undefined && !Array.isArray(problemData.codeStubs)) {
            invalidFields.push("codeStubs");
        }
        if (invalidFields.length > 0) {
            throw new BadRequest("problem data", { fields: invalidFields });
        }

        const normalizedProblem = {
            ...problemData,
            title: problemData.title.trim(),
            description: sanitizeMarkdownContent(problemData.description)
        };
        if (typeof problemData.editorial === "string") {
            normalizedProblem.editorial = sanitizeMarkdownContent(problemData.editorial);
        }

        return this.problemRepository.createProblem(normalizedProblem);
    }

    async getProblem(problemId) {
        return this.problemRepository.getProblem(problemId);
    }

    async getAllProblems() {
        return this.problemRepository.getAllProblems();
    }

    async deleteProblem(problemId) {
        return this.problemRepository.deleteProblem(problemId);
    }
}

module.exports = ProblemService;
