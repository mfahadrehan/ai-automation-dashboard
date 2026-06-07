import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, Search, Zap, CheckCircle, XCircle, AlertTriangle, ChevronRight, DollarSign } from 'lucide-react';

const FALLBACK_JOBS = [
  { id: 'job-1', title: 'React Developer',          description: 'Build a frontend using React',          skills: ['react', 'javascript'] },
  { id: 'job-2', title: 'AI Chatbot Developer',     description: 'Create chatbot using OpenAI API',       skills: ['python', 'ai'] },
  { id: 'job-3', title: 'E-commerce Website Builder', description: 'Develop Shopify-like store',          skills: ['node', 'database'] },
];

export default function UpworkJobs() {
  const [query,   setQuery]   = useState('');
  const [limit,   setLimit]   = useState(10);
  const [jobs,    setJobs]    = useState([]);
  const [results, setResults] = useState([]);
  const [logs,    setLogs]    = useState([]);
  const [status,  setStatus]  = useState('idle');
  const [error,   setError]   = useState(null);

  const busy = status === 'fetching' || status === 'processing';
  const ipc  = window.electron?.ipcRenderer;

  function addLog(msg) {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }

  async function fetchJobs() {
    if (!query.trim()) return;
    setStatus('fetching');
    setJobs([]); setResults([]); setLogs([]); setError(null);
    addLog(`Fetching jobs for: "${query}"`);
    try {
      const res = await ipc.invoke('fetch-upwork-jobs', { query: query.trim(), limit });
      if (!res.success) throw new Error(res.error);
      if (res.jobs?.length > 0) {
        setJobs(res.jobs);
        addLog(`✅ Fetched ${res.jobs.length} jobs`);
      } else {
        setJobs(FALLBACK_JOBS);
        addLog(`⚠️ No jobs returned — using demo data`);
      }
    } catch (err) {
      setError(err.message);
      addLog(`❌ Fetch failed: ${err.message} — loading demo jobs`);
      setJobs(FALLBACK_JOBS);
    } finally {
      setStatus('idle');
    }
  }

  async function processAll() {
    if (!jobs.length) return;
    setStatus('processing');
    addLog('Processing jobs...');
    try {
      const res = await ipc.invoke('process-all-jobs', jobs);
      if (!res.success) throw new Error(res.error);
      setResults(res.results);
      addLog(`✅ Processed ${res.results.length} jobs`);
    } catch (err) {
      setError(err.message);
      addLog(`❌ Error: ${err.message}`);
    } finally {
      setStatus('done');
    }
  }

  function getLogColor(line) {
    if (line.includes('❌')) return 'text-red-400';
    if (line.includes('✅')) return 'text-green-400';
    if (line.includes('⚠️')) return 'text-yellow-400';
    return 'text-neutral-400';
  }

  return (
    <div className="min-h-screen bg-black p-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-blue-500/10 border border-purple-500/20 rounded-3xl p-8"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-blue-500/5 animate-pulse" />
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Briefcase className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Upwork Jobs</h1>
            <p className="text-neutral-400">Fetch and process Upwork job listings</p>
          </div>
        </div>
      </motion.div>

      {/* Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex gap-3"
      >
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchJobs()}
            placeholder="Search query (e.g. React developer)"
            className="w-full bg-neutral-900 text-white border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-purple-500/50 transition-colors placeholder-neutral-600"
          />
        </div>
        <select
          value={limit}
          onChange={e => setLimit(Number(e.target.value))}
          className="bg-neutral-900 text-white border border-neutral-800 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-purple-500/50 transition-colors"
        >
          {[5, 10, 20, 50].map(n => <option key={n} value={n}>{n} jobs</option>)}
        </select>
        <button
          onClick={fetchJobs}
          disabled={busy}
          className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 text-white text-sm px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-purple-500/20"
        >
          <Search className="w-4 h-4" />
          {status === 'fetching' ? 'Fetching...' : 'Fetch'}
        </button>
      </motion.div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm"
          >
            <XCircle className="w-4 h-4 shrink-0" />
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Jobs List */}
      <AnimatePresence>
        {jobs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Jobs <span className="text-neutral-500 font-normal text-base">({jobs.length})</span>
              </h2>
              <button
                onClick={processAll}
                disabled={busy}
                className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 text-white text-sm px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-green-500/20"
              >
                <Zap className="w-4 h-4" />
                {status === 'processing' ? 'Processing...' : 'Process All'}
              </button>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden max-h-96 overflow-y-auto">
              {jobs.map((job, i) => (
                <motion.div
                  key={job.id || i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`p-4 flex items-start justify-between gap-4 hover:bg-neutral-800/50 transition-colors ${
                    i !== jobs.length - 1 ? 'border-b border-neutral-800' : ''
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{job.title || 'Untitled'}</p>
                    <p className="text-neutral-500 text-xs mt-0.5 line-clamp-1">{(job.description || '').substring(0, 100)}</p>
                    {job.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {job.skills.slice(0, 4).map(s => (
                          <span key={s} className="text-[10px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1.5 py-0.5 rounded-md">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  {job.budget && (
                    <div className="flex items-center gap-1 text-green-400 text-sm font-semibold shrink-0">
                      <DollarSign className="w-3.5 h-3.5" />
                      {job.budget}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence>
        {results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 rounded-xl p-4 text-green-400 text-sm"
          >
            <CheckCircle className="w-4 h-4 shrink-0" />
            {results.length} jobs processed and saved to database
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logs */}
      <AnimatePresence>
        {logs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 max-h-48 overflow-y-auto font-mono text-xs space-y-1"
          >
            {logs.map((l, i) => (
              <div key={i} className={getLogColor(l)}>{l}</div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
