const PrepItem = require('../models/PrepItem');
const Question = require('../models/Question');
const { normalizeText, escapeRegex } = require('../utils/textHelper');

// Verify item exists and belongs to the logged-in student
async function findOwnedPrepItem(itemId, userId, res) {
  const item = await PrepItem.findById(itemId);
  if (!item) {
    res.status(404).json({ success: false, message: 'Prep item not found.' });
    return null;
  }
  if (item.user.toString() !== userId.toString()) {
    res.status(403).json({ success: false, message: 'Not authorized to modify this item.' });
    return null;
  }
  return item;
}

const getMyPrepList = async (req, res) => {
  try {
    const userId = req.user._id;
    const { status, difficulty, search } = req.query;
    const query = { user: userId };

    if (status && status !== 'All') query.status = status;
    if (difficulty && difficulty !== 'All') query.difficulty = difficulty;

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { title: searchRegex },
        { company: searchRegex },
        { topic: searchRegex },
      ];
    }

    const items = await PrepItem.find(query).sort({ updatedAt: -1 });

    // Calculate overall metrics across all items for this user
    const allItems = await PrepItem.find({ user: userId });
    const total = allItems.length;
    const solved = allItems.filter((item) => item.status === 'Solved').length;
    const attempted = allItems.filter((item) => item.status === 'Attempted').length;
    const notStarted = allItems.filter((item) => item.status === 'Not Started').length;
    const percentage = total > 0 ? Math.round((solved / total) * 100) : 0;

    return res.status(200).json({
      success: true,
      metrics: {
        total,
        solved,
        attempted,
        notStarted,
        percentage,
        progressText: `${solved} of ${total} solved`,
      },
      count: items.length,
      items,
    });
  } catch (error) {
    console.error('Get Prep List Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving prep list.',
    });
  }
};

const addQuestionToPrep = async (req, res) => {
  try {
    const userId = req.user._id;
    const { questionId } = req.body;

    if (!questionId) {
      return res.status(400).json({
        success: false,
        message: 'Question ID is required.',
      });
    }

    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found.',
      });
    }

    const cleanTitle = normalizeText(question.title);
    const existing = await PrepItem.findOne({
      user: userId,
      $or: [
        { question: questionId },
        { title: new RegExp('^' + escapeRegex(cleanTitle) + '$', 'i') },
      ],
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This question is already in your prep list!',
      });
    }

    const prepItem = await PrepItem.create({
      user: userId,
      question: question._id,
      isCustom: false,
      title: cleanTitle,
      company: question.company || 'General',
      role: question.role || 'Software Engineer',
      difficulty: question.difficulty || 'Medium',
      topic: question.topic || 'General',
      status: 'Not Started',
      notes: '',
    });

    return res.status(201).json({
      success: true,
      message: 'Added to your Prep List successfully!',
      item: prepItem,
    });
  } catch (error) {
    console.error('Add to Prep List Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error adding to prep list.',
    });
  }
};

const addCustomPrepItem = async (req, res) => {
  try {
    const userId = req.user._id;
    const { title, company, role, difficulty, topic, notes } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Question title is required.',
      });
    }

    const cleanTitle = normalizeText(title);
    const existing = await PrepItem.findOne({
      user: userId,
      title: new RegExp('^' + escapeRegex(cleanTitle) + '$', 'i'),
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This question is already in your prep list!',
      });
    }

    const prepItem = await PrepItem.create({
      user: userId,
      question: null,
      isCustom: true,
      title: cleanTitle,
      company: company && company.trim() !== '' ? company.trim() : 'General',
      role: role && role.trim() !== '' ? role.trim() : 'Software Engineer',
      difficulty: difficulty || 'Medium',
      topic: topic && topic.trim() !== '' ? topic.trim() : 'General',
      status: 'Not Started',
      notes: notes && notes.trim() !== '' ? notes.trim() : '',
    });

    return res.status(201).json({
      success: true,
      message: 'Custom question added to your private prep list!',
      item: prepItem,
    });
  } catch (error) {
    console.error('Add Custom Prep Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error creating custom prep item.',
    });
  }
};

const updatePrepStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    const validStatuses = ['Not Started', 'Attempted', 'Solved'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be: Not Started, Attempted, or Solved.',
      });
    }

    const item = await findOwnedPrepItem(req.params.id, req.user._id, res);
    if (!item) return;

    item.status = status;
    await item.save();

    return res.status(200).json({
      success: true,
      message: `Status updated to "${status}".`,
      item,
    });
  } catch (error) {
    console.error('Update Prep Status Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error updating status.',
    });
  }
};

const updatePrepNotes = async (req, res) => {
  try {
    const { notes } = req.body || {};
    const item = await findOwnedPrepItem(req.params.id, req.user._id, res);
    if (!item) return;

    item.notes = typeof notes === 'string' ? notes.trim() : '';
    await item.save();

    return res.status(200).json({
      success: true,
      message: 'Notes saved successfully.',
      item,
    });
  } catch (error) {
    console.error('Update Notes Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error saving notes.',
    });
  }
};

const deletePrepItem = async (req, res) => {
  try {
    const item = await findOwnedPrepItem(req.params.id, req.user._id, res);
    if (!item) return;

    await item.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Question removed from your prep list.',
    });
  } catch (error) {
    console.error('Delete Prep Item Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error deleting prep item.',
    });
  }
};

module.exports = {
  getMyPrepList,
  addQuestionToPrep,
  addCustomPrepItem,
  updatePrepStatus,
  updatePrepNotes,
  deletePrepItem,
};
