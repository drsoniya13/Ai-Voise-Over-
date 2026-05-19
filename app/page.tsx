'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  Home, 
  FolderOpen, 
  Layout, 
  Settings, 
  Crown, 
  Search, 
  Play, 
  Pause, 
  Download, 
  Share2, 
  Bookmark, 
  ChevronDown, 
  Sparkles, 
  X, 
  MoreVertical, 
  Plus,
  ArrowRight,
  Music,
  Zap,
  Volume2,
  Trash2,
  Copy,
  CheckCircle2,
  ChevronLeft
} from 'lucide-react';

type Tab = 'home' | 'projects' | 'templates' | 'settings' | 'preview';

interface Project {
  id: string;
  title: string;
  date: string;
  duration: string;
  language: string;
  gender: string;
}

interface Template {
  id: string;
  name: string;
  language: string;
  gender: string;
  tone: string;
}

export default function VoiceGenApp() {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [topic, setTopic] = useState('');
  const [script, setScript] = useState('');
  const [language, setLanguage] = useState('English');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [tone, setTone] = useState('Professional');
  const [speaker, setSpeaker] = useState('James (Corporate)');
  const [format, setFormat] = useState('MP3');
  const [bitrate, setBitrate] = useState('320kbps');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [previewingSpeaker, setPreviewingSpeaker] = useState<string | null>(null);
  const [userApiKey, setUserApiKey] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [showNotification, setShowNotification] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Mock data
  const [projects] = useState<Project[]>([]);

  const [templates] = useState<Template[]>([]);

  useEffect(() => {
    const savedKey = localStorage.getItem('voicegen_api_key');
    if (savedKey) setUserApiKey(savedKey);
  }, []);

  const saveApiKey = (key: string) => {
    setUserApiKey(key);
    localStorage.setItem('voicegen_api_key', key);
  };

  const handlePreviewVoice = async (speakerName: string) => {
    if (previewingSpeaker === speakerName) return;
    
    // Stop existing preview
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }

    setPreviewingSpeaker(speakerName);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (userApiKey) headers['x-gemini-api-key'] = userApiKey;

    const previewText = language === 'Bangla' ? 'হ্যালো, এটি আমার কন্ঠস্বর।' : 
                        language === 'Hindi' ? 'नमस्ते, यह मेरी आवाज़ है।' : 
                        'Hello, this is my voice sample.';

    try {
      const res = await fetch('/api/voice/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          text: previewText, 
          language, 
          gender, 
          tone,
          speaker: speakerName 
        })
      });
      const data = await res.json();
      if (data.audio) {
        const url = `data:audio/wav;base64,${data.audio}`;
        const audio = new Audio(url);
        previewAudioRef.current = audio;
        audio.onended = () => setPreviewingSpeaker(null);
        await audio.play();
      }
    } catch (err) {
      console.error('Preview error:', err);
      setPreviewingSpeaker(null);
    }
  };

  const handleGeneratePreview = async () => {
    if (!topic && !script) return;
    
    setIsGenerating(true);
    setError(null);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (userApiKey) headers['x-gemini-api-key'] = userApiKey;

    try {
      // 1. Generate Script if only topic is provided
      let finalScript = script;
      if (topic && !script) {
        const scriptRes = await fetch('/api/script/generate', {
          method: 'POST',
          headers,
          body: JSON.stringify({ topic, language })
        });
        
        const contentType = scriptRes.headers.get('content-type');
        if (!scriptRes.ok || !contentType || !contentType.includes('application/json')) {
          const text = await scriptRes.text();
          throw new Error(`Script generation failed (${scriptRes.status}): ${text.slice(0, 100)}`);
        }

        const scriptData = await scriptRes.json();
        
        if (scriptData.error) {
          throw new Error(scriptData.error);
        }

        if (scriptData.script) {
          finalScript = scriptData.script;
          setScript(finalScript);
        }
      }

      // 2. Generate Voice
      const voiceRes = await fetch('/api/voice/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ 
          text: finalScript, 
          language, 
          gender, 
          tone,
          speaker
        })
      });

      const contentType = voiceRes.headers.get('content-type');
      if (!voiceRes.ok || !contentType || !contentType.includes('application/json')) {
        const text = await voiceRes.text();
        throw new Error(`Voice generation failed (${voiceRes.status}): ${text.slice(0, 100)}`);
      }

      const voiceData = await voiceRes.json();
      
      if (voiceData.error) {
        throw new Error(voiceData.error);
      }

      if (voiceData.audio) {
        const url = `data:audio/wav;base64,${voiceData.audio}`;
        setAudioUrl(url);
        setActiveTab('preview');
        // Reset audio ref so togglePlay creates a new one for the new URL
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
        }
        setCurrentTime(0);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to generate content. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!audioUrl) return;
    
    const link = document.createElement('a');
    link.href = audioUrl;
    const fileName = `${topic || 'voicegen'}_${bitrate}.${format.toLowerCase()}`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setShowNotification(true);
    setTimeout(() => setShowNotification(false), 3000);
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const togglePlay = () => {
    if (!audioRef.current && audioUrl) {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      audio.onloadedmetadata = () => {
        setDuration(audio.duration);
      };
      
      audio.ontimeupdate = () => {
        setCurrentTime(audio.currentTime);
      };
      
      audio.onended = () => {
        setIsPlaying(false);
        setCurrentTime(0);
      };
    }
    
    if (isPlaying) {
      audioRef.current?.pause();
    } else {
      audioRef.current?.play();
    }
    setIsPlaying(!isPlaying);
  };

  // Views
  const HomeView = () => {
    const getSpeakers = () => {
      if (language === 'Bangla') return ['Sumi (Natural)', 'Tanvir (Professional)', 'Raya (Emotional)'];
      if (language === 'Hindi') return ['Arjun (Bold)', 'Ananya (Soft)', 'Vivek (News)'];
      return ['James (Corporate)', 'Sarah (Friendly)', 'David (Deep)'];
    };

    return (
      <div className="flex flex-col gap-6 p-5 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[300px] bg-primary/20 blur-[120px] rounded-full pointer-events-none -z-10" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex flex-col gap-2 items-center text-center mt-8 mb-4 px-4"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-[0.2em] text-primary mb-2">
            <Sparkles className="w-3 h-3" />
            Empowering Your Content
          </div>
          <h2 id="main-heading" className="text-4xl font-black tracking-tight leading-tight text-white mb-2">
            Write <span className="text-gradient">Topic</span> or <span className="text-gradient">Skip</span>
          </h2>
          <p id="main-subheading" className="text-neutral-400 text-sm max-w-[280px] leading-relaxed">
            AI-powered realistic human voices with natural emotion & tone.
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="relative group lg:mx-8"
        >
          <div className="absolute -inset-0.5 bg-gradient-to-r from-primary to-accent rounded-[2rem] blur opacity-20 group-focus-within:opacity-40 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative glass-card rounded-[2rem] p-7 min-h-[220px] flex flex-col focus-within:ring-2 focus-within:ring-primary/30 transition-all shadow-2xl">
            <textarea 
              value={topic || script}
              onChange={(e) => {
                if (topic || !script) setTopic(e.target.value);
                else setScript(e.target.value);
              }}
              placeholder="What's on your mind? I'll voice it for you..."
              className="w-full flex-1 bg-transparent resize-none outline-none text-lg font-medium leading-relaxed placeholder:text-neutral-600 scrollbar-hide"
            />
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/5">
              <div className="flex gap-2.5">
                <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse" />
                <div className="w-2 h-2 rounded-full bg-accent/40 animate-pulse delay-75" />
                <div className="w-2 h-2 rounded-full bg-white/10" />
              </div>
              <div className="text-[10px] text-neutral-500 font-black uppercase tracking-[0.2em] bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
                {(topic || script).length} / 500
              </div>
            </div>
          </div>
        </motion.div>

        <div className="space-y-4">
          <label className="text-xs font-semibold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-2">
            <div className="w-1 h-3 bg-primary rounded-full" />
            Select Language
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'Bangla', name: 'Bangla', flag: '🇧🇩' },
              { id: 'English', name: 'English', flag: '🇺🇸' },
              { id: 'Hindi', name: 'Hindi', flag: '🇮🇳' },
            ].map((lang) => (
              <button 
                key={lang.id}
                onClick={() => setLanguage(lang.id)}
                className={`flex flex-col items-center justify-center gap-2 py-4 rounded-3xl border transition-all duration-300 ${
                  language === lang.id 
                  ? 'border-primary bg-primary/20 text-white shadow-[0_0_20px_rgba(99,102,241,0.15)]' 
                  : 'border-white/5 bg-white/5 hover:bg-white/10 text-neutral-400'
                }`}
              >
                <span className="text-2xl filter drop-shadow-md">{lang.flag}</span>
                <span className="text-[11px] font-bold tracking-wide uppercase">{lang.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-xs font-semibold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-2">
            <div className="w-1 h-3 bg-accent rounded-full" />
            Select Gender
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={() => setGender('male')}
              className={`group flex items-center justify-center gap-3 py-4 rounded-3xl border transition-all duration-300 ${
                gender === 'male' 
                ? 'border-primary bg-primary/20 text-white shadow-[0_0_20px_rgba(99,102,241,0.15)]' 
                : 'border-white/5 bg-white/5 hover:bg-white/10 text-neutral-400'
              }`}
            >
              <div className={`p-2 rounded-xl transition-colors ${gender === 'male' ? 'bg-primary/30' : 'bg-white/5 group-hover:bg-white/10'}`}>
                <Zap className={`w-4 h-4 ${gender === 'male' ? 'text-primary' : 'text-neutral-500'}`} />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest">Male</span>
            </button>
            <button 
              onClick={() => setGender('female')}
              className={`group flex items-center justify-center gap-3 py-4 rounded-3xl border transition-all duration-300 ${
                  gender === 'female' 
                  ? 'border-accent bg-accent/20 text-white shadow-[0_0_20px_rgba(217,70,239,0.15)]' 
                  : 'border-white/5 bg-white/5 hover:bg-white/10 text-neutral-400'
              }`}
            >
              <div className={`p-2 rounded-xl transition-colors ${gender === 'female' ? 'bg-accent/30' : 'bg-white/5 group-hover:bg-white/10'}`}>
                <Crown className={`w-4 h-4 ${gender === 'female' ? 'text-accent' : 'text-neutral-500'}`} />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest">Female</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-4">
            <label className="text-xs font-semibold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-2">
               <div className="w-1 h-3 bg-white/20 rounded-full" />
               Voice Style
            </label>
            <div className="relative group">
              <select 
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full bg-white/5 border border-white/5 hover:border-white/10 rounded-2xl py-4 px-4 appearance-none outline-none focus:ring-1 focus:ring-primary/50 text-xs font-bold transition-all"
              >
                <option className="bg-surface">Professional</option>
                <option className="bg-surface">Conversational</option>
                <option className="bg-surface">Emotional</option>
                <option className="bg-surface">Dramatic</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-500 pointer-events-none group-hover:text-neutral-300 transition-colors" />
            </div>
          </div>
          <div className="space-y-4">
            <label className="text-xs font-semibold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-2">
               <div className="w-1 h-3 bg-white/20 rounded-full" />
               Human Speaker
            </label>
            <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto pr-1 scrollbar-hide">
               {getSpeakers().map((s) => (
                 <button 
                  key={s}
                  onClick={() => {
                    setSpeaker(s);
                    handlePreviewVoice(s);
                  }}
                  className={`flex items-center justify-between px-4 py-3.5 rounded-2xl border transition-all duration-300 text-[10px] font-bold uppercase tracking-wider ${
                    speaker === s 
                    ? 'border-primary bg-primary/20 text-white shadow-[0_0_15px_rgba(99,102,241,0.1)]' 
                    : 'border-white/5 bg-white/5 text-neutral-500 hover:border-white/10 hover:text-neutral-300'
                  }`}
                 >
                   <span>{s.split(' ')[0]}</span>
                   {previewingSpeaker === s ? (
                     <div className="flex gap-0.5 items-end h-3">
                        <motion.div animate={{ height: ['20%', '100%', '20%'] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-0.5 bg-primary rounded-full"></motion.div>
                        <motion.div animate={{ height: ['20%', '100%', '20%'] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.1 }} className="w-0.5 bg-primary rounded-full"></motion.div>
                        <motion.div animate={{ height: ['20%', '100%', '20%'] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.2 }} className="w-0.5 bg-primary rounded-full"></motion.div>
                     </div>
                   ) : (
                     <Play className={`w-3 h-3 transition-opacity ${speaker === s ? 'opacity-100' : 'opacity-30'}`} />
                   )}
                 </button>
               ))}
            </div>
          </div>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-5 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3"
          >
            <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
              <X className="w-4 h-4 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-red-500 mb-0.5">Error Occurred</p>
              <p className="text-xs text-neutral-400 leading-tight">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="p-1 hover:bg-white/5 rounded-lg transition-colors">
              <X className="w-3.5 h-3.5 text-neutral-600" />
            </button>
          </motion.div>
        )}

        <motion.button 
          whileHover={{ scale: 1.02, translateY: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleGeneratePreview}
          disabled={isGenerating || (!topic && !script)}
          className="group relative primary-gradient w-full py-5 rounded-3xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-3 shadow-2xl shadow-primary/40 active:scale-[0.98] transition-all disabled:opacity-50 overflow-hidden"
        >
          <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out pointer-events-none" />
          {isGenerating ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              <span>Generate Preview</span>
            </>
          )}
        </motion.button>
      </div>
    );
  };

  const ProjectsView = () => (
    <div className="flex flex-col gap-4 p-5 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-bold">Projects</h2>
        <div className="flex gap-2">
           <button className="p-2 bg-surface rounded-lg"><Search className="w-4 h-4" /></button>
           <button className="p-2 bg-surface rounded-lg text-primary"><Plus className="w-4 h-4" /></button>
        </div>
      </div>
      
      {projects.length > 0 ? projects.map((p) => (
        <div key={p.id} className="glass-card rounded-2xl p-4 flex items-center justify-between group hover:border-primary/30 transition-all cursor-pointer">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center text-neutral-400 group-hover:text-primary transition-colors">
               <Music className="w-4 h-4" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h3 className="text-xs font-bold tracking-tight text-neutral-200">{p.title}</h3>
              <div className="flex items-center gap-2">
                <p className="text-[9px] text-neutral-600 font-bold uppercase tracking-widest">{p.date}</p>
                <span className="text-[9px] text-neutral-800">•</span>
                <span className="text-[9px] font-mono text-neutral-600">{p.duration}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
             <button className="p-2 text-neutral-500 hover:text-primary transition-colors hover:bg-primary/5 rounded-xl"><Play className="w-3.5 h-3.5 fill-current" /></button>
             <button className="p-2 text-neutral-600 hover:text-white transition-colors"><MoreVertical className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      )) : (
        <div className="flex flex-col items-center justify-center py-20 opacity-30">
          <Music className="w-12 h-12 mb-4" />
          <p className="text-xs font-bold uppercase tracking-widest">No Projects Found</p>
        </div>
      )}
    </div>
  );

  const TemplatesView = () => (
    <div className="flex flex-col gap-4 p-5 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-bold">Templates</h2>
        <button className="flex items-center gap-2 py-2 px-4 bg-primary rounded-xl text-xs font-bold">
           <Plus className="w-3 h-3" /> New Template
        </button>
      </div>

      {templates.length > 0 ? templates.map((t) => (
        <div key={t.id} className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
               <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">{t.name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] text-neutral-500 uppercase tracking-widest">{t.language}</span>
                <span className="text-[10px] text-neutral-500">•</span>
                <span className="text-[10px] text-neutral-500 uppercase tracking-widest">{t.gender}</span>
              </div>
            </div>
          </div>
          <button className="p-2 text-neutral-500"><MoreVertical className="w-4 h-4" /></button>
        </div>
      )) : (
        <div className="flex flex-col items-center justify-center py-20 opacity-30">
          <Layout className="w-12 h-12 mb-4" />
          <p className="text-xs font-bold uppercase tracking-widest">No Templates Found</p>
        </div>
      )}
    </div>
  );

  const SettingsView = () => (
    <div className="flex flex-col gap-6 p-5 h-full overflow-y-auto">
      <h2 className="text-lg font-bold mb-2">Settings</h2>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-[9px] font-black text-neutral-500 uppercase tracking-[0.3em]">Gemini API Setup</label>
          <span className="text-[9px] text-primary/60 font-bold uppercase tracking-wider cursor-pointer hover:text-primary hover:underline">How to get API Key?</span>
        </div>
        <div className="glass-card rounded-2xl p-4 space-y-4">
           <div className="flex items-center gap-2">
              <input type="radio" checked readOnly className="accent-primary" />
              <label className="text-sm">Manual API Key Entry</label>
           </div>
           <div className="relative">
              <input 
                type="password" 
                value={userApiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                placeholder="Enter API Key here..."
                className="w-full bg-background border border-border-subtle rounded-xl py-3 px-4 text-xs outline-none focus:border-primary"
              />
              <button className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-600"><Layout className="w-4 h-4" /></button>
           </div>
        </div>
      </div>

      <div className="space-y-4">
        <label className="text-[9px] font-black text-neutral-500 uppercase tracking-[0.3em]">Audio Settings</label>
        <div className="glass-card rounded-2xl p-4 space-y-4">
           <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-300">Format</span>
              <select 
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="bg-transparent text-xs text-primary font-bold outline-none cursor-pointer"
              >
                 <option>MP3</option>
                 <option>WAV</option>
                 <option>AAC</option>
                 <option>FLAC</option>
                 <option>OGG</option>
                 <option>OPUS</option>
              </select>
           </div>
           <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-300">Bitrate</span>
              <select 
                value={bitrate}
                onChange={(e) => setBitrate(e.target.value)}
                className="bg-transparent text-xs text-primary font-bold outline-none cursor-pointer"
              >
                 <option value="64kbps">64 kbps (Low)</option>
                 <option value="128kbps">128 kbps (Standard)</option>
                 <option value="192kbps">192 kbps (Medium)</option>
                 <option value="256kbps">256 kbps (High)</option>
                 <option value="320kbps">320 kbps (Ultra)</option>
                 <option value="lossless">Lossless (FLAC/WAV)</option>
              </select>
           </div>
        </div>
      </div>

      <div className="space-y-4">
        <label className="text-[9px] font-black text-neutral-500 uppercase tracking-[0.3em]">Extra Settings</label>
        <div className="glass-card rounded-2xl p-4 space-y-4">
           <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-300">Background Music</span>
              <div className="w-10 h-6 bg-primary rounded-full p-1 flex justify-end">
                <div className="w-4 h-4 bg-white rounded-full"></div>
              </div>
           </div>
           <div className="space-y-2">
             <div className="flex justify-between text-[10px] text-neutral-500 uppercase font-bold">
               <span>Speed</span>
               <span>1.0x</span>
             </div>
             <div className="h-1 bg-border-subtle rounded-full overflow-hidden">
               <div className="h-full w-1/2 bg-primary"></div>
             </div>
           </div>
        </div>
      </div>
    </div>
  );

  const PreviewView = () => {
    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
    const visibleChars = duration > 0 && script ? Math.floor((currentTime / duration) * script.length) : 0;
    const visibleScript = script ? script.slice(0, visibleChars) : '';

    return (
      <div className="flex flex-col h-full bg-[#010411] overflow-hidden">
        <div className="flex items-center justify-between p-5 mt-4">
          <button onClick={() => setActiveTab('home')} className="p-2 transition-colors hover:text-primary"><ChevronLeft className="w-6 h-6" /></button>
          <h2 className="text-lg font-black tracking-tight uppercase">Preview</h2>
          <div className="w-10"></div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-start px-8 gap-6 overflow-y-auto pt-4 pb-10 scrollbar-hide">
          <div className="relative w-48 h-48 flex items-center justify-center shrink-0">
             <div className={`absolute inset-0 rounded-full border-2 border-primary/20 ${isPlaying ? 'animate-ping' : ''}`}></div>
             <div className="absolute inset-4 rounded-full border border-primary/30"></div>
             <div className="absolute inset-0 primary-gradient opacity-10 rounded-full blur-3xl"></div>
             <div className="relative w-40 h-40 rounded-full bg-surface-lighter flex items-center justify-center shadow-2xl border border-white/5 overflow-hidden">
                <div className="flex items-end gap-1.5 h-12">
                   {[0.3, 0.6, 1, 0.4, 0.8, 0.5, 0.9, 0.6, 0.3].map((h, i) => (
                      <motion.div 
                        key={i}
                        initial={{ scaleY: 0.2 }}
                        animate={{ scaleY: isPlaying ? [0.2, h, 0.2] : 0.2 }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.1, ease: 'easeInOut' }}
                        className="w-1.5 bg-primary rounded-full shadow-[0_0_8px_#6366F1]"
                        style={{ height: '100%' }}
                      />
                   ))}
                </div>
             </div>
          </div>

          <div className="text-center space-y-4 shrink-0">
             <div className="text-[9px] text-neutral-600 font-bold uppercase tracking-[0.4em]">Current Session</div>
             <h3 className="text-lg font-black leading-tight tracking-tight px-4">{topic || 'History of Independence War'}</h3>
             <div className="flex items-center justify-center gap-3">
                <span className="text-[9px] font-black uppercase tracking-widest text-primary/80 bg-primary/5 px-2 py-1 rounded-md border border-primary/10">{language}</span>
                <span className="text-[9px] font-black uppercase tracking-widest text-accent/80 bg-accent/5 px-2 py-1 rounded-md border border-accent/10">{gender}</span>
                <span className="text-[9px] font-black uppercase tracking-widest text-neutral-500 bg-white/5 px-2 py-1 rounded-md border border-white/10">{tone.split(' ')[0]}</span>
             </div>
          </div>

          <div className="w-full space-y-4 mt-2">
            <div className="glass-card rounded-[2rem] p-6 relative min-h-[160px] border-white/5 bg-white/5 shadow-inner">
               <div className="absolute top-4 left-6 flex gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                  <div className="w-1.5 h-1.5 rounded-full bg-accent/40" />
                  <div className="w-1.5 h-1.5 rounded-full bg-white/10" />
               </div>
               <div className="mt-4 text-sm font-medium leading-relaxed text-neutral-300 italic selection:bg-primary/20">
                  {visibleScript}
                  {isPlaying && <span className="inline-block w-1.5 h-4 ml-0.5 bg-primary animate-pulse align-middle" />}
                  {script && visibleScript.length < script.length && !isPlaying && (
                    <span className="text-neutral-600"> ...</span>
                  )}
                  {!script && <span className="text-neutral-600 opacity-30">Waiting for transcription...</span>}
               </div>
            </div>

            <div className="space-y-3 px-2">
              <div className="h-1 bg-white/5 rounded-full overflow-hidden relative">
                 <div 
                   style={{ width: `${progress}%` }}
                   className="h-full bg-primary shadow-[0_0_15px_#6366F1] transition-all duration-150 ease-linear"
                 />
              </div>
              <div className="flex justify-between text-[10px] font-black font-mono text-neutral-600 uppercase tracking-widest">
                 <span>{formatTime(currentTime)}</span>
                 <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-10 shrink-0 mt-4">
             <button className="p-3 text-neutral-600 hover:text-primary transition-all active:scale-90"><ChevronLeft className="w-6 h-6" /></button>
             <button 
               onClick={togglePlay}
               className="group relative w-20 h-20 rounded-full bg-white text-black flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.2)] active:scale-95 transition-all overflow-hidden"
             >
                <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                {isPlaying ? <Pause className="w-8 h-8 relative z-10" /> : <Play className="w-8 h-8 ml-1 fill-current relative z-10" />}
             </button>
             <button className="p-3 text-neutral-600 hover:text-primary transition-all active:scale-90"><ArrowRight className="w-6 h-6" /></button>
          </div>
        </div>

        <div className="p-5 flex gap-3 bg-[#010411] border-t border-white/5">
           <button onClick={handleDownload} className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-2 border border-white/5 transition-all active:scale-[0.98]">
              <Download className="w-3.5 h-3.5 text-primary" /> Download
           </button>
           <button className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-2 border border-white/5 transition-all">
              <Share2 className="w-3.5 h-3.5 text-accent" /> Share
           </button>
           <button className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-2 border border-white/5 transition-all">
              <Bookmark className="w-3.5 h-3.5 text-neutral-500" /> Save
           </button>
        </div>

        <div className="p-5 pt-0 mb-4 flex gap-2 bg-[#010411]">
          <div className="relative flex-1">
            <select 
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 appearance-none outline-none focus:border-primary text-[10px] font-bold uppercase tracking-widest text-neutral-400"
            >
              <option className="bg-surface">MP3</option>
              <option className="bg-surface">WAV</option>
              <option className="bg-surface">AAC</option>
              <option className="bg-surface">FLAC</option>
              <option className="bg-surface">OGG</option>
              <option className="bg-surface">OPUS</option>
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-3 h-3 text-neutral-600 pointer-events-none" />
          </div>
          <div className="relative flex-1">
            <select 
              value={bitrate}
              onChange={(e) => setBitrate(e.target.value)}
              className="w-full bg-white/5 border border-white/5 rounded-xl py-3 px-4 appearance-none outline-none focus:border-primary text-[10px] font-bold uppercase tracking-widest text-neutral-400"
            >
              <option className="bg-surface" value="64kbps">64kbps</option>
              <option className="bg-surface" value="128kbps">128kbps</option>
              <option className="bg-surface" value="192kbps">192kbps</option>
              <option className="bg-surface" value="256kbps">256kbps</option>
              <option className="bg-surface" value="320kbps">320kbps</option>
              <option className="bg-surface" value="lossless">Lossless</option>
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-3 h-3 text-neutral-600 pointer-events-none" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[440px] mx-auto h-screen bg-[#010411] text-white flex flex-col shadow-2xl relative overflow-hidden selection:bg-primary/30">
      {/* Global Background Glow */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 blur-[120px] rounded-full pointer-events-none z-0" />

      {/* Top Bar (Only for specific views) */}
      {activeTab !== 'preview' && (
        <header className="flex items-center justify-between p-5 pt-6">
          <div className="flex items-center gap-2">
            <div className="primary-gradient p-1.5 rounded-lg">
              <Mic className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-xl font-extrabold tracking-tight italic">VoiceGen</h1>
            <Crown className="w-4 h-4 text-[#FFD700] ml-1" />
          </div>
          <button className="p-1 hover:bg-white/10 rounded-full transition-colors font-bold text-xs flex items-center gap-1 bg-surface-lighter px-3 py-1.5 border border-white/5">
            <Zap className="w-3 h-3 text-primary" /> FREE
          </button>
        </header>
      )}

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto mb-20 scroll-smooth">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {activeTab === 'home' && <HomeView />}
            {activeTab === 'projects' && <ProjectsView />}
            {activeTab === 'templates' && <TemplatesView />}
            {activeTab === 'settings' && <SettingsView />}
            {activeTab === 'preview' && <PreviewView />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Nav */}
      {activeTab !== 'preview' && (
        <nav className="fixed bottom-0 left-0 right-0 max-w-[440px] mx-auto bg-surface/80 backdrop-blur-3xl h-20 border-t border-border-subtle flex items-center justify-around px-2 z-40">
          <button onClick={() => setActiveTab('home')} className={`flex flex-col items-center gap-1.5 transition-all relative ${activeTab === 'home' ? 'tab-active' : 'text-neutral-500'}`}>
            <Home className="w-5 h-5" />
            <span className="text-[9px] font-black uppercase tracking-widest">Home</span>
          </button>
          <button onClick={() => setActiveTab('projects')} className={`flex flex-col items-center gap-1.5 transition-all relative ${activeTab === 'projects' ? 'tab-active' : 'text-neutral-500'}`}>
            <FolderOpen className="w-5 h-5" />
            <span className="text-[9px] font-black uppercase tracking-widest">Projects</span>
          </button>
          
          <div className="relative -top-6">
            <div className="absolute inset-0 bg-primary blur-2xl opacity-40 rounded-full"></div>
            <button 
              onClick={() => {
                if (topic || script) handleGeneratePreview();
                else setActiveTab('home');
              }}
              className="relative w-14 h-14 primary-gradient rounded-full flex items-center justify-center shadow-2xl shadow-primary/40 active:scale-90 transition-transform"
            >
              <Mic className="w-6 h-6 text-white" />
            </button>
          </div>

          <button onClick={() => setActiveTab('templates')} className={`flex flex-col items-center gap-1.5 transition-all relative ${activeTab === 'templates' ? 'tab-active' : 'text-neutral-500'}`}>
            <Layout className="w-5 h-5" />
            <span className="text-[9px] font-black uppercase tracking-widest">Templates</span>
          </button>
          <button onClick={() => setActiveTab('settings')} className={`flex flex-col items-center gap-1.5 transition-all relative ${activeTab === 'settings' ? 'tab-active' : 'text-neutral-500'}`}>
            <Settings className="w-5 h-5" />
            <span className="text-[9px] font-black uppercase tracking-widest">Settings</span>
          </button>
        </nav>
      )}

      {/* Notification Toast */}
      <AnimatePresence>
        {showNotification && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="absolute bottom-24 left-5 right-5 z-50 px-2"
          >
            <div className="primary-gradient text-white rounded-2xl p-4 shadow-2xl flex items-center justify-between border border-white/20">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-sm font-bold">Download successful!</span>
              </div>
              <button onClick={() => setShowNotification(false)} className="p-1 hover:bg-black/10 rounded-full"><X className="w-4 h-4" /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
