import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, FileCode, LineChart, Cpu } from 'lucide-react';
import ExtractionView from './components/ExtractionView';
import AnalyticsView from './components/AnalyticsView';
import LoRATuner from './components/LoRATuner';

function App() {
  const [activeTab, setActiveTab] = useState('extract');

  return (
    <div className="flex min-h-screen bg-background relative overflow-hidden">
      {/* Dynamic Background Blurs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-accent/20 rounded-full blur-[120px] pointer-events-none" />

      {/* Sidebar */}
      <aside className="w-72 glass-panel m-4 flex flex-col p-6 z-10">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-[0_0_15px_rgba(14,165,233,0.5)]">
            <Brain className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
            DocuMind AI
          </h1>
        </div>

        <nav className="flex flex-col gap-2">
          <NavItem 
            icon={<FileCode size={20} />} 
            label="Data Extraction" 
            isActive={activeTab === 'extract'}
            onClick={() => setActiveTab('extract')}
          />
          <NavItem 
            icon={<LineChart size={20} />} 
            label="Analytics" 
            isActive={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
          />
          <NavItem 
            icon={<Cpu size={20} />} 
            label="LoRA Tuning" 
            isActive={activeTab === 'lora-tuner'}
            onClick={() => setActiveTab('lora-tuner')}
          />
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 pl-0 relative z-10 h-screen overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {activeTab === 'extract' && <ExtractionView />}
            {activeTab === 'analytics' && <AnalyticsView />}
            {activeTab === 'lora-tuner' && <LoRATuner />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavItem({ icon, label, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`nav-item ${isActive ? 'active' : ''}`}
    >
      <span className={isActive ? 'text-primary' : ''}>{icon}</span>
      <span className="font-medium">{label}</span>
      {isActive && (
        <motion.div
          layoutId="active-indicator"
          className="absolute left-0 w-1 h-full bg-primary rounded-r-full"
          initial={false}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
      )}
    </button>
  );
}

export default App;
