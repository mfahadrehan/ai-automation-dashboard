import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, TrendingUp, Activity, Zap, Package, FileText, Wrench, RefreshCw } from 'lucide-react';

export default function Dashboard() {
  const [data, setData]       = useState({ jobs: [], products: [], blogs: [], services: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const result = await window.electron.ipcRenderer.invoke('get-dashboard-data');
      if (result.success) {
        setData(result);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return (
    <div className="p-8 flex items-center gap-3 text-neutral-400">
      <Activity className="w-5 h-5 animate-pulse" />
      Loading dashboard…
    </div>
  );

  if (error) return (
    <div className="p-8 text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl m-6">
      Error: {error}
    </div>
  );

  const statCards = [
    { label: 'Viable Jobs',  value: data.jobs?.length     || 0, icon: Briefcase, gradient: 'from-purple-500 to-pink-500',   color: 'purple' },
    { label: 'Products',     value: data.products?.length || 0, icon: Package,   gradient: 'from-blue-500 to-cyan-500',     color: 'blue'   },
    { label: 'Blog Posts',   value: data.blogs?.length    || 0, icon: FileText,  gradient: 'from-green-500 to-emerald-500', color: 'green'  },
    { label: 'Services',     value: data.services?.length || 0, icon: Wrench,    gradient: 'from-yellow-500 to-orange-500', color: 'yellow' },
  ];

  return (
    <div className="min-h-screen bg-black p-6 space-y-6">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-blue-500/10 border border-purple-500/20 rounded-3xl p-8"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-blue-500/5 animate-pulse" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Dashboard</h1>
              <p className="text-neutral-400">Upwork job processing overview</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="group relative bg-neutral-900 border border-neutral-800 rounded-2xl p-6 hover:border-neutral-700 transition-all overflow-hidden"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-0 group-hover:opacity-5 transition-opacity`} />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-neutral-400">{card.label}</span>
                <div className={`w-10 h-10 rounded-xl bg-${card.color}-500/10 flex items-center justify-center`}>
                  <card.icon className={`w-5 h-5 text-${card.color}-400`} />
                </div>
              </div>
              <div className="text-3xl font-bold text-white">{card.value}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent Viable Jobs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Recent Viable Jobs</h2>
          <button
            onClick={loadData}
            className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {data.jobs?.length === 0 ? (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-12 text-center">
            <Briefcase className="w-12 h-12 text-neutral-700 mx-auto mb-3" />
            <p className="text-neutral-500">No jobs processed yet. Use the Upwork tab to fetch and process jobs.</p>
          </div>
        ) : (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">
            {data.jobs.slice(0, 5).map((job, index) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.05 }}
                className={`p-4 flex items-start justify-between gap-4 hover:bg-neutral-800/50 transition-colors ${
                  index !== Math.min(data.jobs.length, 5) - 1 ? 'border-b border-neutral-800' : ''
                }`}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium text-sm truncate">{job.title}</p>
                  <p className="text-neutral-500 text-xs mt-1 line-clamp-2">{job.description?.substring(0, 120)}…</p>
                </div>
                <div className="text-right shrink-0">
                  {job.budget && <span className="text-green-400 font-semibold text-sm">${job.budget}</span>}
                  <p className="text-neutral-600 text-xs mt-1">{new Date(job.created_at).toLocaleDateString()}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Recent Products */}
      {data.products?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <h2 className="text-xl font-semibold text-white mb-4">Recent Products Generated</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.products.slice(0, 4).map((p, index) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 + index * 0.05 }}
                className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 hover:border-neutral-700 transition-all"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Package className="w-4 h-4 text-blue-400" />
                  </div>
                  <p className="text-blue-400 font-medium text-sm">{p.name}</p>
                </div>
                <p className="text-neutral-500 text-xs">{p.description?.substring(0, 120)}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
