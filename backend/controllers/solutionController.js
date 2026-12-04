const Solution = require('../models/Solution');
const Question = require('../models/Question');

const getSolutionsForQuestion = async (req, res) => {
  try {
    const questionId = req.params.id;
    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found.',
      });
    }

    // Sort highest-upvoted solutions first
    const solutions = await Solution.find({ question: questionId }).sort({
      upvotesCount: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: solutions.length,
      solutions,
    });
  } catch (error) {
    console.error('Get Solutions Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving solutions.',
    });
  }
};

const addSolution = async (req, res) => {
  try {
    const questionId = req.params.id;
    const { approachName, timeComplexity, spaceComplexity, language, explanation, code } = req.body;

    if (!approachName || !timeComplexity || !spaceComplexity || !code) {
      return res.status(400).json({
        success: false,
        message: 'Approach name, time complexity, space complexity, and code are required.',
      });
    }

    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found.',
      });
    }

    const solution = await Solution.create({
      question: questionId,
      approachName: approachName.trim(),
      timeComplexity: timeComplexity.trim(),
      spaceComplexity: spaceComplexity.trim(),
      language: language || 'Java',
      explanation: explanation ? explanation.trim() : '',
      code: code.trim(),
      author: req.user._id,
      authorName: req.user.name,
      upvotes: [],
      upvotesCount: 0,
    });

    question.solutionsCount = (question.solutionsCount || 0) + 1;
    await question.save();

    return res.status(201).json({
      success: true,
      message: 'Solution added successfully!',
      solution,
    });
  } catch (error) {
    console.error('Add Solution Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error while adding solution.',
    });
  }
};

// Toggle upvote so each student can vote once per solution
const toggleUpvote = async (req, res) => {
  try {
    const solution = await Solution.findById(req.params.id);
    if (!solution) {
      return res.status(404).json({
        success: false,
        message: 'Solution not found.',
      });
    }

    const userId = req.user._id.toString();
    const alreadyUpvoted = solution.upvotes.some((id) => id.toString() === userId);

    if (alreadyUpvoted) {
      solution.upvotes = solution.upvotes.filter((id) => id.toString() !== userId);
    } else {
      solution.upvotes.push(req.user._id);
    }

    solution.upvotesCount = solution.upvotes.length;
    await solution.save();

    return res.status(200).json({
      success: true,
      hasUpvoted: !alreadyUpvoted,
      upvotesCount: solution.upvotesCount,
      message: alreadyUpvoted ? 'Upvote removed.' : 'Solution upvoted!',
    });
  } catch (error) {
    console.error('Upvote Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating upvote.',
    });
  }
};

module.exports = {
  getSolutionsForQuestion,
  addSolution,
  toggleUpvote,
};
