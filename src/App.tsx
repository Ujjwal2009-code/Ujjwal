/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Shield, 
  Volume2, 
  Languages, 
  AlertTriangle, 
  Database, 
  ArrowRight,
  Loader2,
  Play,
  Pause,
  X,
  Maximize2,
  Minimize2,
  Scan,
  Mic,
  Plus,
  Layout,
  ExternalLink
} from 'lucide-react';
import Markdown from 'react-markdown';
import { analyzeTC, generateSpeech, AnalysisResult } from './services/gemini';
import { motion, AnimatePresence } from 'motion/react';

const LANGUAGES = [
  { code: 'English', name: 'English' },
  { code: 'Spanish', name: 'Español' },
  { code: 'French', name: 'Français' },
  { code: 'German', name: 'Deutsch' },
  { code: 'Hindi', name: 'हिन्दी' },
  { code: 'Chinese', name: '中文' },
  { code: 'Japanese', name: '日本語' },
];

const SAMPLE_TC = `
Terms of Service
1. Data Collection: We collect your name, email, and browsing history.
2. Third Parties: Your data is shared with advertising partners in the US and EU.
3. Retention: We keep your data forever unless you delete your account.
4. Arbitration: You agree to binding arbitration and waive your right to a jury trial.
5. Updates: We can change these terms at any time without notice.
`;

type ExtensionState = 'launcher' | 'menu' | 'input' | 'analysis';

