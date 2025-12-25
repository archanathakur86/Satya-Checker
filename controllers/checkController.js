const { spawn } = require('child_process');
const Check = require('../models/Check');
let keywordExtractor;
const { generateSummary, classifyClaim, generateClarification } = require('../services/geminiService');
try {
  // Lightweight NLP keyword extraction
  keywordExtractor = require('keyword-extractor');
} catch (e) {
  keywordExtractor = null;
}

// Extract keywords via lightweight heuristic if NLP isn't available
function fallbackExtractKeywords(text) {
  const stopwords = new Set(
    'a,an,and,are,as,at,be,by,for,from,has,he,in,is,it,its,of,on,that,the,to,was,were,will,with,have,had,not,do,does,did,can,could,should,would,may,might,if,then,else,this,these,those,there,here,about,into,over,after,before,between,through,up,down,out,off,again,further,than,once,also,claim,news,viral,video,photo,image,post,tweet,says'.split(',')
  );
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w && !stopwords.has(w) && w.length > 2)
      // simple frequency based
      .reduce((acc, w) => ((acc[w] = (acc[w] || 0) + 1), acc), {})
  );
}

function topNKeywords(freqMap, n = 6) {
  return Object.entries(freqMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([w]) => w);
}

// Call Python scraper with keywords and get results
function runPythonScraper(keywords) {
  return new Promise((resolve, reject) => {
  const pythonBin = process.env.PYTHON_BIN || 'python3';
  const py = spawn(pythonBin, [
      `${__dirname}/../python/scraper.py`,
      JSON.stringify(keywords),
    ]);

    let stdout = '';
    let stderr = '';

    py.stdout.on('data', (data) => (stdout += data.toString()));
    py.stderr.on('data', (data) => (stderr += data.toString()));
    py.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(stderr || `Scraper exited with code ${code}`));
      }
      try {
        const parsed = JSON.parse(stdout || '[]');
        resolve(parsed);
      } catch (e) {
        reject(new Error('Invalid JSON from scraper'));
      }
    });
  });
}

function runContextScraper(keywords) {
  return new Promise((resolve, reject) => {
    const pythonBin = process.env.PYTHON_BIN || 'python3';
    const py = spawn(pythonBin, [
      `${__dirname}/../python/context_scraper.py`,
      JSON.stringify(keywords),
    ]);

    let stdout = '';
    let stderr = '';

    py.stdout.on('data', (data) => (stdout += data.toString()));
    py.stderr.on('data', (data) => (stderr += data.toString()));
    py.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(stderr || `Context scraper exited with code ${code}`));
      }
      try {
        const parsed = JSON.parse(stdout || '[]');
        resolve(parsed);
      } catch (e) {
        reject(new Error('Invalid JSON from context scraper'));
      }
    });
  });
}

function runKnowledgeScraper(keywords) {
  return new Promise((resolve, reject) => {
    const pythonBin = process.env.PYTHON_BIN || 'python3';
    const py = spawn(pythonBin, [
      `${__dirname}/../python/knowledge_scraper.py`,
      JSON.stringify(keywords),
    ]);

    let stdout = '';
    let stderr = '';

    py.stdout.on('data', (data) => (stdout += data.toString()));
    py.stderr.on('data', (data) => (stderr += data.toString()));
    py.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(stderr || `Knowledge scraper exited with code ${code}`));
      }
      try {
        const parsed = JSON.parse(stdout || '[]');
        resolve(parsed);
      } catch (e) {
        reject(new Error('Invalid JSON from knowledge scraper'));
      }
    });
  });
}

// Simple stopwords set reused for overlap scoring
const STOPWORDS = new Set(
  'a,an,and,are,as,at,be,by,for,from,has,he,in,is,it,its,of,on,that,the,to,was,were,will,with,have,had,not,do,does,did,can,could,should,would,may,might,if,then,else,this,these,those,there,here,about,into,over,after,before,between,through,up,down,out,off,again,further,than,once,also,claim,news,viral,video,photo,image,post,tweet,says'.split(',')
);

