import React, { useState, useEffect, useCallback, useRef } from 'react';
import { HandTracker } from './components/HandTracker';
import { CosmicCanvas } from './components/CosmicCanvas';
import { HandData, CosmicTheme } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Hand, MousePointer2, CircleDot, Star, Zap, Flame, Cpu, Radio, Activity, Volume2, VolumeX } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

const THEMES: CosmicTheme[] = [
  { name: 'Andromeda', primaryHue: 220, secondaryHue: 280, nebulaColors: ['#0a0a3a', '#1a0a2a'], starCount: 1500 },
  { name: 'Solaris', primaryHue: 40, secondaryHue: 10, nebulaColors: ['#3a1a0a', '#2a0a0a'], starCount: 1200 },
  { name: 'Emerald Nebula', primaryHue: 150, secondaryHue: 180, nebulaColors: ['#0a3a1a', '#0a2a2a'], starCount: 1400 },
  { name: 'Void', primaryHue: 0, secondaryHue: 0, nebulaColors: ['#050505', '#000000'], starCount: 2000 },
];

export default function App() {
  const [hands, setHands] = useState<HandData[]>([]);
  const [theme, setTheme] = useState<CosmicTheme>(THEMES[0]);
  const [aiTelemetry, setAiTelemetry] = useState<string>("Initializing Cosmic Neural Link...");
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const audioCtx = useRef<AudioContext | null>(null);
  const oscillator = useRef<OscillatorNode | null>(null);
  const gainNode = useRef<GainNode | null>(null);

  // Gemini AI Telemetry
  const updateTelemetry = useCallback(async (currentHands: HandData[]) => {
    if (currentHands.length === 0) return;
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const gesture = currentHands[0].gesture;
      const prompt = `Siz koinotni boshqarish tizimisiz. Foydalanuvchi "${gesture}" ishorasini qildi. Bu ishora haqida qisqa, futuristik va ilmiy-fantastik uslubda bitta gap yozing (O'zbek tilida). Maksimal 10 ta so'z.`;
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      
      if (response.text) {
        setAiTelemetry(response.text.trim());
      }
    } catch (e) {
      console.error("AI Telemetry error", e);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (hands.length > 0) updateTelemetry(hands);
    }, 5000);
    return () => clearInterval(interval);
  }, [hands, updateTelemetry]);

  // Audio Engine
  const toggleAudio = () => {
    if (!isAudioEnabled) {
      audioCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      oscillator.current = audioCtx.current.createOscillator();
      gainNode.current = audioCtx.current.createGain();
      
      oscillator.current.type = 'sine';
      oscillator.current.frequency.setValueAtTime(100, audioCtx.current.currentTime);
      gainNode.current.gain.setValueAtTime(0, audioCtx.current.currentTime);
      
      oscillator.current.connect(gainNode.current);
      gainNode.current.connect(audioCtx.current.destination);
      oscillator.current.start();
      setIsAudioEnabled(true);
    } else {
      oscillator.current?.stop();
      setIsAudioEnabled(false);
    }
  };

  useEffect(() => {
    if (isAudioEnabled && audioCtx.current && gainNode.current && oscillator.current) {
      if (hands.length > 0) {
        const h = hands[0].points[8];
        const gesture = hands[0].gesture;
        
        // Dynamic frequency based on gesture
        let baseFreq = 100 + (1 - h.y) * 400;
        if (gesture === 'fist') baseFreq *= 0.5; // Deep bass for black hole
        if (gesture === 'open') baseFreq *= 1.5; // Shimmer for repel
        if (gesture === 'rock') baseFreq *= Math.random() * 2; // Chaos
        
        const vol = 0.05 + (h.z ? Math.abs(h.z) * 0.1 : 0.05);
        oscillator.current.frequency.setTargetAtTime(baseFreq, audioCtx.current.currentTime, 0.1);
        gainNode.current.gain.setTargetAtTime(vol, audioCtx.current.currentTime, 0.1);
        
        // Change waveform based on gesture
        oscillator.current.type = gesture === 'rock' ? 'sawtooth' : 'sine';
      } else {
        gainNode.current.gain.setTargetAtTime(0.01, audioCtx.current.currentTime, 0.5);
        if (oscillator.current) oscillator.current.type = 'sine';
      }
    }
  }, [hands, isAudioEnabled]);

  const handleHandsUpdate = (newHands: HandData[]) => {
    setHands(newHands);
  };

  const getGestureInfo = (gesture: string) => {
    switch (gesture) {
      case 'point': return { icon: <MousePointer2 className="w-5 h-5" />, text: 'Singularity Focus', color: 'text-blue-400', bg: 'bg-blue-400/10' };
      case 'fist': return { icon: <CircleDot className="w-5 h-5" />, text: 'Event Horizon', color: 'text-purple-400', bg: 'bg-purple-400/10' };
      case 'open': return { icon: <Hand className="w-5 h-5" />, text: 'Dark Energy Push', color: 'text-emerald-400', bg: 'bg-emerald-400/10' };
      case 'peace': return { icon: <Zap className="w-5 h-5" />, text: 'Binary Orbit', color: 'text-yellow-400', bg: 'bg-yellow-400/10' };
      case 'ok': return { icon: <Star className="w-5 h-5" />, text: 'Stellar Synthesis', color: 'text-pink-400', bg: 'bg-pink-400/10' };
      case 'rock': return { icon: <Flame className="w-5 h-5" />, text: 'Entropy Maxima', color: 'text-orange-500', bg: 'bg-orange-500/10' };
      case 'spiderman': return { icon: <Radio className="w-5 h-5" />, text: 'Quantum Web', color: 'text-cyan-400', bg: 'bg-cyan-400/10' };
      default: return { icon: <Sparkles className="w-5 h-5" />, text: 'Cosmic Equilibrium', color: 'text-white/30', bg: 'bg-white/5' };
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden font-sans bg-black select-none text-white">
      <CosmicCanvas hands={hands} theme={theme} />
      
      {/* 3D HUD Layer */}
      <div className="absolute inset-0 pointer-events-none perspective-1000">
        
        {/* Top Left: System Status */}
        <div className="absolute top-10 left-10 flex flex-col gap-6">
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-4"
          >
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-2 border-blue-500/30 flex items-center justify-center bg-blue-500/5">
                <Cpu className="w-6 h-6 text-blue-400" />
              </div>
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-1 border-t-2 border-blue-500 rounded-full opacity-40"
              />
            </div>
            <div>
              <h1 className="text-3xl font-display font-black tracking-tighter italic">
                AETHER <span className="text-blue-500">X</span>
              </h1>
              <div className="flex items-center gap-2">
                <Activity className="w-3 h-3 text-green-500" />
                <span className="text-[9px] font-mono text-white/40 uppercase tracking-[0.3em]">Neural Link: Active</span>
              </div>
            </div>
          </motion.div>

          {/* Gemini AI Telemetry Box */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 backdrop-blur-2xl border border-white/10 p-4 rounded-xl max-w-xs flex gap-3 items-start"
          >
            <Radio className="w-4 h-4 text-blue-400 mt-1 flex-shrink-0 animate-pulse" />
            <div className="flex flex-col gap-1">
              <span className="text-[8px] font-mono text-blue-400 uppercase font-bold">AI Telemetry</span>
              <p className="text-xs font-medium text-white/80 italic leading-relaxed">
                "{aiTelemetry}"
              </p>
            </div>
          </motion.div>
        </div>

        {/* Top Right: Audio & Theme Controls */}
        <div className="absolute top-10 right-10 flex flex-col gap-4 items-end pointer-events-auto">
          <button 
            onClick={toggleAudio}
            className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all active:scale-90"
          >
            {isAudioEnabled ? <Volume2 className="w-5 h-5 text-blue-400" /> : <VolumeX className="w-5 h-5 text-white/40" />}
          </button>

          <div className="flex flex-col gap-2">
            {THEMES.map(t => (
              <button
                key={t.name}
                onClick={() => setTheme(t)}
                className={`px-4 py-2 rounded-full text-[10px] font-mono uppercase tracking-widest transition-all border ${theme.name === t.name ? 'bg-blue-500 border-blue-400 text-white' : 'bg-white/5 border-white/10 text-white/40 hover:text-white'}`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Right: Active Hand Telemetry */}
        <div className="absolute bottom-10 right-10 flex flex-col gap-4 items-end">
          <AnimatePresence mode="popLayout">
            {hands.map((hand) => {
              const info = getGestureInfo(hand.gesture);
              return (
                <motion.div
                  key={hand.id}
                  initial={{ opacity: 0, scale: 0.5, rotateY: 45 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                  exit={{ opacity: 0, scale: 0.5, rotateY: -45 }}
                  className={`flex flex-col items-end gap-1 p-4 rounded-2xl border border-white/10 backdrop-blur-3xl ${info.bg} min-w-[200px]`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${info.color} bg-black/40 border border-white/10`}>
                      {info.icon}
                    </div>
                    <div className="text-right">
                      <p className="text-[8px] uppercase font-black tracking-widest text-white/30">{hand.side} Hand Matrix</p>
                      <p className={`text-sm font-display font-black italic ${info.color}`}>{info.text}</p>
                    </div>
                  </div>
                  <div className="w-full h-1 bg-white/5 rounded-full mt-2 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(hand.points[8].z || 0) * 100 + 50}%` }}
                      className={`h-full ${info.color.replace('text', 'bg')}`}
                    />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Bottom Left: Data Stream */}
        <div className="absolute bottom-10 left-10 flex flex-col gap-2">
          <div className="text-[8px] font-mono text-white/20 flex flex-col gap-0.5">
            <div>LATENCY: 14MS</div>
            <div>NEURAL_LOAD: 2.4%</div>
            <div>STELLAR_DENSITY: {theme.starCount}</div>
            <div className="text-blue-500/40">ENCRYPTION: AES-256-GCM</div>
          </div>
        </div>
      </div>

      <HandTracker onUpdate={handleHandsUpdate} />

      {/* 3D Hand Markers */}
      <AnimatePresence>
        {hands.map(hand => (
          <motion.div
            key={`marker-${hand.id}`}
            className="fixed pointer-events-none z-20"
            style={{ 
              left: `${hand.points[8].x * 100}%`, 
              top: `${hand.points[8].y * 100}%`,
              transform: `translate(-50%, -50%) scale(${1 - (hand.points[8].z || 0)})`
            }}
          >
            <div className={`w-16 h-16 rounded-full border border-white/10 flex items-center justify-center`}>
              <div className={`w-2 h-2 rounded-full ${getGestureInfo(hand.gesture).color} shadow-[0_0_20px_rgba(255,255,255,0.8)]`} />
              <svg className="absolute inset-0 w-full h-full animate-spin-slow">
                <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" className={getGestureInfo(hand.gesture).color} />
              </svg>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      <style>{`
        @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin-slow 12s linear infinite; }
        .perspective-1000 { perspective: 1000px; }
      `}</style>
    </div>
  );
}
