/**
 * upworkJobService.js — Fetches Upwork jobs via Python scraper (CommonJS)
 *
 * C6 FIX: Bot folder is resolved dynamically — never hardcoded.
 * Priority:
 *   1. DISCORD_BOT_PATH env var (absolute path)
 *   2. Sibling directory named "upwork-discord-bot" relative to app root
 *   3. Throws a clear error with resolution hints
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

function resolveBotPath() {
  // Priority 1: explicit env override
  if (process.env.DISCORD_BOT_PATH) {
    const p = path.resolve(process.env.DISCORD_BOT_PATH);
    if (fs.existsSync(p)) return p;
    throw new Error(
      `DISCORD_BOT_PATH is set to "${p}" but the directory does not exist.`
    );
  }

  // Priority 2: relative to Electron app root (works in dev + packed)
  const appRoot = path.join(__dirname, '..', '..', '..');
  const candidates = [
    path.join(appRoot, 'upwork-discord-bot'),
    path.join(appRoot, '..', 'upwork-discord-bot'),
    path.join(appRoot, '..', 'upwork-discord-bot 2', 'upwork-discord-bot'),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      console.log(`✅ Bot path resolved: ${candidate}`);
      return candidate;
    }
  }

  throw new Error(
    `Cannot locate upwork-discord-bot directory.\n` +
    `Searched:\n${candidates.map(c => `  • ${c}`).join('\n')}\n` +
    `Fix: Set DISCORD_BOT_PATH=/absolute/path/to/upwork-discord-bot in your .env`
  );
}

class UpworkJobService {
  constructor() {
    try {
      this.botPath = resolveBotPath();
    } catch (err) {
      console.error('❌ upworkJobService init failed:', err.message);
      this.botPath = null;
      this.initError = err.message;
    }
  }

  async fetchJobs(query, limit = 10) {
    if (!this.botPath) throw new Error(`Bot path not resolved: ${this.initError}`);
    console.log(`🔍 Fetching Upwork jobs: "${query}"`);

    let effectiveQuery = query;
    let paymentVerifiedRequired = false;

    try {
      if (typeof query === 'string' && query.startsWith('http')) {
        const u = new URL(query);
        if (u.hostname.includes('upwork.com') && u.pathname.includes('/nx/search/jobs')) {
          effectiveQuery = decodeURIComponent(u.searchParams.get('q') || '').trim() || query;
          paymentVerifiedRequired = ['1', 'true', 'yes'].includes(
            (u.searchParams.get('payment_verified') || '').toLowerCase()
          );
          const perPage = parseInt(u.searchParams.get('per_page') || '', 10);
          if (perPage) limit = perPage;
        }
      }
    } catch (e) {
      console.warn('⚠️  URL parse failed, treating query as keyword:', e.message);
    }

    const jobs = await this._runScraper(
      path.join(this.botPath, 'scraper', 'job_fetch.py'),
      ['--query', effectiveQuery, '--limit', String(limit), '--filter-only']
    );

    if (!paymentVerifiedRequired || jobs.length === 0) return jobs;
    return this._filterByPaymentVerified(jobs);
  }

  async fetchJobDetails(jobId) {
    if (!this.botPath) throw new Error(`Bot path not resolved: ${this.initError}`);
    console.log(`📋 Fetching details for job: ${jobId}`);
    const results = await this._runScraper(
      path.join(this.botPath, 'scraper', 'job_details.py'),
      ['--job-id', jobId]
    );
    return Array.isArray(results) ? results[0] : results;
  }

  _runScraper(scriptPath, args) {
    return new Promise((resolve, reject) => {
      if (!fs.existsSync(scriptPath)) {
        return reject(new Error(
          `Scraper script not found: ${scriptPath}\n` +
          `Set DISCORD_BOT_PATH in .env to point to the correct bot directory.`
        ));
      }

       const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
       const proc = spawn(pythonCmd, [scriptPath, ...args], {
        cwd: this.botPath,
        env: { ...process.env },
      });

      let stdout = '';
      let stderr = '';

      proc.stdout.on('data', d => { stdout += d.toString(); });
      proc.stderr.on('data', d => { stderr += d.toString(); console.error('[Python]:', d.toString()); });

      proc.on('close', code => {
        if (code !== 0) {
          return reject(new Error(`Scraper exited ${code}: ${stderr}`));
        }
        try {
          const match = stdout.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
          const parsed = JSON.parse(match ? match[0] : stdout);
          resolve(Array.isArray(parsed) ? parsed : [parsed]);
        } catch (err) {
          reject(new Error(`Failed to parse scraper output: ${err.message}`));
        }
      });

      proc.on('error', err => reject(new Error(`Failed to start scraper: ${err.message}`)));
    });
  }

  async _filterByPaymentVerified(jobs) {
    const results = [];
    for (const job of jobs) {
      if (job?.client?.paymentVerified === true || job?.payment_verified === true) {
        results.push(job);
        continue;
      }
      try {
        const jobId  = job.id || job.ciphertext || job.openingId;
        const detail = jobId ? await this.fetchJobDetails(jobId) : null;
        const flag   = detail?.payment_verified ?? detail?.client?.paymentVerified;
        if (flag === true) results.push(job);
      } catch {
        // Exclude on error rather than crash
      }
    }
    return results;
  }
}

const upworkJobService = new UpworkJobService();
module.exports = { upworkJobService };