function tokenize(text) {
  const s = (text || '').toLowerCase();
  // Keep words, numbers, decimals, and % in one token
  const raw = s.match(/[a-z0-9]+(?:\.[0-9]+)?%?/g) || [];
  const tokens = [];
  for (const w of raw) {
    const isNumeric = /\d/.test(w);
    if (isNumeric) {
      // Keep numeric tokens like 6.5, 6.50%, 2024
      tokens.push(w);
    } else if (w && !STOPWORDS.has(w) && w.length > 2) {
      tokens.push(w);
    }
  }
  return tokens;
}

// Expand common abbreviations/synonyms to improve overlap with headlines
function expandTokens(tokens) {
  const set = new Set(tokens);
  const has = (w) => set.has(w);
  // If any token has a trailing percent sign, add normalized variants
  for (const t of Array.from(set)) {
    if (typeof t === 'string' && /%$/.test(t)) {
      const num = t.replace(/%$/, '');
      if (num) set.add(num);
      set.add('%');
      set.add('percent');
      set.add('pc');
    }
  }
  if (has('rbi')) {
    ['reserve', 'bank', 'india', 'central', 'banking', 'monetary', 'policy'].forEach((t) => set.add(t));
  }
  if (has('modi')) {
    ['pm', 'prime', 'minister', 'narendra'].forEach((t) => set.add(t));
  }
  if (has('covid')) {
    ['coronavirus', 'pandemic', 'sars', 'covid19'].forEach((t) => set.add(t));
  }
  if (has('repo')) {
    ['rate', 'interest', 'policy'].forEach((t) => set.add(t));
  }
  if (has('unchanged')) {
    ['keeps', 'kept', 'holds', 'maintains', 'status', 'quo'].forEach((t) => set.add(t));
  }
  if (has('hike')) {
    ['increase', 'raise'].forEach((t) => set.add(t));
  }
  if (has('cut')) {
    ['decrease', 'reduce', 'slash'].forEach((t) => set.add(t));
  }
  if (has('percent') || has('%')) {
    ['pc', '%', 'per', 'cent'].forEach((t) => set.add(t));
  }
  if (has('bps') || has('basis')) {
    ['basis', 'points'].forEach((t) => set.add(t));
  }
  return Array.from(set);
}

function overlapScore(title, keywords) {
  try {
    const tks = new Set(tokenize(title));
    let score = 0;
    for (const k of keywords) if (tks.has(k.toLowerCase())) score++;
    return score;
  } catch {
    return 0;
  }
}

function isLikelyArticleUrl(url) {
  try {
    const u = new URL(url);
    const path = u.pathname || '/';
  if (path === '/' || path === '') return false; // homepage
  const full = url.toLowerCase();
  if (full.includes('/search') || full.includes('?s=')) return false; // search pages
  if (full.includes('/topic/') || full.includes('/tag/')) return false; // topic/tag index pages
  // Require at least 2 path segments beyond domain
  const segments = path.split('/').filter(Boolean);
  if (segments.length < 2) return false;
  // Heuristics indicating article pages
  const articleHints = [/\d{4}/, /\d{6,}/, /articleshow/i, /story/i, /\.cms$/i, /\.ece$/i];
  if (articleHints.some((re) => re.test(full))) return true;
  // Or a long slug with hyphens
  const last = segments[segments.length - 1];
  if (last && last.includes('-') && last.length > 20) return true;
  return false;
  } catch {
    return false;
  }
}

// Domain allow-lists for higher confidence
const TRUSTED_NEWS_RE = /\b(thehindu\.com|timesofindia\.indiatimes\.com|indiatimes\.com|indianexpress\.com|hindustantimes\.com|ndtv\.com|bbc\.com|reuters\.com|apnews\.com|theguardian\.com|aljazeera\.com|theprint\.in|scroll\.in|livemint\.com|economictimes\.indiatimes\.com|moneycontrol\.com|business-standard\.com|bloomberg\.com)\b/i;
const AUTHORITATIVE_RE = /\.(gov|edu)\b|wikipedia\.org|britannica\.com|nationalgeographic\.com|nasa\.gov|who\.int|un\.org/i;

