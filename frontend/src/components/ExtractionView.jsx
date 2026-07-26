import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, Play, Code, FileText, CheckCircle, AlertTriangle, Download, Target, Clock, Zap, Activity } from 'lucide-react';
import axios from 'axios';

export default function ExtractionView() {
  const [schema, setSchema] = useState('invoice');
  const [model, setModel] = useState('nemotron-openrouter');
  const [rawText, setRawText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionResult, setExtractionResult] = useState(null);
  const [viewMode, setViewMode] = useState('form'); // 'form' or 'json'
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await axios.get(`/api/benchmark?provider=${model}`);
        if (res.data.status === 'success') {
          setMetrics(res.data.benchmark);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchMetrics();
  }, [model]);

  const loadSample = async (type) => {
    try {
      const res = await axios.get(`/api/synthetic?schema_type=${type}`);
      if (res.data.status === 'success') {
        setRawText(res.data.sample.raw_text);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSample('invoice');
  }, []);

  const handleExtract = async () => {
    if (!rawText.trim()) return;
    setIsExtracting(true);
    setExtractionResult(null);

    const formData = new FormData();
    formData.append('raw_text', rawText);
    formData.append('schema_type', schema);
    formData.append('model_provider', model);

    try {
      const res = await axios.post('/api/extract', formData);
      setExtractionResult(res.data);
    } catch (err) {
      console.error(err);
      setExtractionResult({ status: 'error', message: err.message });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setRawText("Running OCR on uploaded file... Please wait.");
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('schema_type', schema);
    formData.append('model_provider', model);

    try {
      const res = await axios.post('/api/extract', formData);
      setRawText("OCR Successful! Result shown on the right.");
      setExtractionResult(res.data);
    } catch (err) {
      setRawText("Failed to upload and extract.");
      console.error(err);
    }
  };

  const handleExport = async (format) => {
    if (!extractionResult?.extracted_data) return;
    try {
      const res = await axios.post('/api/export', 
        { format, data: extractionResult.extracted_data },
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `extracted_data.${format}`);
      document.body.appendChild(link);
      link.click();
    } catch (err) {
      console.error("Export failed", err);
    }
  };

  return (
    <div className="flex gap-4 h-full">
      {/* Left Panel: Input */}
      <div className="flex-1 glass-panel flex flex-col p-6">
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Upload className="text-primary" /> Source Document
        </h2>

        <div className="flex gap-4 mb-4">
          <div className="flex-1">
            <label className="block text-sm text-white/60 mb-2">Schema</label>
            <select 
              value={schema} 
              onChange={(e) => { setSchema(e.target.value); loadSample(e.target.value); }}
              className="glass-input"
            >
              <option value="invoice">Invoice / Receipt</option>
              <option value="resume">Resume / CV</option>
              <option value="medical">Medical Record</option>
              <option value="contract">Legal Contract</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm text-white/60 mb-2">Model Engine</label>
            <select value={model} onChange={(e) => setModel(e.target.value)} className="glass-input">
              <option value="nemotron-openrouter">Nvidia Nemotron 120B</option>
              <option value="llama3-8b-lora">Fine-Tuned LLaMA-3</option>
            </select>
          </div>
        </div>

        {/* Dynamic Metrics Bar */}
        {metrics && (
          <div className="grid grid-cols-4 gap-2 mb-4">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2 text-center">
              <div className="text-[10px] text-white/50 uppercase tracking-wider mb-1 flex justify-center items-center gap-1"><Target size={10}/> Accuracy</div>
              <div className="text-sm font-bold text-emerald-400">{metrics.overall_field_accuracy}%</div>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-2 text-center">
              <div className="text-[10px] text-white/50 uppercase tracking-wider mb-1 flex justify-center items-center gap-1"><Clock size={10}/> Time Saved</div>
              <div className="text-sm font-bold text-blue-400">{metrics.manual_review_time_saved_percent}%</div>
            </div>
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-2 text-center">
              <div className="text-[10px] text-white/50 uppercase tracking-wider mb-1 flex justify-center items-center gap-1"><Zap size={10}/> Latency</div>
              <div className="text-sm font-bold text-purple-400">{metrics.latency_p50_ms}ms</div>
            </div>
            <div className="bg-pink-500/10 border border-pink-500/20 rounded-lg p-2 text-center">
              <div className="text-[10px] text-white/50 uppercase tracking-wider mb-1 flex justify-center items-center gap-1"><Activity size={10}/> Throughput</div>
              <div className="text-sm font-bold text-pink-400">{metrics.throughput_docs_per_sec}/s</div>
            </div>
          </div>
        )}

        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          className="glass-input flex-1 resize-none mb-4 font-mono text-sm leading-relaxed"
          placeholder="Paste raw document text here..."
        />

        <div className="flex justify-between items-center gap-4">
          <label className="btn-secondary cursor-pointer bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 px-6 py-3 rounded-xl transition-all">
            <Upload size={18} /> Upload PDF/Image
            <input type="file" className="hidden" onChange={handleFileUpload} />
          </label>
          <button 
            onClick={handleExtract} 
            disabled={isExtracting}
            className="neon-button flex-1 flex justify-center items-center gap-2"
          >
            {isExtracting ? (
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, ease: "linear", duration: 1 }}>
                <Play fill="currentColor" size={18} />
              </motion.div>
            ) : (
              <><Play fill="currentColor" size={18} /> Run Extraction</>
            )}
          </button>
        </div>
      </div>

      {/* Right Panel: Output */}
      <div className="flex-1 glass-panel flex flex-col p-6 relative overflow-hidden">
        
        {/* Dynamic Gradient Background for right panel to make it pop */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 pointer-events-none" />

        <div className="relative z-10 flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Code className="text-accent" /> Structured Payload
          </h2>
          <div className="flex bg-black/20 p-1 rounded-lg border border-white/10">
            <button 
              onClick={() => setViewMode('form')}
              className={`px-4 py-1.5 rounded-md text-sm transition-all ${viewMode === 'form' ? 'bg-primary/20 text-primary' : 'text-white/60 hover:text-white'}`}
            >
              Form
            </button>
            <button 
              onClick={() => setViewMode('json')}
              className={`px-4 py-1.5 rounded-md text-sm transition-all ${viewMode === 'json' ? 'bg-accent/20 text-accent' : 'text-white/60 hover:text-white'}`}
            >
              JSON
            </button>
          </div>
        </div>

        {/* Audit Banner */}
        {extractionResult?.audit_alerts?.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }} 
            animate={{ opacity: 1, y: 0 }}
            className={`relative z-10 p-4 mb-4 rounded-xl border flex items-center gap-3 ${
              extractionResult.audit_alerts[0].severity === 'high' 
                ? 'bg-red-500/10 border-red-500/50 text-red-400' 
                : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
            }`}
          >
            <AlertTriangle size={20} />
            <span className="font-medium">{extractionResult.audit_alerts[0].message}</span>
          </motion.div>
        )}

        <div className="relative z-10 flex-1 overflow-y-auto pr-2 custom-scrollbar">
          {!extractionResult ? (
            <div className="h-full flex flex-col items-center justify-center text-white/30">
              <FileText size={48} className="mb-4 opacity-50" />
              <p>Ready to extract data</p>
            </div>
          ) : viewMode === 'form' ? (
            <FormView data={extractionResult.extracted_data} metadata={extractionResult.field_metadata} schemaType={schema} />
          ) : (
            <pre className="text-sm text-primary font-mono bg-black/30 p-4 rounded-xl border border-white/5 h-full overflow-auto">
              {JSON.stringify(extractionResult.extracted_data, null, 2)}
            </pre>
          )}
        </div>
        
        {/* Export Action */}
        <div className="relative z-10 mt-4 flex gap-2 justify-end">
           <button onClick={() => handleExport('json')} className="btn-icon bg-white/5 border border-white/10 hover:bg-white/10 px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-all">
             <Download size={14} /> JSON
           </button>
           <button onClick={() => handleExport('csv')} className="btn-icon bg-white/5 border border-white/10 hover:bg-white/10 px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-all">
             <Download size={14} /> CSV
           </button>
        </div>
      </div>
    </div>
  );
}

function FormView({ data, metadata, schemaType }) {
  const handleCorrection = async (key, origVal, newVal) => {
    try {
      await axios.post('/api/correct', {
        field_name: key,
        original_value: origVal,
        corrected_value: newVal,
        schema_type: schemaType
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-3">
      {Object.entries(data || {}).map(([key, val], i) => {
        const conf = metadata?.[key]?.confidence || 95.0;
        const confColor = conf < 80 ? 'text-red-400 bg-red-400/10 border-red-400/30' : conf < 90 ? 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30' : 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30';
        
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            key={key} 
            className="bg-black/20 border border-white/10 rounded-xl p-3 hover:border-white/20 transition-all"
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-white/80 capitalize">{key.replace(/_/g, ' ')}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full border ${confColor} flex items-center gap-1`}>
                <CheckCircle size={12} /> {conf}%
              </span>
            </div>
            <input 
              type="text" 
              defaultValue={typeof val === 'object' ? JSON.stringify(val) : val} 
              onBlur={(e) => handleCorrection(key, val, e.target.value)}
              className="w-full bg-transparent text-white focus:outline-none border-b border-transparent focus:border-primary/50 transition-colors py-1"
            />
          </motion.div>
        );
      })}
    </div>
  );
}
