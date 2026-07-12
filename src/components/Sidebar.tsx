import React from 'react';
import { 
  Compass, 
  ShieldAlert, 
  Users, 
  Accessibility, 
  Leaf, 
  Building2,
  CalendarCheck
} from 'lucide-react';
import { UserRole } from '../types.js';

interface SidebarProps {
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  activeAlertCount: number;
}

const roles = [
  {
    id: 'fan' as UserRole,
    label: 'Lumina Fan Concierge',
    description: 'Fan-facing wayfinding & info',
    icon: Compass,
    color: 'text-violet-400 group-hover:text-violet-300',
    activeBg: 'bg-violet-950/40 border-violet-500/50 text-violet-100 ring-2 ring-violet-500/30',
  },
  {
    id: 'operator' as UserRole,
    label: 'Command Center',
    description: 'Operations & decision support',
    icon: Building2,
    color: 'text-blue-400 group-hover:text-blue-300',
    activeBg: 'bg-blue-950/40 border-blue-500/50 text-blue-100 ring-2 ring-blue-500/30',
  },
  {
    id: 'accessibility' as UserRole,
    label: 'Accessibility Companion',
    description: 'Barrier detection & routing',
    icon: Accessibility,
    color: 'text-pink-400 group-hover:text-pink-300',
    activeBg: 'bg-pink-950/40 border-pink-500/50 text-pink-100 ring-2 ring-pink-500/30',
  },
  {
    id: 'sustainability' as UserRole,
    label: 'Sustainability Advisor',
    description: 'Eco-analytics & compliance',
    icon: Leaf,
    color: 'text-emerald-400 group-hover:text-emerald-300',
    activeBg: 'bg-emerald-950/40 border-emerald-500/50 text-emerald-100 ring-2 ring-emerald-500/30',
  },
  {
    id: 'safety' as UserRole,
    label: 'Safety & Dispatch',
    description: 'Crowd safety & emergency',
    icon: ShieldAlert,
    color: 'text-red-400 group-hover:text-red-300',
    activeBg: 'bg-red-950/40 border-red-500/50 text-red-100 ring-2 ring-red-500/30',
  },
];

export default function Sidebar({ currentRole, onChangeRole, activeAlertCount }: SidebarProps) {
  return (
    <div id="lumina-sidebar" className="flex flex-col h-full bg-slate-950 border-r border-slate-800 p-4 w-full md:w-80 select-none">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-2 py-4 border-b border-slate-800/80 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-emerald-500 p-[2px] flex items-center justify-center shadow-lg shadow-violet-500/10">
          <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center font-bold text-lg text-slate-100 tracking-wider">
            L
          </div>
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-extrabold tracking-tight text-xl text-slate-100 font-sans">
              LUMINA
            </span>
            <span className="text-[9px] font-bold bg-violet-500/20 text-violet-300 border border-violet-500/30 px-1.5 py-0.5 rounded uppercase tracking-wider font-mono">
              v2.6
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">
            FIFA WORLD CUP 2026
          </span>
        </div>
      </div>

      {/* Role Navigation */}
      <nav aria-label="Experience Node Navigator" className="flex-1 flex flex-col gap-2">
        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold px-2 mb-2 block">
          Select Experience Node
        </span>
        
        {roles.map((r) => {
          const Icon = r.icon;
          const isActive = currentRole === r.id;

          return (
            <button
              key={r.id}
              id={`role-btn-${r.id}`}
              onClick={() => onChangeRole(r.id)}
              aria-pressed={isActive}
              aria-label={`${r.label}: ${r.description}`}
              className={`group flex items-start gap-3 p-3 rounded-xl border text-left transition-all focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none outline-none ${
                isActive 
                  ? r.activeBg 
                  : 'bg-slate-900/40 border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200'
              }`}
            >
              <div className={`mt-0.5 p-1.5 rounded-lg bg-slate-950 border border-slate-800/80 group-hover:scale-105 transition-transform ${r.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm leading-none block text-slate-200 group-hover:text-slate-100">
                    {r.label}
                  </span>
                  {r.id === 'safety' && activeAlertCount > 0 && (
                    <span 
                      aria-label={`${activeAlertCount} active critical alerts`}
                      className="w-5 h-5 flex items-center justify-center rounded-full bg-red-500 text-red-50 text-[10px] font-bold animate-pulse font-mono"
                    >
                      {activeAlertCount}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {r.description}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer Meta */}
      <div className="border-t border-slate-800/80 pt-4 mt-6">
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800/60 flex items-center gap-3">
          <CalendarCheck className="w-5 h-5 text-emerald-400" />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-slate-300">Matchday Operational State</span>
            <span className="text-[10px] font-mono text-slate-500">Live Telemetry Synchronized</span>
          </div>
        </div>
      </div>
    </div>
  );
}
