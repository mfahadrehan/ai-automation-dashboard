/**
 * aiService.js — AI content generation (CommonJS)
 * PATCHED: Uses Google Gemini + smart retry (reads retryDelay from 429 response)
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL   = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

let genAI  = null;
let AI_DISABLED        = false;
let AI_DISABLED_REASON = '';

if (!GEMINI_API_KEY || GEMINI_API_KEY.trim() === '') {
  AI_DISABLED        = true;
  AI_DISABLED_REASON = 'GEMINI_API_KEY is missing. Set it in .env: GEMINI_API_KEY=AIzaSy...';
  console.error(`❌ [aiService] ${AI_DISABLED_REASON}`);
} else {
  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    console.log(`✅ [aiService] Gemini client initialized (model: ${GEMINI_MODEL})`);
  } catch (err) {
    AI_DISABLED        = true;
    AI_DISABLED_REASON = `Failed to initialize Gemini client: ${err.message}`;
    console.error(`❌ [aiService] ${AI_DISABLED_REASON}`);
  }
}

function requireAI() {
  if (AI_DISABLED) throw new Error(AI_DISABLED_REASON);
}

const MAX_RETRIES    = 5;
const RETRY_DELAY_MS = 5000;

// ── Viability keywords ────────────────────────────────────────────────────────

const VIABLE_KEYWORDS = [
  'scraping','scraper','crawler','automation','bot','api','integration',
  'web development','backend','frontend','fullstack','full-stack','node',
  'python','javascript','typescript','react','database','postgresql',
  'mongodb','data pipeline','etl','ai','ml','machine learning',
  'selenium','puppeteer','playwright','discord','telegram','extension',
  'chrome extension','rest api','graphql','websocket','microservice',
];

const NOT_VIABLE_KEYWORDS = [
  'logo design','graphic design','video editing','translation',
  'content writing','copywriting','seo writing','blog writing',
  'photo editing','illustration','animation only','social media posts',
  'voiceover','transcription',
];

function combinedText(job) {
  return `${job.title || ''} ${job.description || ''} ${(job.skills || []).join(' ')}`.toLowerCase();
}

async function checkJobViability(job) {
  const text = combinedText(job);

  const notViableMatch = NOT_VIABLE_KEYWORDS.find(kw => text.includes(kw));
  if (notViableMatch) {
    return { viable: false, reason: `Non-technical keyword matched: "${notViableMatch}"` };
  }

  const viableMatch = VIABLE_KEYWORDS.find(kw => text.includes(kw));
  if (viableMatch) {
    return { viable: true, reason: `Technical keyword matched: "${viableMatch}"` };
  }

  const budget = parseInt(String(job.budget || '0').replace(/[^0-9]/g, ''), 10);
  if (budget >= 500) {
    return { viable: true, reason: 'High-budget project — likely technical' };
  }

  return { viable: false, reason: 'No technical keywords found' };
}

// ── Smart retry helpers ───────────────────────────────────────────────────────

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Reads the retryDelay Google sends back in the 429 error body
// e.g. "retryDelay":"19s"  →  21000ms (19s + 2s buffer)
function parseRetryDelay(errMessage) {
  try {
    const jsonMatch = errMessage.match(/"retryDelay"\s*:\s*"([\d.]+)s"/);
    if (jsonMatch) return Math.ceil(parseFloat(jsonMatch[1])) * 1000 + 2000;

    const textMatch = errMessage.match(/retry in ([\d.]+)s/i);
    if (textMatch) return Math.ceil(parseFloat(textMatch[1])) * 1000 + 2000;
  } catch (_) {}
  return RETRY_DELAY_MS;
}

// ── Gemini call with smart retry ─────────────────────────────────────────────

async function callAI(systemPrompt, userPrompt) {
  requireAI();

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const model  = genAI.getGenerativeModel({ model: GEMINI_MODEL });
      const result = await model.generateContent(`${systemPrompt}\n\n${userPrompt}`);
      return result.response.text();
    } catch (err) {
      const msg   = err.message || '';
      const is429 = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
      const is503 = msg.includes('503') || msg.includes('Service Unavailable');

      if (attempt < MAX_RETRIES) {
        let waitMs;
        if (is429) {
          waitMs = parseRetryDelay(msg);
          console.warn(`[aiService] ⏳ Rate limited — waiting ${Math.round(waitMs/1000)}s before retry ${attempt+1}/${MAX_RETRIES}...`);
        } else if (is503) {
          waitMs = 10000 * attempt; // 10s, 20s, 30s, 40s
          console.warn(`[aiService] ⏳ Server busy — waiting ${Math.round(waitMs/1000)}s before retry ${attempt+1}/${MAX_RETRIES}...`);
        } else {
          waitMs = RETRY_DELAY_MS;
          console.error(`[aiService] Attempt ${attempt}/${MAX_RETRIES} failed: ${msg}`);
        }
        await sleep(waitMs);
      } else {
        console.error(`[aiService] All ${MAX_RETRIES} attempts failed: ${msg}`);
        throw err;
      }
    }
  }
}

// ── Generation functions ──────────────────────────────────────────────────────

async function generateBlogPost(job) {
  requireAI();
  return callAI(
    'You are a technical content writer. Generate a professional blog post in Markdown.',
    `Write a blog post about this Upwork job opportunity:\n\nTitle: ${job.title}\nDescription: ${job.description || ''}\nSkills: ${(job.skills || []).join(', ')}`
  );
}

async function generateServiceOffering(job) {
  requireAI();
  return callAI(
    'You are a freelance service copywriter. Generate a compelling service offering.',
    `Create a service offering based on:\n\nTitle: ${job.title}\nDescription: ${job.description || ''}\nSkills: ${(job.skills || []).join(', ')}`
  );
}

async function generateProduct(job) {
  requireAI();
  return callAI(
    'You are a product manager. Generate a product description for a SaaS tool.',
    `Create a product description inspired by:\n\nTitle: ${job.title}\nDescription: ${job.description || ''}\nSkills: ${(job.skills || []).join(', ')}`
  );
}

module.exports = {
  checkJobViability,
  generateBlogPost,
  generateServiceOffering,
  generateProduct,
  isAIDisabled:        () => AI_DISABLED,
  getAIDisabledReason: () => AI_DISABLED_REASON,
};