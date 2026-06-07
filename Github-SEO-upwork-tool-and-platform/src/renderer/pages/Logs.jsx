import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FileText, Search, Trash2, Activity } from 'lucide-react';

export default function Logs() {
  const [logs, setLogs]     = useState([]);
  const [filter, setFilter] = useState('');
  const bottomRef           = useRef(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await window.electron?.ipcRenderer.invoke('get-logs');
        if (res?.success) setLogs(res.logs || []);
      } catch {}
    }
    load();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const visible = filter
    ? logs.filter(l => l.toLowerCase().includes(filter.toLowerCase()))
    : logs;

  function getLineColor(line) {
    if (line.includes('❌') || line.toLowerCase().includes('error')) return 'text-red-400';
    if (line.includes('✅') || line.toLowerCase().includes('success')) return 'text-green-400';
    if (line.includes('⚠️') || line.toLowerCase().includes('warn')) return 'text-yellow-400';
    return 'text-neutral-400';
  }

  return (
    <div className="min-h-screen bg-black p-6 flex flex-col space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-500/20 rounded-3xl p-8"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-cyan-500/5 animate-pulse" />
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Logs</h1>
            <p className="text-neutral-400">System activity log</p>
          </div>
        </div>
      </motion.div>

      {/* Controls */}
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
            value={filter}
            onChange={e => setFilter(e.target.value)}
            placeholder="Filter logs..."
            className="w-full bg-neutral-900 text-white border border-neutral-800 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-blue-500/50 transition-colors"
          />
        </div>
        <button
          onClick={() => setLogs([])}
          className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-700 text-neutral-400 hover:text-white text-sm px-4 py-2.5 rounded-xl transition-all"
        >
          <Trash2 className="w-4 h-4" />
          Clear
        </button>
      </motion.div>

      {/* Log Output */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex-1 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 overflow-y-auto font-mono text-xs space-y-1 min-h-96"
      >
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <FileText className="w-10 h-10 text-neutral-700" />
            <p className="text-neutral-600 italic">No logs yet.</p>
          </div>
        ) : (
          visible.map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.005 }}
              className={`py-0.5 leading-relaxed ${getLineColor(line)}`}
            >
              {line}
            </motion.div>
          ))
        )}
        <div ref={bottomRef} />
      </motion.div>
    </div>
  );
}
