const express = require('express');
const router = express.Router();
const {
  createQuestion,
  getQuestions,
  getFilterOptions,
  getQuestionById,
} = require('../controllers/questionController');
const {
  getSolutionsForQuestion,
  addSolution,
} = require('../controllers/solutionController');
const { protect } = require('../middleware/authMiddleware');

// Get unique filter values
router.get('/filters', getFilterOptions);

// Public route to get all questions, Protected route to post
router.route('/')
  .get(getQuestions)
  .post(protect, createQuestion);

// Get single question by ID
router.route('/:id')
  .get(getQuestionById);

// Question solutions routes
router.route('/:id/solutions')
  .get(getSolutionsForQuestion)
  .post(protect, addSolution);

module.exports = router;
