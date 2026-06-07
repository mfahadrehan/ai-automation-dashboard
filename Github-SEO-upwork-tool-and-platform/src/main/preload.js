/**
 * preload.js — contextBridge (CommonJS, runs in sandboxed renderer context)
 *
 * Exposes window.electron.ipcRenderer for all renderer pages.
 */

const { contextBridge, ipcRenderer } = require('electron');

const ALLOWED_CHANNELS = [
  'init-db',
  'fetch-upwork-jobs',
  'process-job',
  'process-all-jobs',
  'get-dashboard-data',
  'get-logs',
  'clear-logs',
];

const ALLOWED_EVENTS = ['log-update'];

contextBridge.exposeInMainWorld('electron', {
  ipcRenderer: {
    invoke(channel, ...args) {
      if (!ALLOWED_CHANNELS.includes(channel)) {
        console.warn(`[preload] Blocked IPC channel: ${channel}`);
        return Promise.resolve({ success: false, error: 'Channel not allowed' });
      }
      return ipcRenderer.invoke(channel, ...args);
    },

    on(channel, listener) {
      if (!ALLOWED_EVENTS.includes(channel)) return;
      const wrapped = (_, ...args) => listener(...args);
      ipcRenderer.on(channel, wrapped);
      // Return cleanup fn
      return () => ipcRenderer.removeListener(channel, wrapped);
    },

    removeListener(channel, listener) {
      ipcRenderer.removeListener(channel, listener);
    },
  },

  platform: {
    isElectron: true,
    os: process.platform,
  },
});
