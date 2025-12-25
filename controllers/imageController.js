const { spawn } = require('child_process');
const ImageCheck = require('../models/ImageCheck');
const { generateClarification } = require('../services/geminiService');

function runScraper(keywords) {
  return new Promise((resolve, reject) => {
    const pythonBin = process.env.PYTHON_BIN || 'python3';
    const py = spawn(pythonBin, [
      `${__dirname}/../python/scraper.py`,
      JSON.stringify(keywords),
    ]);
    let stdout = '';
    let stderr = '';
    py.stdout.on('data', (d) => (stdout += d.toString()));
    py.stderr.on('data', (d) => (stderr += d.toString()));
    py.on('close', (code) => {
      if (code !== 0) return reject(new Error(stderr || `Scraper exited ${code}`));
      try { resolve(JSON.parse(stdout || '[]')); } catch (e) { reject(new Error('Invalid JSON from scraper')); }
    });
  });
}

// POST /api/image-check
exports.checkImage = async (req, res) => {
  try {
    const { imageUrl, claimText = '' } = req.body;
    if (!imageUrl) return res.status(400).json({ message: 'imageUrl is required' });

    // Simple keyword heuristic from claim (if any)
    const text = (claimText || '').toLowerCase();
    const words = text.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 3);
    const keywords = Array.from(new Set(words)).slice(0, 8);

    let articles = [];
    try {
      if (keywords.length) articles = await runScraper(keywords);
    } catch (e) {
      console.error('Image scraper error:', e.message);
    }

    const verdict = Array.isArray(articles) && articles.length > 0 ? 'FALSE' : 'UNKNOWN';

    // Build a prompt describing the image claim + URL for Gemini to produce a clarification
    let clarification = null;
    try {
      // Use the image URL as a source; if scrapers found sources, prefer the first debunk link
      const sourceUrl = (articles[0] && articles[0].url) || imageUrl;
      clarification = await generateClarification({ claimText: claimText || `Image: ${imageUrl}`, sourceUrl });
    } catch (e) {
      console.error('Gemini clarification (image) error:', e.message);
    }

    // Save
    const doc = await ImageCheck.create({
      user: req.user._id,
      imageUrl,
      claimText,
      keywords,
      verdict,
      articles,
      clarification,
      correctiveSource: articles && articles[0] ? articles[0] : undefined,
    });

    return res.status(201).json({
      id: doc._id,
      verdict,
      keywords,
      articles,
      clarification,
      correctiveSource: doc.correctiveSource,
      message: verdict === 'FALSE' ? 'Debunk likely found' : 'No debunk found for image',
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
}
