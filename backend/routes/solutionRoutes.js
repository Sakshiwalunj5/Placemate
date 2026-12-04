const express = require('express');
const router = express.Router();
const { toggleUpvote } = require('../controllers/solutionController');
const { protect } = require('../middleware/authMiddleware');

// Upvote route
router.post('/:id/upvote', protect, toggleUpvote);

module.exports = router;