export default function App() {
  const [state, setState] = useState<ExtensionState>('launcher');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [language, setLanguage] = useState('English');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'data' | 'flags'>('summary');
  
  const [audioSource, setAudioSource] = useState<AudioBufferSourceNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const playPCM = async (base64Data: string) => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const audioContext = audioContextRef.current;
      
      const binaryString = window.atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      const int16Array = new Int16Array(bytes.buffer);
      const float32Array = new Float32Array(int16Array.length);
      for (let i = 0; i < int16Array.length; i++) {
        float32Array[i] = int16Array[i] / 32768;
      }
      
      const buffer = audioContext.createBuffer(1, float32Array.length, 24000);
      buffer.getChannelData(0).set(float32Array);
      
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.onended = () => setIsPlaying(false);
      source.start();
      setAudioSource(source);
      setIsPlaying(true);
    } catch (error) {
      console.error("Playback Error:", error);
    }
  };

  const handleAnalyze = async (textToAnalyze?: string) => {
    const text = textToAnalyze || input;
    if (!text.trim()) return;
    setLoading(true);
    setState('analysis');
    setResult(null);
    setAudioUrl(null);
    if (audioSource) {
      audioSource.stop();
      setAudioSource(null);
    }
    try {
      const data = await analyzeTC(text, language);
      setResult(data);
      const base64 = await generateSpeech(data.summary);
      setAudioUrl(base64);
      await playPCM(base64);
    } catch (error) {
      console.error('Analysis failed:', error);
      setState('input');
    } finally {
      setLoading(false);
    }
  };

  const togglePlayback = async () => {
    if (isPlaying) {
      if (audioSource) {
        audioSource.stop();
        setAudioSource(null);
      }
      setIsPlaying(false);
    } else if (audioUrl) {
      await playPCM(audioUrl);
    }
  };

  useEffect(() => {
    return () => {
      if (audioSource) audioSource.stop();
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans overflow-hidden relative">
      {/* Background Simulation of a Web Page */}
      <div className="absolute inset-0 opacity-10 pointer-events-none p-12 overflow-hidden select-none">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="h-8 w-48 bg-white glass-effect rounded" />
          <div className="space-y-4">
            <div className="h-4 w-full bg-white glass-effect rounded" />
            <div className="h-4 w-full bg-white glass-effect rounded" />
            <div className="h-4 w-3/4 bg-white glass-effect rounded" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="h-32 bg-white glass-effect rounded-xl" />
            <div className="h-32 bg-white glass-effect rounded-xl" />
            <div className="h-32 bg-white glass-effect rounded-xl" />
          </div>
          <div className="p-8 border border-white/5 rounded-2xl space-y-4">
            <h2 className="text-xl font-bold opacity-30">Privacy Policy & Terms</h2>
            <p className="text-sm opacity-20">{SAMPLE_TC}</p>
          </div>
        </div>
      </div>

      {/* Floating Orb Extension */}
      <div className="fixed bottom-12 right-12 z-50">
        <AnimatePresence mode="wait">
          {state === 'launcher' && (
            <motion.button
              key="launcher"
              layoutId="orb"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={() => setState('menu')}
              className="w-20 h-20 bg-gradient-to-br from-white to-neutral-300 text-black rounded-full shadow-[0_0_40px_rgba(255,255,255,0.2)] flex items-center justify-center hover:scale-110 transition-transform relative group overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none" />
              <div className="absolute inset-0 border-2 border-white/20 rounded-full pointer-events-none" />
              <Shield className="w-8 h-8 group-hover:scale-110 transition-transform" />
              
              {/* Pulse effect */}
              <div className="absolute inset-0 rounded-full animate-ping bg-white/20 opacity-40 pointer-events-none" />
            </motion.button>
          )}

          {state === 'menu' && (
            <motion.div
              key="menu"
              layoutId="orb"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="relative p-6 bg-[#1A1A1A] border border-white/10 rounded-[40px] shadow-2xl flex flex-col gap-4 min-w-[240px]"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Options</span>
                <button onClick={() => setState('launcher')} className="p-1 hover:bg-white/5 rounded-full">
                  <X className="w-4 h-4 opacity-40" />
                </button>
              </div>

              <MenuItem 
                icon={<Layout className="w-5 h-5 text-blue-400" />}
                label="Open App"
                onClick={() => {
                  if (result) setState('analysis');
                  else setState('input');
                }}
              />
              <MenuItem 
                icon={<Scan className="w-5 h-5 text-emerald-400" />}
                label="Scan This Page"
                onClick={() => handleAnalyze(SAMPLE_TC)}
              />
              <MenuItem 
                icon={<Plus className="w-5 h-5 text-amber-400" />}
                label="Add Manually"
                onClick={() => setState('input')}
              />
            </motion.div>
          )}

          {state === 'input' && (
            <motion.div
              key="input"
              layoutId="orb"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-[380px] bg-[#1A1A1A] border border-white/10 rounded-[32px] shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-4 bg-white/5 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-amber-400/10 rounded-xl flex items-center justify-center">
                    <Plus className="w-4 h-4 text-amber-400" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest">Add Manually</span>
                </div>
                <button onClick={() => setState('menu')} className="p-1 hover:bg-white/5 rounded-full">
                  <X className="w-4 h-4 opacity-40" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Paste legal text from your side..."
                  className="w-full h-40 bg-white/5 border border-white/10 rounded-2xl p-4 text-xs focus:ring-1 focus:ring-white/20 outline-none resize-none leading-relaxed"
                />
                <button 
                  onClick={() => handleAnalyze()}
                  disabled={!input.trim() || loading}
                  className="w-full py-4 bg-white text-black rounded-2xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-neutral-200 transition-colors disabled:opacity-20"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Start Analysis <ArrowRight className="w-4 h-4" /></>}
                </button>
              </div>
            </motion.div>
          )}

          {state === 'analysis' && (
            <motion.div
              key="analysis"
              layoutId="orb"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-[420px] max-h-[700px] bg-[#1A1A1A] border border-white/10 rounded-[32px] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-4 bg-white/5 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-xl flex items-center justify-center">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold tracking-tight">Decoder Assistant</h3>
                    <div className="flex items-center gap-1.5 opacity-40">
                      <div className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)] animate-pulse' : 'bg-white'}`} />
                      <p className="text-[9px] uppercase tracking-widest font-black">
                        {isPlaying ? 'Speaking' : 'Active'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setState('menu')} className="p-2 hover:bg-white/5 rounded-full transition-colors opacity-40 hover:opacity-100">
                    <Layout className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setState('launcher')} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {loading ? (
                  <div className="h-full py-20 flex flex-col items-center justify-center text-center space-y-6">
                    <div className="relative">
                      <div className="w-16 h-16 border-2 border-white/5 border-t-blue-500 rounded-full animate-spin" />
                      <Mic className="w-5 h-5 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-500 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Processing</p>
                      <p className="text-xs opacity-60">Reading through the complex legal text...</p>
                    </div>
                  </div>
                ) : (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                    {/* Tabs */}
                    <div className="flex bg-white/5 p-1.5 rounded-2xl gap-1">
                      {(['summary', 'data', 'flags'] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setActiveTab(tab)}
                          className={`flex-1 py-2.5 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all ${
                            activeTab === tab ? 'bg-white text-black shadow-lg shadow-black/20' : 'opacity-40 hover:opacity-100'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    <div className="min-h-[300px]">
                      {activeTab === 'summary' && (
                        <div className="space-y-6">
                          <div className="flex items-center justify-between bg-white/5 p-4 rounded-2xl border border-white/5">
                            <div className="flex flex-col">
                              <span className="text-[9px] font-black uppercase tracking-[0.15em] opacity-40 mb-1">Voice Mode</span>
                              <span className="text-xs font-medium text-blue-100">Executive Summary</span>
                            </div>
                            <button 
                              onClick={togglePlayback}
                              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                isPlaying ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-white text-black hover:bg-neutral-200'
                              }`}
                            >
                              {isPlaying ? <><Pause className="w-3.5 h-3.5 fill-current" /> Stop</> : <><Play className="w-3.5 h-3.5 fill-current" /> Read</>}
                            </button>
                          </div>
                          
                          <div className="space-y-4">
                            <h4 className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] px-1">Key Takeaways</h4>
                            <div className="text-sm leading-relaxed opacity-90 prose prose-invert prose-sm max-w-none 
                              prose-ul:list-none prose-ul:p-0 prose-li:bg-white/5 prose-li:p-5 prose-li:rounded-3xl 
                              prose-li:border prose-li:border-white/5 prose-li:mb-4 prose-li:relative
                              prose-li:before:content-[''] prose-li:before:absolute prose-li:before:left-0 prose-li:before:top-6 
                              prose-li:before:bottom-6 prose-li:before:w-1 prose-li:before:bg-blue-500/60 prose-li:before:rounded-full">
                              <Markdown>{result?.summary}</Markdown>
                            </div>
                          </div>
                        </div>
                      )}

                      {activeTab === 'data' && (
                        <div className="space-y-6">
                          <h4 className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] px-1">Data Inventory</h4>
                          <div className="grid gap-4">
                            {result?.dataShared.map((item, i) => (
                              <div key={i} className="bg-white/5 p-6 rounded-[28px] border border-white/5 space-y-4 hover:bg-white/[0.08] transition-all">
                                <div className="flex items-start justify-between gap-4">
                                  <p className="text-sm font-bold text-blue-50 leading-tight">{item.what}</p>
                                  <span className="text-[8px] px-2.5 py-1 bg-blue-400/10 text-blue-400 rounded-lg uppercase font-black tracking-widest flex-shrink-0">
                                    {item.type}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 pt-2 border-t border-white/[0.03]">
                                  <Database className="w-3 h-3 text-white/30" />
                                  <p className="text-[9px] font-bold uppercase tracking-widest opacity-40 group-hover:opacity-100">Destination: {item.where}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {activeTab === 'flags' && (
                        <div className="space-y-6">
                          <h4 className="text-[10px] font-black text-amber-500/60 uppercase tracking-[0.2em] px-1">Risk Profile</h4>
                          <div className="grid gap-4">
                            {result?.redFlags.map((flag, i) => (
                              <div key={i} className="flex gap-4 text-xs leading-relaxed text-amber-200/70 bg-amber-500/5 p-6 rounded-[28px] border border-amber-500/20">
                                <div className="mt-0.5">
                                  <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-500" />
                                </div>
                                <p>{flag}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Advanced Controls */}
              <div className="p-4 border-t border-white/5 bg-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-xl">
                  <Languages className="w-3.5 h-3.5 opacity-40 text-blue-400" />
                  <select 
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="bg-transparent text-[9px] font-black uppercase tracking-widest outline-none cursor-pointer text-white/60 hover:text-white"
                  >
                    {LANGUAGES.map(lang => (
                      <option key={lang.code} value={lang.code} className="bg-[#1A1A1A]">{lang.name}</option>
                    ))}
                  </select>
                </div>
                
                {result && (
                  <button 
                    onClick={() => {
                      setResult(null);
                      setAudioUrl(null);
                      setIsPlaying(false);
                      setState('menu');
                    }}
                    className="text-[9px] font-black uppercase tracking-widest opacity-30 hover:opacity-100 px-3 py-1.5 hover:bg-white/5 rounded-xl transition-all"
                  >
                    Clear Results
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 100px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.15);
        }
        .glass-effect {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(10px);
        }
      `}</style>
    </div>
  );
}

function MenuItem({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-4 p-4 hover:bg-white/5 rounded-2xl border border-transparent hover:border-white/5 transition-all text-left group"
    >
      <div className="flex-shrink-0 group-hover:scale-110 transition-transform">{icon}</div>
      <span className="text-xs font-bold uppercase tracking-[0.15em] opacity-60 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
        {label}
      </span>
    </button>
  );
}