// POST /api/check
exports.checkClaim = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Text is required' });
    }

    // Prefer NLP keyword extractor if available
    let keywords = [];
    if (keywordExtractor) {
      const extracted = keywordExtractor.extract(text, {
        language: 'english',
        remove_digits: true,
        return_changed_case: true,
        remove_duplicates: false,
      });
      // frequency rank and top N
      const freq = extracted.reduce((acc, w) => ((acc[w] = (acc[w] || 0) + 1), acc), {});
      keywords = topNKeywords(freq, 8);
    } else {
      // Fallback heuristic
      const freq = fallbackExtractKeywords(text);
      keywords = topNKeywords(freq, 8);
    }

    // 1) Classify the claim via LLM with safe fallback
    let classification = 'News Story';
    try {
      const cls = await classifyClaim(text);
      if (cls) classification = cls;
    } catch (e) {
      console.error('Classification error:', e.message);
    }

  // Claim tokens for strict overlap (helps avoid unrelated debunks)
  const claimTokens = tokenize(text);
  const claimTokensExpanded = expandTokens(claimTokens);

  // 2) Run fact-check scrapers (always)
    let articles = [];
    try {
      articles = await runPythonScraper(keywords);
    } catch (scrapeErr) {
      // Log but proceed with UNKNOWN verdict if scraper fails
      console.error('Scraper error:', scrapeErr.message);
    }

    // Filter to confident debunks: require article-like URL and keyword-title overlap >= 2
    const filteredDebunks = (Array.isArray(articles) ? articles : []).filter((a) => {
      const url = a.url || '';
      const title = a.title || '';
      const overlap = overlapScore(title, claimTokensExpanded);
      return isLikelyArticleUrl(url) && overlap >= 1;
    });
    const strongDebunkFacts = filteredDebunks.filter((a) => overlapScore(a.title || '', claimTokensExpanded) >= 2);
  const hasDebunkFacts = strongDebunkFacts.length > 0;
  let knowledgeArticles = [];

    // If Factual Statement and nothing found yet, also search knowledge sources
  if (!hasDebunkFacts && classification === 'Factual Statement') {
      try {
        knowledgeArticles = await runKnowledgeScraper(keywords);
      } catch (e) {
        console.error('Knowledge scraper error:', e.message);
      }
    }

  const filteredKnowledge = (Array.isArray(knowledgeArticles) ? knowledgeArticles : []).filter(
      (a) => isLikelyArticleUrl(a.url) && overlapScore(a.title || '', claimTokensExpanded) >= 1
    );
  // Treat knowledge as debunk only if the title suggests a correction/hoax/falsehood
    const debunkHint = /(myth|hoax|false|debunk|misinformation|fake|not true|incorrect)/i;
  const hasDebunkKnowledge = filteredKnowledge.some((a) => debunkHint.test(a.title || ''));
  let verdict = 'UNKNOWN';

    // If FALSE, run targeted corrective search
    let contextArticles = [];
    let correctiveSource = null;
    try {
      if (classification === 'News Story') {
        // Always gather mainstream context to support TRUE when no debunks found
        const ctx = await runContextScraper(keywords);
        // Keep only likely articles with decent overlap
        contextArticles = (Array.isArray(ctx) ? ctx : []).filter(
          (a) => isLikelyArticleUrl(a.url)
        );
        // Choose best by overlap
        const ranked = contextArticles
          .map((a) => ({ a, s: overlapScore(a.title || '', claimTokensExpanded), k: overlapScore(a.title || '', keywords || []) }))
          .sort((x, y) => y.s - x.s);
  if (ranked.length > 0) {
          const best = ranked[0];
          const trustedNews = TRUSTED_NEWS_RE.test(best.a.url || '');
          // Prefer TRUE when mainstream strongly matches; FALSE only for strong debunks
          if (best.s >= 2 || (trustedNews && (best.s >= 1 || best.k >= 2))) {
            if (strongDebunkFacts.length > 0) {
              verdict = 'FALSE';
              // correctiveSource set below if exists; else fallback to debunk
            } else {
              verdict = 'TRUE';
              correctiveSource = best.a;
            }
          } else if (strongDebunkFacts.length > 0 || hasDebunkKnowledge) {
            verdict = 'FALSE';
          } else if (!hasDebunkFacts && trustedNews && (best.s >= 1 || best.k >= 2)) {
            // Lenient TRUE when trusted mainstream match exists and no debunk
            verdict = 'TRUE';
            correctiveSource = best.a;
          }
        }
      } else {
        // Factual Statement: use authoritative knowledge sources to support TRUE/Correction
        const knowledgeContext = await runKnowledgeScraper(keywords);
        const filtered = (Array.isArray(knowledgeContext) ? knowledgeContext : []).filter(
          (a) => isLikelyArticleUrl(a.url)
        );
        const ranked = filtered
          .map((a) => ({ a, s: overlapScore(a.title || '', claimTokensExpanded) }))
          .sort((x, y) => y.s - x.s);
        if (ranked.length > 0) {
          const bestAuthoritative =
            ranked.find(({ a }) => AUTHORITATIVE_RE.test(a.url || '')) || ranked[0];
          if (bestAuthoritative && bestAuthoritative.s >= 1 && !hasDebunkKnowledge && strongDebunkFacts.length === 0) {
            verdict = 'TRUE';
            correctiveSource = bestAuthoritative.a;
          } else if (verdict === 'FALSE') {
            correctiveSource = bestAuthoritative.a;
          }
          if ((hasDebunkKnowledge || strongDebunkFacts.length > 0) && verdict !== 'TRUE') {
            verdict = 'FALSE';
          }
        }
      }
    } catch (ctxErr) {
      console.error('Corrective search error:', ctxErr.message);
    }

    // Final lenient fallback: if still UNKNOWN and we have mainstream context with overlap
    if (
      verdict === 'UNKNOWN' &&
      filteredDebunks.length === 0 &&
      Array.isArray(contextArticles) &&
      contextArticles.length > 0
    ) {
      const ranked = contextArticles
        .map((a) => ({ a, s: overlapScore(a.title || '', claimTokensExpanded) }))
        .sort((x, y) => y.s - x.s);
      const best = ranked[0];
      if (best && (best.s >= 2 || (TRUSTED_NEWS_RE.test(best.a.url || '') && best.s >= 1))) {
        verdict = 'TRUE';
        correctiveSource = best.a;
      }
    }

    // Fallback corrective source: if FALSE and no correctiveSource yet, point to first debunk article
  if (verdict === 'FALSE' && !correctiveSource && filteredDebunks.length > 0) {
      correctiveSource = filteredDebunks[0];
    }

    // If we have FALSE and a corrective source, generate a clarification (replaces prior summary usage)
    let summary = null; // kept for backward compatibility
    let clarification = null;
  if (verdict === 'FALSE' && correctiveSource?.url) {
      clarification = await generateClarification({ claimText: text, sourceUrl: correctiveSource.url });
    }

    const check = await Check.create({
      user: req.user._id,
      text,
      classification,
      keywords,
      verdict,
  articles: filteredDebunks,
  knowledgeArticles: filteredKnowledge,
  contextArticles,
  correctiveSource,
  summary,
  clarification,
    });

    return res.status(201).json({
      id: check._id,
      verdict,
  classification,
  keywords,
  articles: filteredDebunks,
  knowledgeArticles: filteredKnowledge,
  contextArticles,
  correctiveSource,
  summary,
  clarification,
      message:
        verdict === 'FALSE'
          ? 'Debunking and context article(s) found'
          : 'No debunking article found',
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};
