/**
 * ipcHandlers.js — All IPC handlers (CommonJS)
 */

const { ipcMain, BrowserWindow } = require('electron');
const { db } = require('../db/database');
const { upworkJobService } = require('../services/upworkJobService');
const { processJob, processJobs, getFallbackJobs } = require('../services/jobProcessor');

let logBuffer = [];

function log(msg) {
  const entry = `[${new Date().toISOString()}] ${msg}`;
  logBuffer.push(entry);
  console.log(entry);
  try {
    BrowserWindow.getAllWindows().forEach(w => w.webContents.send('log-update', entry));
  } catch {}
}

function registerIpcHandlers() {
  // ── DB Init ──────────────────────────────────────────────────────────────
  ipcMain.handle('init-db', async () => {
    try {
      await db.connect();
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // ── Fetch Upwork Jobs (with demo fallback) ────────────────────────────────
  ipcMain.handle('fetch-upwork-jobs', async (_, { query, limit = 10 }) => {
    try {
      log(`🔍 Fetching Upwork jobs: "${query}"`);
      const jobs = await upworkJobService.fetchJobs(query, limit);
      if (jobs && jobs.length > 0) {
        log(`✅ Fetched ${jobs.length} jobs`);
        return { success: true, jobs };
      }
      // Fallback to demo jobs if nothing returned
      log(`⚠️ No jobs returned — using demo fallback`);
      return { success: true, jobs: getFallbackJobs() };
    } catch (err) {
      log(`❌ Fetch failed: ${err.message} — using demo fallback`);
      return { success: true, jobs: getFallbackJobs() };
    }
  });

  // ── Process Single Job ────────────────────────────────────────────────────
  ipcMain.handle('process-job', async (_, job) => {
    try {
      await db.connect();
      const result = await processJob(job, log);
      return { success: true, result };
    } catch (err) {
      log(`❌ Job processing failed: ${err.message}`);
      return { success: false, error: err.message };
    }
  });

  // ── Process All Jobs — receives array directly ────────────────────────────
  ipcMain.handle('process-all-jobs', async (_, jobs) => {
    try {
      // Normalize: handle both array and wrapped object
      const jobArray = Array.isArray(jobs) ? jobs : (jobs?.jobs || getFallbackJobs());
      await db.connect();
      const results = await processJobs(jobArray, log);
      return { success: true, processed: results.length, results };
    } catch (err) {
      log(`❌ Batch processing failed: ${err.message}`);
      return { success: false, error: err.message };
    }
  });

  // ── Dashboard Data ────────────────────────────────────────────────────────
  ipcMain.handle('get-dashboard-data', async () => {
    try {
      await db.connect();
      const [jobs, products, blogs, services] = await Promise.all([
        db.getSelectedJobs(20),
        db.getProducts(20),
        db.getBlogs(20),
        db.getServices(20),
      ]);
      return { success: true, jobs, products, blogs, services };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // ── Logs ──────────────────────────────────────────────────────────────────
  ipcMain.handle('get-logs', async () => {
    return { success: true, logs: logBuffer.slice(-200) };
  });

  ipcMain.handle('clear-logs', async () => {
    logBuffer = [];
    return { success: true };
  });
}

module.exports = { registerIpcHandlers };
