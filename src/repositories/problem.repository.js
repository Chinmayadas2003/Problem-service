const { Problem } = require("../models");
const NotFound = require("../errors/notFound.error");

class ProblemRepository {
    async createProblem(problemData) {
        return Problem.create({
            title: problemData.title,
            description: problemData.description,
            difficulty: problemData.difficulty,
            editorial: problemData.editorial,
            codeStubs: problemData.codeStubs,
            testCases: problemData.testCases ?? []
        });
    }

    async getAllProblems() {
        return Problem.find({});
    }

    async getProblem(id) {
        const problem = await Problem.findById(id);
        if (!problem) {
            throw new NotFound("Problem", id);
        }
        return problem;
    }

    async deleteProblem(id) {
        const deletedProblem = await Problem.findByIdAndDelete(id);
        if (!deletedProblem) {
            throw new NotFound("Problem", id);
        }
        return deletedProblem;
    }
}

module.exports = ProblemRepository;
