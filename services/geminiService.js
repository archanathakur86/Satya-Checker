const fetch = require('node-fetch');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

async function generateSummary({ claimText, realNewsUrl }) {
  if (!GEMINI_API_KEY) {
    return null; // do not block if no key
  }

  const prompt = `You are a fact-checker. A user submitted the claim: '${claimText}'. This is false. The real story is here: '${realNewsUrl}'. Please provide a short, neutral summary of what actually happened.`;

  try {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`Gemini API error: ${resp.status} ${text}`);
    }
    const data = await resp.json();
    const candidate = data.candidates && data.candidates[0];
    const parts = candidate && candidate.content && candidate.content.parts;
    const text = parts && parts[0] && parts[0].text;
    return text || null;
  } catch (err) {
    console.error('Gemini summarize error:', err.message);
    return null;
  }
}

module.exports = { generateSummary };
async function classifyClaim(text) {
  if (!GEMINI_API_KEY) return null;
  const prompt = `Classify the following claim as either 'News Story' or 'Factual Statement': ${text}`;
  try {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!resp.ok) {
      return null;
    }
    const data = await resp.json();
    const candidate = data.candidates && data.candidates[0];
    const parts = candidate && candidate.content && candidate.content.parts;
    const textOut = (parts && parts[0] && parts[0].text) || '';
    if (/factual/i.test(textOut)) return 'Factual Statement';
    if (/news/i.test(textOut)) return 'News Story';
    return null;
  } catch (e) {
    return null;
  }
}

module.exports.classifyClaim = classifyClaim;

async function generateClarification({ claimText, sourceUrl }) {
  if (!GEMINI_API_KEY) return null;
  const prompt = `You are a neutral fact-checker. A user submitted the claim: '${claimText}'. This is incorrect. The correct information is found at this source: '${sourceUrl}'. Please provide a simple, clear explanation of the correct information.`;
  try {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const candidate = data.candidates && data.candidates[0];
    const parts = candidate && candidate.content && candidate.content.parts;
    const text = parts && parts[0] && parts[0].text;
    return text || null;
  } catch (e) {
    return null;
  }
}

module.exports.generateClarification = generateClarification;
