import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Sliders, Activity } from 'lucide-react';
import axios from 'axios';

export default function LoRATuner() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTelemetry = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get('/api/fine-tune/telemetry');
        if (res.data && res.data.steps) {
          setData(res.data);
        } else {
          setError("Invalid telemetry format");
        }
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchTelemetry();
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
          <Activity size={48} className="text-accent opacity-50" />
        </motion.div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-red-400 gap-4">
        <Activity size={48} className="opacity-50" />
        <p>Error loading telemetry: {error}</p>
      </div>
    );
  }

  // Format data for Recharts
  const chartData = data.steps.map((step, i) => ({
    step,
    train_loss: data.train_loss[i],
    val_loss: data.val_loss[i]
  }));

  return (
    <div className="flex gap-4 h-full">
      {/* Hyperparameters */}
      <div className="w-1/3 glass-panel p-6 flex flex-col">
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-white">
          <Sliders className="text-accent" /> Hyperparameters
        </h2>
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
          <div className="space-y-3">
            {Object.entries(data.config).map(([key, val], i) => (
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                key={key} 
                className="bg-black/20 border border-white/5 rounded-xl p-3 flex justify-between items-center hover:bg-black/30 transition-colors"
              >
                <span className="text-white/60 text-sm font-medium">
                  {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </span>
                <span className="font-mono text-sm text-accent bg-accent/10 px-2 py-1 rounded-md border border-accent/20">
                  {Array.isArray(val) ? val.join(', ') : String(val)}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Loss Curves */}
      <div className="flex-1 glass-panel p-6 relative overflow-hidden flex flex-col">
        <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-[100px]" />
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 relative z-10 text-white">
          <Activity className="text-primary" /> Training vs Validation Loss
        </h2>
        
        <div className="flex-1 relative z-10 min-h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="step" stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)'}} />
              <YAxis stroke="rgba(255,255,255,0.3)" tick={{fill: 'rgba(255,255,255,0.5)'}} />
              <Tooltip 
                contentStyle={{backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', backdropFilter: 'blur(10px)'}}
                itemStyle={{fontWeight: 500}}
              />
              <Legend wrapperStyle={{paddingTop: '20px', opacity: 0.8}} />
              <Line 
                type="monotone" 
                dataKey="train_loss" 
                name="Training Loss" 
                stroke="#0ea5e9" 
                strokeWidth={3} 
                dot={false}
                activeDot={{ r: 6, fill: '#0ea5e9', stroke: 'rgba(14,165,233,0.3)', strokeWidth: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="val_loss" 
                name="Validation Loss" 
                stroke="#10b981" 
                strokeWidth={3} 
                strokeDasharray="5 5" 
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
