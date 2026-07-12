import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Flame, 
  TrendingUp, 
  AlertTriangle, 
  Compass, 
  MapPin, 
  Sparkles, 
  Activity, 
  Zap, 
  Trash2,
  Bus,
  UserCheck,
  CheckCircle,
  PlusCircle,
  Clock,
  X
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { 
  StadiumStatus, 
  GateInfo, 
  ConcessionInfo, 
  TransitInfo, 
  WasteBinInfo, 
  Alert,
  StaffDeployment
} from '../types.js';

interface CommandDashboardProps {
  status: StadiumStatus;
  gates: GateInfo[];
  concessions: ConcessionInfo[];
  transit: TransitInfo[];
  waste: WasteBinInfo[];
  alerts: Alert[];
  deployments: StaffDeployment[];
  onResolveAlert: (id: string) => void;
  onDeployStaff: (zone: string, stewards: number, volunteers: number, task: string) => void;
  onCreateAlert: (title: string, description: string, severity: 'low' | 'medium' | 'high' | 'critical', zone: string) => void;
  selectedZone: string | null;
  onSelectZone: (zone: string) => void;
}

// Simulated chart data for crowd flow trends
const flowTrendData = [
  { time: '18:00', general: 42000, gateD: 12000, GateC: 5000 },
  { time: '18:15', general: 51000, gateD: 15400, GateC: 8000 },
  { time: '18:30', general: 63000, gateD: 21000, GateC: 11000 },
  { time: '18:45', general: 71000, gateD: 28000, GateC: 14000 },
  { time: '19:00', general: 74820, gateD: 34000, GateC: 15000 },
];

