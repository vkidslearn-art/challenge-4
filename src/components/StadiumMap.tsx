import React from 'react';
import { motion } from 'motion/react';
import { GateInfo, CrowdHeatmapPoint } from '../types.js';

interface StadiumMapProps {
  gates: GateInfo[];
  crowdHeatmap: CrowdHeatmapPoint[];
  selectedZone: string | null;
  onSelectZone: (zone: string) => void;
}

// Coordinates for gates on a 500x500 map grid
const gateCoords: Record<string, { x: number; y: number }> = {
  '1': { x: 50, y: 15 },  // Gate A (North)
  '2': { x: 75, y: 25 },  // Gate B (NE)
  '3': { x: 88, y: 50 },  // Gate C (East)
  '4': { x: 50, y: 85 },  // Gate D (South)
  '5': { x: 25, y: 75 },  // Gate E (SW)
  '6': { x: 12, y: 50 },  // Gate F (West)
  '7': { x: 25, y: 25 },  // Gate G (VIP)
};

export default function StadiumMap({ gates, crowdHeatmap, selectedZone, onSelectZone }: StadiumMapProps) {
  return (
    <div id="stadium-map-container" className="relative w-full aspect-square max-w-[480px] mx-auto bg-slate-950 rounded-2xl border border-slate-800 p-6 overflow-hidden" role="region" aria-label="Interactive Stadium Heatmap and Gate Map">
      {/* Background Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:24px_24px] opacity-20" />
      
      {/* Compass / Orientation */}
      <div className="absolute top-3 left-3 text-[10px] font-mono text-slate-500 flex flex-col items-center">
        <span>▲ NORTH</span>
        <span className="text-[8px] text-violet-500">METLIFE STADIUM</span>
      </div>

      <div className="absolute bottom-3 right-3 text-[10px] font-mono text-slate-500 flex items-center gap-2 bg-slate-900/80 px-2 py-1 rounded border border-slate-800">
        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span>LIVE HEATMAP</span>
      </div>

      {/* Stadium Structure Outer Bowl */}
      <div className="absolute inset-12 rounded-[100px] border-4 border-slate-800 bg-slate-900/40 flex items-center justify-center">
        
        {/* Mid Tier Bowl */}
        <div className="w-[85%] h-[85%] rounded-[80px] border-2 border-dashed border-slate-700/60 bg-slate-900/50 flex items-center justify-center">
          
          {/* Lower Tier Bowl */}
          <div className="w-[75%] h-[75%] rounded-[60px] border border-slate-600 bg-slate-950 flex items-center justify-center">
            
            {/* The Pitch (Green Field) */}
            <div className="w-[50%] h-[65%] rounded bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-center relative overflow-hidden">
              {/* Field markings */}
              <div className="absolute inset-y-0 left-1/2 w-[1px] bg-emerald-500/20" />
              <div className="w-12 h-12 rounded-full border border-emerald-500/20 flex items-center justify-center" />
              <div className="absolute left-0 top-1/4 bottom-1/4 w-4 border-r border-t border-b border-emerald-500/20" />
              <div className="absolute right-0 top-1/4 bottom-1/4 w-4 border-l border-t border-b border-emerald-500/20" />
              <span className="text-[8px] font-mono text-emerald-400/40 tracking-widest uppercase font-bold rotate-[-45deg] select-none">
                FIFA 2026
              </span>
            </div>
            
          </div>
        </div>
      </div>

      {/* Heatmap Blobs (Glowing overlays) */}
      {crowdHeatmap.map((point) => {
        // Map points to SVG percentages
        const intensity = point.density; // 0 - 100
        const radius = intensity * 0.45 + 15; // sizes from 15 to 60px
        const color = intensity > 85 ? 'rgba(239, 68, 68, 0.4)' : intensity > 60 ? 'rgba(245, 158, 11, 0.35)' : 'rgba(16, 185, 129, 0.2)';
        const glowColor = intensity > 85 ? 'shadow-red-500/40' : intensity > 60 ? 'shadow-amber-500/40' : 'shadow-emerald-500/40';

        const handleKeyDown = (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectZone(point.zone);
          }
        };

        return (
          <motion.div
            key={point.id}
            id={`heatmap-blob-${point.id}`}
            role="button"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            aria-label={`${point.zone}: ${point.density}% crowd density. Trend is ${point.trend}. Click to focus this zone.`}
            className={`absolute rounded-full filter blur-xl cursor-pointer focus:ring-2 focus:ring-violet-500 focus:outline-none outline-none ${glowColor}`}
            style={{
              left: `${point.x}%`,
              top: `${point.y}%`,
              width: `${radius}px`,
              height: `${radius}px`,
              transform: 'translate(-50%, -50%)',
              backgroundColor: color,
            }}
            animate={{
              scale: [1, 1.15, 1],
              opacity: [0.6, 0.85, 0.6],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            onClick={() => onSelectZone(point.zone)}
            title={`${point.zone}: ${point.density}% Density`}
          />
        );
      })}

      {/* Gate Markers */}
      {gates.map((gate) => {
        const coords = gateCoords[gate.id];
        if (!coords) return null;

        const isSelected = selectedZone?.toLowerCase().includes(gate.name.toLowerCase().split(' ')[0]);

        let statusColor = 'bg-emerald-500';
        let statusBorder = 'border-emerald-400';
        if (gate.status === 'RESTRICTED') {
          statusColor = 'bg-amber-500';
          statusBorder = 'border-amber-400';
        } else if (gate.status === 'CLOSED') {
          statusColor = 'bg-red-500';
          statusBorder = 'border-red-400';
        }

        return (
          <motion.div
            key={gate.id}
            id={`gate-marker-${gate.id}`}
            className="absolute z-10"
            style={{
              left: `${coords.x}%`,
              top: `${coords.y}%`,
              transform: 'translate(-50%, -50%)'
            }}
            whileHover={{ scale: 1.2 }}
          >
            <button
              id={`gate-btn-${gate.id}`}
              onClick={() => onSelectZone(gate.name)}
              aria-label={`Select ${gate.name}. Live flow rate is ${gate.flowRate} people per minute, status is ${gate.status}, congestion level is ${gate.congestionLevel}.`}
              className={`flex items-center justify-center w-8 h-8 rounded-full bg-slate-900 border-2 focus:ring-2 focus:ring-violet-500 focus:outline-none outline-none ${
                isSelected ? 'border-violet-500 ring-2 ring-violet-500/50' : 'border-slate-700'
              } shadow-lg relative group transition-colors`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${statusColor} ${statusBorder} border animate-pulse`} />
              
              {/* Tooltip */}
              <div className="absolute bottom-full mb-2 hidden group-hover:flex group-focus:flex flex-col items-center pointer-events-none z-20">
                <div className="bg-slate-950 text-slate-100 text-[10px] font-mono px-2 py-1 rounded border border-slate-800 shadow-xl whitespace-nowrap">
                  <p className="font-bold">{gate.name}</p>
                  <p className="text-slate-400">Flow: {gate.flowRate}/min</p>
                  <p className="text-slate-400">Status: {gate.status}</p>
                </div>
                <div className="w-2 h-2 bg-slate-950 border-r border-b border-slate-800 rotate-45 -mt-1" />
              </div>
            </button>
          </motion.div>
        );
      })}

      {/* Grid Zone Labels */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-slate-900/60 backdrop-blur-sm px-2 py-0.5 rounded text-[8px] font-mono text-slate-400 pointer-events-none border border-slate-800/40">
        ZONE NORTH
      </div>
      <div className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-slate-900/60 backdrop-blur-sm px-2 py-0.5 rounded text-[8px] font-mono text-slate-400 pointer-events-none border border-slate-800/40">
        ZONE SOUTH
      </div>
      <div className="absolute right-12 top-1/2 -translate-y-1/2 bg-slate-900/60 backdrop-blur-sm px-2 py-0.5 rounded text-[8px] font-mono text-slate-400 pointer-events-none border border-slate-800/40">
        ZONE EAST
      </div>
      <div className="absolute left-12 top-1/2 -translate-y-1/2 bg-slate-900/60 backdrop-blur-sm px-2 py-0.5 rounded text-[8px] font-mono text-slate-400 pointer-events-none border border-slate-800/40">
        ZONE WEST
      </div>
    </div>
  );
}
