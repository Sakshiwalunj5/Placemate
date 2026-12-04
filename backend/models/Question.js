const mongoose = require('mongoose');

// Question Schema definition
const questionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please enter a question title'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please enter the question description or problem details'],
      trim: true,
    },
    company: {
      type: String,
      required: [true, 'Please enter the company name'],
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Please enter the job role'],
      trim: true,
    },
    difficulty: {
      type: String,
      required: [true, 'Please select difficulty level'],
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    topic: {
      type: String,
      required: [true, 'Please enter the topic (e.g., Arrays, DBMS, SQL)'],
      trim: true,
    },
    year: {
      type: Number,
      required: [true, 'Please enter the interview year'],
      min: [2018, 'Year must be 2018 or later'],
      max: [2030, 'Year cannot be in the distant future'],
      default: new Date().getFullYear(),
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
    },
    solutionsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);

module.exports = mongoose.model('Question', questionSchema);
