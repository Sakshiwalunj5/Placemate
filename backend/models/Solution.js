const mongoose = require('mongoose');

// Solution Schema definition
const solutionSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: [true, 'Question ID is required'],
    },
    approachName: {
      type: String,
      required: [true, 'Please enter an approach name (e.g., Optimal Two-Pointer, Brute Force)'],
      trim: true,
      maxlength: [100, 'Approach name cannot exceed 100 characters'],
    },
    timeComplexity: {
      type: String,
      required: [true, 'Please enter time complexity (e.g., O(N))'],
      trim: true,
    },
    spaceComplexity: {
      type: String,
      required: [true, 'Please enter space complexity (e.g., O(1))'],
      trim: true,
    },
    language: {
      type: String,
      default: 'Java',
      enum: ['C++', 'Java', 'Python', 'JavaScript', 'C'],
    },
    explanation: {
      type: String,
      default: '',
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Please enter your solution code'],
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
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    upvotesCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);

module.exports = mongoose.model('Solution', solutionSchema);
