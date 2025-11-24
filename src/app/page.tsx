'use client';

import { useState, useEffect, useMemo } from 'react';
import GlobeScene from '../components/GlobeScene';
import { INITIAL_LINKS, LinkData, NODES, Provider } from '../utils/data';
import { AreaChart, Area, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { Activity, Server, Zap, Filter, Layers, Sun, Moon, Flame, Download } from 'lucide-react';
import { Orbitron, Inter } from 'next/font/google';

const orbitron = Orbitron({ subsets: ['latin'], weight: ['400', '700'] });
const inter = Inter({ subsets: ['latin'] });

const fluctuate = (val: number) => Math.max(5, Math.floor(val + (Math.random() - 0.5) * 20));

export default function LatencyDashboard() {
  const [links, setLinks] = useState<LinkData[]>(INITIAL_LINKS);
  const [history, setHistory] = useState<{ time: string; latency: number }[]>([]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  
  // --- NEW STATES FOR BONUS FEATURES ---
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [heatmapMode, setHeatmapMode] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Provider | 'ALL'>('ALL');
  const [showRegions, setShowRegions] = useState(true);

  // --- LOGIC ---
  const filteredNodes = useMemo(() => {
    return NODES.filter(node => {
      if (!showRegions && node.type === 'Region') return false;
      if (selectedProvider !== 'ALL' && node.provider !== selectedProvider) return false;
      return true;
    });
  }, [selectedProvider, showRegions]);

  const filteredLinks = useMemo(() => {
    const activeIds = new Set(filteredNodes.map(n => n.id));
    return links.filter(link => activeIds.has(link.source) && activeIds.has(link.target));
  }, [links, filteredNodes]);

  useEffect(() => {
    const interval = setInterval(() => {
      setLinks((currentLinks) => 
        currentLinks.map((link) => {
          const newLatency = fluctuate(link.latency);
          return { ...link, latency: newLatency, status: newLatency > 150 ? 'critical' : newLatency > 100 ? 'warning' : 'normal' };
        })
      );
      const avgLatency = links.reduce((acc, cur) => acc + cur.latency, 0) / links.length;
      setHistory((prev) => {
        const newHistory = [...prev, { time: new Date().toLocaleTimeString(), latency: Math.floor(avgLatency) }];
        return newHistory.slice(-30);
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [links]);

  // --- EXPORT FUNCTION ---
  const handleExport = () => {
    const headers = "Time,Global_Average_Latency_ms\n";
    const csvContent = history.map(row => `${row.time},${row.latency}`).join("\n");
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "latency_report.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- DYNAMIC STYLES ---
  const isDark = theme === 'dark';
  const panelClass = isDark 
    ? "bg-slate-900/80 backdrop-blur-xl border border-white/10 shadow-2xl" 
    : "bg-white/80 backdrop-blur-xl border border-slate-200 shadow-xl";
  const panelText = isDark ? "text-gray-300" : "text-slate-600";

  return (
    <main className={`relative w-full h-screen overflow-hidden ${inter.className} transition-colors duration-500`}>
      
      {/* 3D SCENE */}
      <GlobeScene links={filteredLinks} onNodeClick={setSelectedNode} theme={theme} heatmapMode={heatmapMode} />

      {/* HEADER */}
      <header className="absolute top-0 left-0 z-10 p-8 pointer-events-none select-none flex justify-between w-full pr-8">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border animate-pulse ${isDark ? 'bg-blue-500/20 border-blue-500/50' : 'bg-blue-600 text-white border-blue-700'}`}>
             <Zap className="w-6 h-6" />
          </div>
          <div>
            <h1 className={`${orbitron.className} text-4xl font-bold tracking-wider ${isDark ? 'text-white' : 'text-slate-900'}`}>
              NEXUS <span className={isDark ? "text-white/50" : "text-slate-400"}>VISUALIZER</span>
            </h1>
            <p className={`${isDark ? "text-blue-200/60" : "text-blue-600"} text-xs tracking-[0.2em] uppercase font-bold`}>Global Infrastructure Telemetry</p>
          </div>
        </div>

        {/* TOOLBAR */}
        <div className="pointer-events-auto flex gap-2">
             <button onClick={() => setTheme(isDark ? 'light' : 'dark')} className={`${panelClass} p-3 rounded-full hover:scale-105 transition-transform`}>
                {isDark ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
             </button>
             <button onClick={handleExport} className={`${panelClass} p-3 rounded-full hover:scale-105 transition-transform`} title="Export CSV">
                <Download className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
             </button>
        </div>
      </header>

      {/* --- LEFT COLUMN (Telemetry + Chart) --- */}
      <div className="absolute left-8 top-28 w-80 z-10 flex flex-col gap-4 pointer-events-none">
        
        {/* 1. LIVE UPLINKS PANEL */}
        <div className={`${panelClass} p-0 pointer-events-auto rounded-2xl overflow-hidden`}>
          <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'bg-white/5 border-white/5' : 'bg-slate-100 border-slate-200'}`}>
             <h2 className={`text-xs font-bold tracking-widest uppercase flex items-center gap-2 ${isDark ? 'text-blue-300' : 'text-blue-600'}`}>
               <Server className="w-3 h-3" /> Live Uplinks
             </h2>
             <span className="text-[10px] text-green-500 font-mono font-bold animate-pulse">● LIVE</span>
          </div>
          {/* Height limited to make room for chart below */}
          <div className="h-[220px] overflow-y-auto p-2 scrollbar-thin">
            {filteredLinks.map((link, i) => (
              <div key={i} className={`flex justify-between items-center text-xs border-b p-3 rounded-lg transition-all ${isDark ? 'border-white/5 hover:bg-white/5' : 'border-slate-100 hover:bg-slate-50'}`}>
                <div className="flex flex-col">
                  <span className={`font-mono mb-0.5 font-bold ${isDark ? 'text-gray-300' : 'text-slate-700'}`}>{link.source.toUpperCase()}</span>
                  <span className="text-gray-500 text-[10px]">via {link.target}</span>
                </div>
                <div className={`font-mono font-bold px-2 py-1 rounded ${
                    link.status === 'critical' ? 'bg-red-500/20 text-red-500' : 
                    link.status === 'warning' ? 'bg-yellow-500/20 text-yellow-600' : 
                    'bg-green-500/20 text-green-600'
                }`}>
                  {link.latency} ms
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. NETWORK HISTORY CHART (Moved Here!) */}
        <div className={`${panelClass} p-5 pointer-events-auto rounded-2xl h-56`}>
          <h2 className={`text-xs font-bold mb-4 tracking-widest uppercase flex items-center gap-2 ${isDark ? 'text-blue-300' : 'text-blue-600'}`}>
            <Activity className="w-3 h-3" /> Network History
          </h2>
          <div className="w-full h-32">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} vertical={false} />
                <YAxis domain={[0, 200]} hide />
                <Tooltip 
                  contentStyle={{backgroundColor: isDark ? '#0f172a' : '#fff', borderColor: isDark ? '#333' : '#ddd', borderRadius: '8px', fontSize: '12px'}} 
                />
                <Area type="monotone" dataKey="latency" stroke="#3b82f6" strokeWidth={2} fill="url(#colorLatency)" isAnimationActive={true} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* --- RIGHT COLUMN (Legend + Filters) --- */}
      <div className="absolute top-28 right-8 z-10 flex flex-col gap-4 w-72 pointer-events-none">
        
        {/* LEGEND */}
        <div className={`${panelClass} p-5 rounded-2xl pointer-events-auto`}>
           <div className={`flex items-center gap-2 text-xs font-bold mb-4 tracking-widest uppercase ${isDark ? 'text-blue-300' : 'text-blue-600'}`}>
              <Layers className="w-3 h-3" /> Topology Map
           </div>
           <div className={`space-y-3 text-xs font-medium ${panelText}`}>
               <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cyan-400"></span> Exchange</span>
                  <span>L1</span>
               </div>
               <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-purple-500"></span> Region</span>
                  <span>L2</span>
               </div>
           </div>
        </div>

        {/* CONTROLS */}
        <div className={`${panelClass} p-5 rounded-2xl pointer-events-auto`}>
          <h3 className={`text-xs font-bold mb-4 tracking-widest uppercase flex items-center gap-2 ${isDark ? 'text-blue-300' : 'text-blue-600'}`}>
              <Filter className="w-3 h-3"/> Configuration
          </h3>
          <div className="space-y-4">
              {/* HEATMAP TOGGLE */}
              <div 
                onClick={() => setHeatmapMode(!heatmapMode)} 
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${heatmapMode ? 'bg-orange-500/20 border-orange-500 text-orange-500' : 'bg-transparent border-transparent hover:bg-gray-500/10'}`}
              >
                  <span className={`text-sm font-bold flex items-center gap-2 ${isDark ? 'text-gray-200' : 'text-slate-800'}`}>
                    <Flame className={`w-4 h-4 ${heatmapMode ? 'text-orange-500' : 'text-gray-400'}`} /> Heatmap Mode
                  </span>
                  <div className={`w-3 h-3 rounded-full ${heatmapMode ? 'bg-orange-500 shadow-[0_0_8px_orange]' : 'bg-gray-600'}`} />
              </div>

              <hr className={isDark ? "border-white/10" : "border-slate-200"} />

              <div>
                  <label className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-2 block">Provider Filter</label>
                  <select 
                      className={`w-full rounded-lg p-3 text-sm focus:outline-none border ${isDark ? 'bg-black/40 border-white/10 text-blue-100' : 'bg-slate-100 border-slate-300 text-slate-800'}`}
                      value={selectedProvider}
                      onChange={(e) => setSelectedProvider(e.target.value as any)}
                  >
                      <option value="ALL">All Networks</option>
                      <option value="AWS">Amazon AWS</option>
                      <option value="GCP">Google Cloud</option>
                      <option value="Azure">Microsoft Azure</option>
                  </select>
              </div>
              
              <div className={`flex items-center justify-between p-2 rounded border ${isDark ? 'bg-white/5 border-white/5' : 'bg-slate-100 border-slate-200'}`}>
                <label className={`text-sm ${isDark ? 'text-gray-300' : 'text-slate-600'}`}>Show Regions</label>
                <input 
                    type="checkbox" 
                    checked={showRegions}
                    onChange={(e) => setShowRegions(e.target.checked)}
                    className="w-4 h-4 accent-blue-500"
                    suppressHydrationWarning={true}
                />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}