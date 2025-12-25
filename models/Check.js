const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema(
  {
    site: String,
    url: String,
    title: String,
  },
  { _id: false }
);

const checkSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
  classification: { type: String, enum: ['News Story', 'Factual Statement'], default: 'News Story' },
    keywords: [{ type: String }],
    verdict: { type: String, enum: ['FALSE', 'UNKNOWN'], default: 'UNKNOWN' },
  articles: [articleSchema],
  knowledgeArticles: [articleSchema],
    contextArticles: [articleSchema],
    correctiveSource: {
      site: String,
      url: String,
      title: String,
    },
  summary: { type: String },
  clarification: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Check', checkSchema);
