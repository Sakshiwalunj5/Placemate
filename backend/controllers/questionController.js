const Question = require('../models/Question');
const { normalizeText, escapeRegex } = require('../utils/textHelper');

const createQuestion = async (req, res) => {
  try {
    const { title, description, company, role, difficulty, topic, year } = req.body;

    if (!title || !description || !company || !role || !difficulty || !topic || !year) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required. Please fill in all question details.',
      });
    }

    const cleanTitle = normalizeText(title);

    // Block duplicate question titles regardless of letter case or extra spaces
    const existingQuestion = await Question.findOne({
      title: new RegExp('^' + escapeRegex(cleanTitle) + '$', 'i'),
    });

    if (existingQuestion) {
      return res.status(409).json({
        success: false,
        existingQuestionId: existingQuestion._id,
        message: `Duplicate question! "${existingQuestion.title}" already exists in the portal (${existingQuestion.company}).`,
      });
    }

    const question = await Question.create({
      title: cleanTitle,
      description: description.trim(),
      company: normalizeText(company),
      role: normalizeText(role),
      difficulty,
      topic: normalizeText(topic),
      year: Number(year),
      author: req.user._id,
      authorName: req.user.name,
    });

    return res.status(201).json({
      success: true,
      message: 'Question posted successfully!',
      question,
    });
  } catch (error) {
    console.error('Create Question Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error while posting question. Please try again.',
    });
  }
};

const getQuestions = async (req, res) => {
  try {
    const { company, role, difficulty, topic, search } = req.query;
    const filter = {};

    if (company && company !== 'All') {
      filter.company = new RegExp('^' + escapeRegex(company.trim()) + '$', 'i');
    }
    if (role && role !== 'All') {
      filter.role = new RegExp('^' + escapeRegex(role.trim()) + '$', 'i');
    }
    if (difficulty && difficulty !== 'All') {
      filter.difficulty = difficulty;
    }
    if (topic && topic !== 'All') {
      filter.topic = new RegExp(escapeRegex(topic.trim()), 'i');
    }
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: searchRegex }, { description: searchRegex }];
    }

    const questions = await Question.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: questions.length,
      questions,
    });
  } catch (error) {
    console.error('Get Questions Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching questions.',
    });
  }
};

const getFilterOptions = async (req, res) => {
  try {
    const companies = await Question.distinct('company');
    const roles = await Question.distinct('role');
    const topics = await Question.distinct('topic');

    return res.status(200).json({
      success: true,
      companies: companies.filter(Boolean).sort(),
      roles: roles.filter(Boolean).sort(),
      topics: topics.filter(Boolean).sort(),
    });
  } catch (error) {
    console.error('Get Filter Options Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving filter options.',
    });
  }
};

const getQuestionById = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found.',
      });
    }

    return res.status(200).json({
      success: true,
      question,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching question details.',
    });
  }
};

module.exports = {
  createQuestion,
  getQuestions,
  getFilterOptions,
  getQuestionById,
};
