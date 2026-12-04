const express = require('express');
const router = express.Router();
const {
  getMyPrepList,
  addQuestionToPrep,
  addCustomPrepItem,
  updatePrepStatus,
  updatePrepNotes,
  deletePrepItem,
} = require('../controllers/prepController');
const { protect } = require('../middleware/authMiddleware');

// All prep list routes are private (require user authentication)
router.use(protect);

// GET all items and metrics, POST add portal question
router.route('/')
  .get(getMyPrepList)
  .post(addQuestionToPrep);

// POST custom private question
router.post('/custom', addCustomPrepItem);

// PATCH status (Not Started, Attempted, Solved)
router.patch('/:id/status', updatePrepStatus);

// PATCH personal notes
router.patch('/:id/notes', updatePrepNotes);

// DELETE item
router.delete('/:id', deletePrepItem);

module.exports = router;