export default function CommandDashboard({
  status,
  gates,
  concessions,
  transit,
  waste,
  alerts,
  deployments,
  onResolveAlert,
  onDeployStaff,
  onCreateAlert,
  selectedZone,
  onSelectZone
}: CommandDashboardProps) {
  
  const [activeTab, setActiveTab] = useState<'overview' | 'gates' | 'sustainability' | 'deploy'>('overview');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  
  // Deploy staff form states
  const [deployZone, setDeployZone] = useState('East Concourse');
  const [stewards, setStewards] = useState(10);
  const [volunteers, setVolunteers] = useState(15);
  const [task, setTask] = useState('Crowd flow metering & guidance');

  // New alert form states
  const [alertTitle, setAlertTitle] = useState('');
  const [alertDesc, setAlertDesc] = useState('');
  const [alertSeverity, setAlertSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('high');
  const [alertZone, setAlertZone] = useState('North Plaza');
  const [showAddAlert, setShowAddAlert] = useState(false);

  // Auto-dismiss notifications after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message, type });
  };

  const handleDeploySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onDeployStaff(deployZone, stewards, volunteers, task);
    showToast(`Deployed ${stewards} Stewards and ${volunteers} Volunteers to ${deployZone} successfully!`, 'success');
  };

  const handleAddAlertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle.trim()) return;
    onCreateAlert(alertTitle, alertDesc, alertSeverity, alertZone);
    showToast(`Raised alert: "${alertTitle}" for ${alertZone}`, 'info');
    setAlertTitle('');
    setAlertDesc('');
    setShowAddAlert(false);
  };

  // Memoized waste bin chart data to maximize rendering performance
  const wasteChartData = React.useMemo(() => {
    return waste.map(b => ({
      name: b.zone + ' (' + b.type + ')',
      fill: b.fillLevel,
      type: b.type
    }));
  }, [waste]);

  return (
    <div id="command-dashboard-wrapper" className="relative flex flex-col gap-6 text-slate-100 h-full overflow-y-auto pr-2 pb-12">
      
      {/* Toast Notification Container */}
      <AnimatePresence>
        {notification && (
          <motion.div
            id="dashboard-toast"
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.95 }}
            className={`absolute top-2 right-2 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md max-w-sm ${
              notification.type === 'success' 
                ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
                : notification.type === 'error'
                ? 'bg-red-950/90 border-red-500/50 text-red-200'
                : 'bg-blue-950/90 border-blue-500/50 text-blue-200'
            }`}
          >
            <span className="text-sm">
              {notification.type === 'success' ? '✅' : notification.type === 'error' ? '❌' : 'ℹ️'}
            </span>
            <div className="flex-1 text-xs font-medium leading-relaxed">
              {notification.message}
            </div>
            <button 
              onClick={() => setNotification(null)}
              className="p-1 rounded-md hover:bg-slate-800/40 text-slate-400 hover:text-slate-200 transition-all"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Upper Cards Rows */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Attendance */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Attendance</span>
            <h3 className="text-2xl font-black font-sans text-slate-100">
              {status.attendance.toLocaleString()}
            </h3>
            <p className="text-[10px] text-emerald-400 font-mono font-bold">
              {status.occupancyRate}% OF CAPACITY
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Renewable Ratio */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">ECO POWER LOAD</span>
            <h3 className="text-2xl font-black font-sans text-emerald-400">
              {status.renewableRatio}%
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">
              {status.energyConsumption} kW RATING
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Zap className="w-5 h-5 animate-pulse" />
          </div>
        </div>

        {/* Active Alerts */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">ACTIVE ALERTS</span>
            <h3 className={`text-2xl font-black font-sans ${status.activeAlerts > 0 ? 'text-red-500' : 'text-emerald-400'}`}>
              {status.activeAlerts}
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">
              2 CRITICAL BLOCKAGES
            </p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            status.activeAlerts > 0 ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
          }`}>
            <AlertTriangle className={`w-5 h-5 ${status.activeAlerts > 0 ? 'animate-bounce' : ''}`} />
          </div>
        </div>

        {/* Deployed Personnel */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">STAFF & STEWARDS</span>
            <h3 className="text-2xl font-black font-sans text-blue-400">
              {status.activeStaff}
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">
              {deployments.length} ACTIVE DEPLOYMENTS
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Tabs Selector */}
      <div className="flex border-b border-slate-800 gap-1.5 overflow-x-auto">
        <button
          id="dashboard-tab-overview"
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'overview' 
              ? 'border-violet-500 text-slate-100' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Operational Overview
        </button>
        <button
          id="dashboard-tab-gates"
          onClick={() => setActiveTab('gates')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'gates' 
              ? 'border-violet-500 text-slate-100' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Gates & Queue wait-times
        </button>
        <button
          id="dashboard-tab-sustainability"
          onClick={() => setActiveTab('sustainability')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'sustainability' 
              ? 'border-violet-500 text-slate-100' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Eco-Analytics
        </button>
        <button
          id="dashboard-tab-deploy"
          onClick={() => setActiveTab('deploy')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'deploy' 
              ? 'border-violet-500 text-slate-100' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Steward Deployments ({deployments.length})
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Charts Row */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            
            {/* Main Area Chart */}
            <div id="crowd-flow-chart-card" className="xl:col-span-2 bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-200">Crowd Inflow Rates</h4>
                  <p className="text-xs text-slate-500 font-mono">Live scanning telemetry compared to historical averages</p>
                </div>
                <span className="text-[10px] font-mono font-bold bg-violet-500/10 text-violet-300 px-2 py-1 rounded border border-violet-500/20">
                  REAL-TIME D3 LAYER
                </span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={flowTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorGeneral" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorGateD" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="time" stroke="#475569" fontSize={11} tickLine={false} />
                    <YAxis stroke="#475569" fontSize={11} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b' }} />
                    <Area type="monotone" dataKey="general" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorGeneral)" name="Stadium Inflow" />
                    <Area type="monotone" dataKey="gateD" stroke="#3b82f6" strokeWidth={1.5} fillOpacity={1} fill="url(#colorGateD)" name="Gate D Traffic" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Active Alerts Feed */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-200">Command Center Alerts</h4>
                  <p className="text-xs text-slate-500">Live hardware & safety triggers</p>
                </div>
                <button
                  id="trigger-add-alert-btn"
                  onClick={() => setShowAddAlert(!showAddAlert)}
                  className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-slate-100 flex items-center gap-1 text-xs"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Raise Alert</span>
                </button>
              </div>

              {/* Add Alert Form */}
              {showAddAlert && (
                <form onSubmit={handleAddAlertSubmit} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-3">
                  <div className="space-y-1">
                    <label htmlFor="new-alert-title" className="text-[10px] font-mono text-slate-400 block font-bold">Title</label>
                    <input 
                      id="new-alert-title"
                      type="text" 
                      value={alertTitle} 
                      onChange={(e) => setAlertTitle(e.target.value)} 
                      placeholder="e.g. Broken Scanner Gate F"
                      className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs outline-none text-slate-100 focus:ring-1 focus:ring-violet-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="new-alert-zone" className="text-[10px] font-mono text-slate-400 block font-bold">Zone</label>
                    <select
                      id="new-alert-zone"
                      value={alertZone}
                      onChange={(e) => setAlertZone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs outline-none text-slate-100 focus:ring-1 focus:ring-violet-500"
                    >
                      <option value="North Plaza">North Plaza</option>
                      <option value="East Concourse">East Concourse</option>
                      <option value="South Plaza">South Plaza</option>
                      <option value="West Concourse">West Concourse</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2 justify-end">
                    <button type="button" onClick={() => setShowAddAlert(false)} className="text-xs text-slate-500 hover:text-slate-300">Cancel</button>
                    <button type="submit" className="bg-violet-600 hover:bg-violet-500 text-slate-50 px-2 py-1 rounded text-xs font-semibold">Post</button>
                  </div>
                </form>
              )}

              {/* Alerts List */}
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[220px] pr-1">
                {alerts.filter(a => a.status === 'active').map((alert) => {
                  let severityClass = 'bg-red-950/60 border-red-800/80 text-red-300';
                  if (alert.severity === 'critical') severityClass = 'bg-red-500/20 border-red-500/50 text-red-200 animate-pulse';
                  else if (alert.severity === 'medium') severityClass = 'bg-amber-950/60 border-amber-800/80 text-amber-300';

                  return (
                    <div key={alert.id} id={`alert-card-${alert.id}`} className={`p-3 rounded-xl border ${severityClass} flex flex-col gap-2`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                          <span className="font-bold text-xs">{alert.title}</span>
                        </div>
                        <span className="text-[8px] font-mono bg-slate-950/60 px-1.5 py-0.5 rounded border border-slate-800">
                          {alert.timestamp}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed opacity-90">{alert.description}</p>
                      <div className="flex items-center justify-between border-t border-slate-800/40 pt-1.5 mt-0.5">
                        <span className="text-[9px] font-mono">Zone: {alert.zone}</span>
                        <button
                          id={`resolve-btn-${alert.id}`}
                          onClick={() => onResolveAlert(alert.id)}
                          className="text-[9px] font-bold bg-slate-900 hover:bg-slate-800 px-2 py-1 rounded border border-slate-700/60 flex items-center gap-1 transition-colors"
                        >
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                          <span>Resolve</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>

          </div>

          {/* Transit and Food Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Transit Block */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-200">Transit Hub Status</h4>
                  <p className="text-xs text-slate-500">Live feeds from train & bus grids</p>
                </div>
                <Bus className="w-5 h-5 text-blue-400" />
              </div>
              <div className="space-y-3">
                {transit.map(t => {
                  let statusColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
                  if (t.status === 'DELAYED') statusColor = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
                  else if (t.status === 'SUSPENDED') statusColor = 'text-red-400 bg-red-500/10 border-red-500/20';

                  return (
                    <div key={t.id} className="bg-slate-900/60 border border-slate-800/40 p-3 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-sm">
                          {t.type === 'metro' ? '🚇' : t.type === 'shuttle' ? '🚌' : t.type === 'rideshare' ? '🚗' : '🚲'}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-200">{t.name}</span>
                          <span className="text-[10px] text-slate-500 uppercase font-mono">{t.type}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${statusColor}`}>
                          {t.status}
                        </span>
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-100 font-mono">{t.nextArrival} min</p>
                          <p className="text-[9px] text-slate-500 font-mono">CROWD: {t.crowdLevel.toUpperCase()}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Concessions */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-200">F&B Concessions Queues</h4>
                  <p className="text-xs text-slate-500">Wait times & ingredient logistics</p>
                </div>
                <Flame className="w-5 h-5 text-amber-500" />
              </div>
              <div className="space-y-3">
                {concessions.slice(0, 4).map(c => {
                  let barColor = 'bg-emerald-500';
                  let txtColor = 'text-emerald-400';
                  if (c.congestionLevel === 'high') {
                    barColor = 'bg-red-500';
                    txtColor = 'text-red-400';
                  } else if (c.congestionLevel === 'medium') {
                    barColor = 'bg-amber-500';
                    txtColor = 'text-amber-400';
                  }

                  return (
                    <div key={c.id} className="bg-slate-900/60 border border-slate-800/40 p-3 rounded-xl flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200">{c.name}</span>
                        <span className={`text-xs font-black font-mono ${txtColor}`}>
                          {c.waitTime} mins
                        </span>
                      </div>
                      <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                        <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, (c.waitTime / 25) * 100)}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                        <span>STOCK LEVEL: {c.stockLevel}%</span>
                        <span className="uppercase">congestion: {c.congestionLevel}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* Tab Panels: Gates */}
      {activeTab === 'gates' && (
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
          <h4 className="font-bold text-slate-200">Stadium Access Gate Logs</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {gates.map(gate => {
              let borderClass = 'border-slate-800 hover:border-slate-700';
              let statusClass = 'bg-emerald-500';
              if (gate.status === 'RESTRICTED') {
                borderClass = 'border-amber-500/40 bg-amber-950/10 hover:border-amber-500/60';
                statusClass = 'bg-amber-500';
              } else if (gate.status === 'CLOSED') {
                borderClass = 'border-red-500/40 bg-red-950/10 hover:border-red-500/60';
                statusClass = 'bg-red-500';
              }

              return (
                <div 
                  key={gate.id} 
                  id={`gate-card-${gate.id}`}
                  onClick={() => onSelectZone(gate.name)}
                  className={`border p-4 rounded-xl flex flex-col gap-3 cursor-pointer transition-all ${borderClass}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-100">{gate.name}</span>
                    <span className={`w-3 h-3 rounded-full ${statusClass} animate-pulse`} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="bg-slate-900 p-2 rounded">
                      <p className="text-slate-500 text-[10px]">INFLOW RATE</p>
                      <p className="font-bold text-slate-200">{gate.flowRate} / min</p>
                    </div>
                    <div className="bg-slate-900 p-2 rounded">
                      <p className="text-slate-500 text-[10px]">CONGESTION</p>
                      <p className="font-bold uppercase text-slate-200">{gate.congestionLevel}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono border-t border-slate-800/60 pt-2">
                    <span>STEWARDS: {gate.assignedStaff}</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeployZone(gate.name);
                        setStewards(8);
                        setVolunteers(10);
                        setTask('Reinforce ticket scanning queue');
                        setActiveTab('deploy');
                      }}
                      className="text-[10px] text-violet-400 hover:text-violet-300 font-semibold"
                    >
                      + Boost Staff
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab Panels: Sustainability */}
      {activeTab === 'sustainability' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Smart Bins List */}
            <div className="lg:col-span-2 bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
              <h4 className="font-bold text-slate-200">Smart Waste Bin Telemetry</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {waste.map(bin => {
                  let levelColor = 'bg-emerald-500';
                  if (bin.fillLevel >= 95) levelColor = 'bg-red-500 animate-pulse';
                  else if (bin.fillLevel >= 80) levelColor = 'bg-amber-500';

                  return (
                    <div key={bin.id} className="bg-slate-900/60 border border-slate-800/40 p-3 rounded-xl flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200">{bin.zone} ({bin.type.toUpperCase()})</span>
                        <span className="text-xs font-bold font-mono text-slate-300">{bin.fillLevel}% Full</span>
                      </div>
                      <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden">
                        <div className={`h-full ${levelColor}`} style={{ width: `${bin.fillLevel}%` }} />
                      </div>
                      {bin.status === 'overflow' && (
                        <span className="text-[9px] font-mono font-bold text-red-400 animate-pulse">
                          🚨 IMMEDIATE SENSOR OVERFLOW TRIGGER
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Eco Stats Carbon offset */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
              <h4 className="font-bold text-slate-200">FIFA 2026 Eco Goals</h4>
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800/60 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                  <span className="text-xs text-slate-400">Solar Grid Surplus</span>
                  <span className="text-xs font-bold text-emerald-400 font-mono">+142 kW</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                  <span className="text-xs text-slate-400">Carbon Offset index</span>
                  <span className="text-xs font-bold text-emerald-400 font-mono">-18.4% kg</span>
                </div>
                <div className="flex items-center justify-between pb-1">
                  <span className="text-xs text-slate-400">Fan Recycling Score</span>
                  <span className="text-xs font-bold text-slate-100 font-mono">72 / 100</span>
                </div>
                <div className="pt-2 border-t border-slate-800">
                  <div className="bg-emerald-950/30 border border-emerald-500/20 p-2.5 rounded-lg">
                    <p className="text-[10px] text-emerald-400 font-sans leading-relaxed">
                      💡 **AI Suggestion**: Corridors adjacent to Seating Blocks 105-112 can be dimmed by 15% due to 98% occupancy seated inside, saving 4 kW over the next hour.
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* D3 Bar Chart of Waste Levels */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5">
            <h4 className="font-bold text-slate-200 mb-4">Smart Bin Fill-Levels comparison</h4>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wasteChartData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                  <XAxis dataKey="name" stroke="#475569" fontSize={9} tickLine={false} />
                  <YAxis stroke="#475569" fontSize={9} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b' }} />
                  <Bar dataKey="fill" radius={[4, 4, 0, 0]}>
                    {wasteChartData.map((entry, index) => {
                      const color = entry.type === 'recycle' ? '#10b981' : entry.type === 'compost' ? '#8b5cf6' : '#f59e0b';
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tab Panels: Deploy */}
      {activeTab === 'deploy' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Dispatch Form */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
            <h4 className="font-bold text-slate-200">Dispatch Stewards & Volunteers</h4>
            <form onSubmit={handleDeploySubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="dispatch-zone" className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">Target Zone</label>
                <select 
                  id="dispatch-zone"
                  value={deployZone} 
                  onChange={(e) => setDeployZone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-sm text-slate-100 outline-none focus:ring-1 focus:ring-violet-500"
                >
                  <option value="Gate A (North Plaza)">Gate A (North Plaza)</option>
                  <option value="Gate B (North-East)">Gate B (North-East)</option>
                  <option value="Gate C Bottleneck">Gate C Bottleneck</option>
                  <option value="Gate D (South entrance)">Gate D (South entrance)</option>
                  <option value="Food Court A">Food Court A</option>
                  <option value="West Concourse">West Concourse</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="dispatch-stewards" className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">Stewards</label>
                  <input 
                    id="dispatch-stewards"
                    type="number" 
                    value={stewards} 
                    onChange={(e) => setStewards(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-sm text-slate-100 outline-none focus:ring-1 focus:ring-violet-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="dispatch-volunteers" className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">Volunteers</label>
                  <input 
                    id="dispatch-volunteers"
                    type="number" 
                    value={volunteers} 
                    onChange={(e) => setVolunteers(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-sm text-slate-100 outline-none focus:ring-1 focus:ring-violet-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dispatch-task" className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">Action Directive / Task</label>
                <input 
                  id="dispatch-task"
                  type="text" 
                  value={task} 
                  onChange={(e) => setTask(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-sm text-slate-100 outline-none focus:ring-1 focus:ring-violet-500"
                />
              </div>

              <button 
                type="submit" 
                className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-slate-50 rounded-xl font-bold transition-all shadow-lg text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none outline-none"
              >
                Execute Dispatch Directive
              </button>
            </form>
          </div>

          {/* Deployed list */}
          <div className="lg:col-span-2 bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 flex flex-col gap-4">
            <h4 className="font-bold text-slate-200">Active Field Deployments ({deployments.length})</h4>
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[350px] pr-1">
              {deployments.map(dep => {
                let statusBadge = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                if (dep.status === 'moving') statusBadge = 'bg-amber-500/10 text-amber-400 border-amber-500/20';

                return (
                  <div key={dep.id} className="bg-slate-900/60 border border-slate-800/40 p-4 rounded-xl flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-200 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-violet-400" />
                        {dep.zone}
                      </span>
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${statusBadge}`}>
                        {dep.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans">{dep.task}</p>
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 border-t border-slate-850 pt-2 mt-1">
                      <span>STEWARDS DISPATCHED: {dep.stewards}</span>
                      <span>VOLUNTEERS: {dep.volunteers}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
