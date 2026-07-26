import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Activity, Clock, Zap, Target, ArrowUpRight } from 'lucide-react';
import axios from 'axios';

export default function AnalyticsView() {
  const [data, setData] = useState(null);
  const [model, setModel] = useState('nemotron-openrouter');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBenchmark = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get(`/api/benchmark?provider=${model}`);
        if (res.data && res.data.status === 'success') {
          setData(res.data.benchmark);
        } else {
          setError("Failed to load metrics.");
        }
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchBenchmark();
  }, [model]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
          <Activity size={48} className="text-primary opacity-50" />
        </motion.div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-red-400 gap-4">
        <Target size={48} className="opacity-50" />
        <p>Error loading benchmark data: {error}</p>
        <button onClick={() => setModel(model === 'nemotron-openrouter' ? 'llama3-8b-lora' : 'nemotron-openrouter')} className="btn-secondary">
          Try Different Model
        </button>
      </div>
    );
  }

  // Format data for Recharts
  const chartData = Object.entries(data.field_level_breakdown).map(([key, val]) => ({
    name: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    accuracy: val
  }));

  return (
    <div className="flex flex-col gap-6 h-full p-2 overflow-y-auto custom-scrollbar pr-4">
      {/* Top Metrics Row */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard 
          title="Field Accuracy" 
          value={`${data.overall_field_accuracy}%`} 
          icon={<Target className="text-emerald-400" />} 
          color="from-emerald-500/20 to-emerald-500/5"
          border="border-emerald-500/20"
        />
        <MetricCard 
          title="Time Reduced" 
          value={`${data.manual_review_time_saved_percent}%`} 
          icon={<Clock className="text-blue-400" />} 
          color="from-blue-500/20 to-blue-500/5"
          border="border-blue-500/20"
        />
        <MetricCard 
          title="P50 Latency" 
          value={`${data.latency_p50_ms}ms`} 
          icon={<Zap className="text-purple-400" />} 
          color="from-purple-500/20 to-purple-500/5"
          border="border-purple-500/20"
        />
        <MetricCard 
          title="Throughput" 
          value={`${data.throughput_docs_per_sec}/s`} 
          icon={<Activity className="text-pink-400" />} 
          color="from-pink-500/20 to-pink-500/5"
          border="border-pink-500/20"
        />
      </div>

      {/* Main Chart */}
      <div className="glass-panel p-6 flex-1 min-h-[350px] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px]" />
        <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 relative z-10">
          <BarChart className="text-primary" /> Field-Level Extraction Accuracy
        </h2>
        <div className="h-64 relative z-10">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" tick={{fill: 'rgba(255,255,255,0.5)', fontSize: 12}} />
              <YAxis domain={[70, 100]} stroke="rgba(255,255,255,0.5)" tick={{fill: 'rgba(255,255,255,0.5)'}} />
              <Tooltip 
                cursor={{fill: 'rgba(255,255,255,0.05)'}}
                contentStyle={{backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', backdropFilter: 'blur(10px)'}}
                itemStyle={{color: '#0ea5e9'}}
              />
              <Bar dataKey="accuracy" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.accuracy > 90 ? '#10b981' : '#0ea5e9'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="glass-panel p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-semibold">Model Evaluations</h2>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="glass-input !w-auto !py-1 !text-sm">
            <option value="nemotron-openrouter">View: Nemotron</option>
            <option value="llama3-8b-lora">View: LLaMA-3 LoRA</option>
          </select>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-white/50 text-sm">
                <th className="py-3 font-medium">Model Name</th>
                <th className="py-3 font-medium">Accuracy</th>
                <th className="py-3 font-medium">F1 Score</th>
                <th className="py-3 font-medium">Latency</th>
                <th className="py-3 font-medium">Cost / 1k</th>
                <th className="py-3 font-medium">Review Reduction</th>
              </tr>
            </thead>
            <tbody>
              {data.models_comparison.map((m, i) => {
                const isOurs = m.model_name.includes('[OUR PIPELINE]');
                return (
                  <motion.tr 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={i} 
                    className={`border-b border-white/5 hover:bg-white/5 transition-colors ${isOurs ? 'bg-primary/5' : ''}`}
                  >
                    <td className={`py-3 font-medium ${isOurs ? 'text-primary' : 'text-white'}`}>{m.model_name}</td>
                    <td className="py-3">
                      <span className="bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-full text-xs border border-emerald-500/20">{m.field_accuracy}%</span>
                    </td>
                    <td className="py-3 text-white/80">{m.f1_score}%</td>
                    <td className="py-3 text-white/80">{m.latency_p50_ms} ms</td>
                    <td className="py-3 text-white/80">${m.cost_per_1k_docs_usd}</td>
                    <td className="py-3 font-medium text-emerald-400 flex items-center gap-1">
                      {m.manual_review_reduction} <ArrowUpRight size={14} />
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon, color, border }) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className={`bg-gradient-to-br ${color} border ${border} rounded-2xl p-5 relative overflow-hidden backdrop-blur-md`}
    >
      <div className="flex justify-between items-start relative z-10">
        <div>
          <p className="text-white/60 text-sm font-medium mb-1">{title}</p>
          <h3 className="text-2xl font-bold tracking-tight">{value}</h3>
        </div>
        <div className="p-2 bg-white/5 rounded-xl border border-white/10 backdrop-blur-sm">
          {icon}
        </div>
      </div>
    </motion.div>
  );
}
