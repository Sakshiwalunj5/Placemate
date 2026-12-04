const express = require('express');
const router = express.Router();
const { generateSuggestions } = require('../controllers/aiController');

// Support both POST (with JSON body) and GET (with query parameters)
router.post('/suggestions', generateSuggestions);
router.get('/suggestions', (req, res, next) => {
  req.body = { ...req.query, ...req.body };
  return generateSuggestions(req, res, next);
});

module.exports = router;
