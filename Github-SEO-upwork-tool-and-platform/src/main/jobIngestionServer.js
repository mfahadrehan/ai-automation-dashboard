/**
 * jobIngestionServer.js — HTTP API for Discord Bot → Backend integration (C1 FIX)
 *
 * Starts a lightweight Express server on INGESTION_PORT (default 4321).
 * Discord bot POSTs scraped jobs here → jobs are processed through the Node pipeline
 * → results saved to PostgreSQL.
 *
 * Flow: Discord Bot → POST /api/jobs/ingest → jobProcessor → PostgreSQL
 */

const http    = require('http');
const { processJobs } = require('../services/jobProcessor');
const { db }  = require('../db/database');

const PORT = parseInt(process.env.INGESTION_PORT || '4321', 10);

function log(msg) {
  const entry = `[${new Date().toISOString()}] [Ingestion] ${msg}`;
  console.log(entry);
  // Re-use Electron BrowserWindow log push if available
  try {
    const { BrowserWindow } = require('electron');
    BrowserWindow.getAllWindows().forEach(w => w.webContents.send('log-update', entry));
  } catch {}
}

function sendJSON(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) });
  res.end(json);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => {
      try { resolve(JSON.parse(data)); }
      catch (e) { reject(new Error('Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}

function startIngestionServer() {
  const server = http.createServer(async (req, res) => {
    // Health check
    if (req.method === 'GET' && req.url === '/health') {
      return sendJSON(res, 200, { status: 'ok', service: 'job-ingestion' });
    }

    // Job ingestion endpoint
    if (req.method === 'POST' && req.url === '/api/jobs/ingest') {
      let body;
      try {
        body = await readBody(req);
      } catch (err) {
        return sendJSON(res, 400, { error: err.message });
      }

      const jobs = Array.isArray(body) ? body : body.jobs;
      if (!Array.isArray(jobs) || jobs.length === 0) {
        return sendJSON(res, 400, { error: '`jobs` array is required and must not be empty' });
      }

      log(`📥 Received ${jobs.length} job(s) from Discord bot`);

      try {
        await db.connect();
        const results = await processJobs(jobs, log);
        log(`✅ Processed ${results.length} job(s) → PostgreSQL`);
        return sendJSON(res, 200, { success: true, processed: results.length });
      } catch (err) {
        log(`❌ Processing failed: ${err.message}`);
        return sendJSON(res, 500, { error: err.message });
      }
    }

    sendJSON(res, 404, { error: 'Not found' });
  });

  server.listen(PORT, '127.0.0.1', () => {
    log(`🚀 Job ingestion server listening on http://127.0.0.1:${PORT}`);
  });

  server.on('error', err => {
    log(`❌ Ingestion server error: ${err.message}`);
  });

  return server;
}

module.exports = { startIngestionServer };
