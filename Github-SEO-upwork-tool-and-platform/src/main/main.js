/**
 * main.js — Electron main process (CommonJS)
 */

const { app, BrowserWindow } = require('electron');
const path = require('path');
const { registerIpcHandlers } = require('./ipcHandlers');
const { startIngestionServer } = require('./jobIngestionServer');
const { db } = require('../db/database');

require('dotenv').config({ path: path.join(__dirname, '../../.env') });

let mainWindow;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // Dev: use Vite dev server; Production: load built dist
  if (typeof MAIN_WINDOW_VITE_DEV_SERVER_URL !== 'undefined' && MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/src/renderer/index.html'));
  }

  mainWindow.once('ready-to-show', () => mainWindow.show());
}

app.whenReady().then(async () => {
  try {
    await db.connect();
    console.log('✅ Database ready');
  } catch (err) {
    console.warn('⚠️  DB connection failed on startup (configure in Settings):', err.message);
  }

  try {
    startIngestionServer();
  } catch (err) {
    console.warn('⚠️  Ingestion server failed to start:', err.message);
  }

  registerIpcHandlers();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', async () => {
  try { await db.disconnect(); } catch {}
});
