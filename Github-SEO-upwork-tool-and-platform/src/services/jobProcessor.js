/**
 * jobProcessor.js — Job processing pipeline (CommonJS)
 * Flow: fetchJob → checkViability → saveSelectedJob → generateContent → saveContent
 */

const { db } = require('../db/database');
const {
  checkJobViability,
  generateBlogPost,
  generateServiceOffering,
  generateProduct,
  isAIDisabled,
  getAIDisabledReason,
} = require('./aiService');

// ── Demo fallback jobs ────────────────────────────────────────────────────────
function getFallbackJobs() {
  return [
    {
      id: 'job-1',
      title: 'React Developer',
      description: 'Build a frontend using React',
      skills: ['react', 'javascript'],
    },
    {
      id: 'job-2',
      title: 'AI Chatbot Developer',
      description: 'Create chatbot using OpenAI API',
      skills: ['python', 'ai'],
    },
    {
      id: 'job-3',
      title: 'E-commerce Website Builder',
      description: 'Develop Shopify-like store',
      skills: ['node', 'database'],
    },
  ];
}

/**
 * Process a single Upwork job through the full pipeline.
 * Returns null if job is not viable or already processed.
 */
async function processJob(job, logFn = console.log) {
  const jobId = job.id || job.ciphertext || job.openingId || job.job_id || `job_${Date.now()}`;
  const title = job.title || 'Untitled';

  logFn(`\n🔄 Processing job: "${title}" [${jobId}]`);

  // Step 1: Skip already-processed jobs
  const alreadyDone = await db.isJobProcessed(jobId);
  if (alreadyDone) {
    logFn(`⏭️  Already processed – skipping: ${jobId}`);
    return null;
  }

  // Step 2: Viability check
  logFn(`🤖 Checking viability…`);
  let viabilityResult;
  try {
    viabilityResult = await checkJobViability(job);
  } catch (err) {
    logFn(`❌ Viability check failed: ${err.message}`);
    return null;
  }

  if (!viabilityResult.viable) {
    logFn(`⛔ Not viable: ${viabilityResult.reason}`);
    return null;
  }

  logFn(`✅ Viable: ${viabilityResult.reason}`);

  // Step 3: Save job record (only viable jobs, viability='Yes')
  try {
    await db.saveSelectedJob({
      job_id: jobId,
      title,
      description: job.description || '',
      budget: job.budget ? parseInt(job.budget, 10) || null : null,
    });
  } catch (err) {
    logFn(`❌ Failed to save job: ${err.message}`);
    return null;
  }

  // Step 4: AI content generation
  if (isAIDisabled()) {
    logFn(`⚠️  AI generation skipped: ${getAIDisabledReason()}`);
    return { jobId, title, status: 'saved_no_ai' };
  }

  const results = { jobId, title };

  try {
    logFn(`✍️  Generating blog post…`);
    const blog = await generateBlogPost(job);
    await db.saveBlog(jobId, title, blog);
    results.blog = true;
    logFn(`✅ Blog saved`);
  } catch (err) {
    logFn(`⚠️  Blog generation failed: ${err.message}`);
  }

  try {
    logFn(`🛠️  Generating service offering…`);
    const service = await generateServiceOffering(job);
    await db.saveService(jobId, title, service);
    results.service = true;
    logFn(`✅ Service saved`);
  } catch (err) {
    logFn(`⚠️  Service generation failed: ${err.message}`);
  }

  try {
    logFn(`📦 Generating product…`);
    const product = await generateProduct(job);
    await db.saveProduct(jobId, title, product);
    results.product = true;
    logFn(`✅ Product saved`);
  } catch (err) {
    logFn(`⚠️  Product generation failed: ${err.message}`);
  }

  logFn(`🏁 Job complete: ${jobId}`);
  return results;
}

/**
 * Process multiple jobs. Continues on individual failures.
 */
async function processJobs(jobs, logFn = console.log) {
  if (!Array.isArray(jobs) || jobs.length === 0) {
    logFn('⚠️  processJobs: empty or invalid jobs array');
    return [];
  }

  logFn(`\n📋 Processing ${jobs.length} job(s)…`);
  const results = [];

  for (const job of jobs) {
    try {
      const result = await processJob(job, logFn);
      if (result) results.push(result);
    } catch (err) {
      logFn(`❌ Unexpected error for job "${job?.title || 'unknown'}": ${err.message}`);
    }
  }

  logFn(`\n✅ Batch complete: ${results.length}/${jobs.length} processed`);
  return results;
}

module.exports = { processJob, processJobs, getFallbackJobs };
