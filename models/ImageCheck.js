const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema(
  {
    site: String,
    url: String,
    title: String,
  },
  { _id: false }
);

const imageCheckSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    imageUrl: { type: String, required: true },
    claimText: { type: String },
    caption: { type: String },
    aiAssessment: { type: String },
    keywords: [{ type: String }],
    verdict: { type: String, enum: ['FALSE', 'UNKNOWN'], default: 'UNKNOWN' },
    articles: [articleSchema],
    correctiveSource: {
      site: String,
      url: String,
      title: String,
    },
    clarification: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ImageCheck', imageCheckSchema);
