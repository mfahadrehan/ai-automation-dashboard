import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings2, Database, Lock, Eye, EyeOff, Save, CheckCircle, Info } from 'lucide-react';

export default function Settings() {
  const [form, setForm] = useState({
    DATABASE_URL:    '',
    UPWORK_EMAIL:    '',
    UPWORK_PASSWORD: '',
  });
  const [saved, setSaved]       = useState(false);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    const stored = {};
    Object.keys(form).forEach(k => {
      stored[k] = localStorage.getItem(`setting_${k}`) || '';
    });
    setForm(stored);
  }, []);

  function update(key, value) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  function save() {
    Object.entries(form).forEach(([k, v]) => localStorage.setItem(`setting_${k}`, v));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="min-h-screen bg-black p-6 space-y-6 max-w-2xl">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-to-br from-neutral-800/50 to-neutral-900/50 border border-neutral-700/50 rounded-3xl p-8"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-neutral-600 to-neutral-700 flex items-center justify-center">
            <Settings2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Settings</h1>
            <p className="text-neutral-400">Configure database and Upwork credentials</p>
          </div>
        </div>
      </motion.div>

      {/* Database Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
            <Database className="w-4 h-4 text-blue-400" />
          </div>
          <h2 className="text-base font-semibold text-white">Database</h2>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">PostgreSQL URL</label>
          <input
            type="text"
            value={form.DATABASE_URL}
            onChange={e => update('DATABASE_URL', e.target.value)}
            placeholder="postgresql://user:password@localhost:5432/upwork_main"
            className="w-full bg-neutral-950 text-white border border-neutral-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500/50 transition-colors font-mono placeholder-neutral-600"
          />
          <p className="text-neutral-600 text-xs mt-1.5">Main system database connection string</p>
        </div>
      </motion.div>

      {/* Upwork Credentials */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
            <Lock className="w-4 h-4 text-purple-400" />
          </div>
          <h2 className="text-base font-semibold text-white">Upwork Credentials</h2>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">Email</label>
          <input
            type="email"
            value={form.UPWORK_EMAIL}
            onChange={e => update('UPWORK_EMAIL', e.target.value)}
            placeholder="your@email.com"
            className="w-full bg-neutral-950 text-white border border-neutral-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500/50 transition-colors placeholder-neutral-600"
          />
          <p className="text-neutral-600 text-xs mt-1.5">Used by Python scraper for authentication</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">Password</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={form.UPWORK_PASSWORD}
              onChange={e => update('UPWORK_PASSWORD', e.target.value)}
              placeholder="••••••••"
              className="w-full bg-neutral-950 text-white border border-neutral-700 rounded-xl px-4 py-2.5 pr-11 text-sm focus:outline-none focus:border-purple-500/50 transition-colors placeholder-neutral-600"
            />
            <button
              onClick={() => setShowPass(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 transition-colors"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-neutral-600 text-xs mt-1.5">Used by Python scraper for authentication</p>
        </div>
      </motion.div>

      {/* Save Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex items-center gap-4"
      >
        <button
          onClick={save}
          className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-sm px-6 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-purple-500/20"
        >
          <Save className="w-4 h-4" />
          Save Settings
        </button>
        {saved && (
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-green-400 text-sm"
          >
            <CheckCircle className="w-4 h-4" />
            Saved successfully
          </motion.div>
        )}
      </motion.div>

      {/* Notes */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-5 space-y-2"
      >
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-neutral-500" />
          <p className="text-sm font-semibold text-neutral-400">Setup Notes</p>
        </div>
        <p className="text-neutral-600 text-xs">Settings are stored locally. For production, use a <code className="text-purple-400 bg-purple-500/10 px-1 rounded">.env</code> file.</p>
        <p className="text-neutral-600 text-xs">The Upwork scraper (Python) reads credentials from <code className="text-purple-400 bg-purple-500/10 px-1 rounded">upwork-discord-bot/.env</code></p>
        <p className="text-neutral-600 text-xs">Run <code className="text-purple-400 bg-purple-500/10 px-1 rounded">createdb upwork_main</code> before first launch.</p>
        <p className="text-neutral-600 text-xs">Tables are created automatically on first DB connection.</p>
        <p className="text-neutral-600 text-xs">AI processing uses frontend-based interaction logic — no external API keys required.</p>
      </motion.div>
    </div>
  );
}
