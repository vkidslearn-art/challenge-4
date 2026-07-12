import React, { useState, useEffect } from 'react';
import { 
  UserRole, 
  StadiumStatus, 
  GateInfo, 
  ConcessionInfo, 
  TransitInfo, 
  WasteBinInfo, 
  Alert, 
  StaffDeployment, 
  ChatMessage 
} from './types.js';
import Sidebar from './components/Sidebar.tsx';
import StadiumMap from './components/StadiumMap.tsx';
import AgentChat from './components/AgentChat.tsx';
import CommandDashboard from './components/CommandDashboard.tsx';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Globe, MapPin, Eye, Volume2, Shield, Calendar, HelpCircle } from 'lucide-react';

export default function App() {
  const [activeRole, setActiveRole] = useState<UserRole>('fan');
  const [selectedZone, setSelectedZone] = useState<string | null>(null);

  // Live Simulated State
  const [status, setStatus] = useState<StadiumStatus>({
    attendance: 74820,
    capacity: 80000,
    occupancyRate: 93.5,
    activeAlerts: 3,
    energyConsumption: 1240,
    renewableRatio: 78.5,
    carbonFootprint: 145.2,
    activeStaff: 320,
  });

  const [gates, setGates] = useState<GateInfo[]>([]);
  const [concessions, setConcessions] = useState<ConcessionInfo[]>([]);
  const [transit, setTransit] = useState<TransitInfo[]>([]);
  const [waste, setWaste] = useState<WasteBinInfo[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [deployments, setDeployments] = useState<StaffDeployment[]>([]);

  // Agent Chat Histories per role
  const [chatHistories, setChatHistories] = useState<Record<UserRole, ChatMessage[]>>({
    fan: [],
    operator: [],
    accessibility: [],
    sustainability: [],
    safety: [],
  });

  const [suggestions, setSuggestions] = useState<Record<UserRole, string[]>>({
    fan: ["Nearest fast concession?", "Wheelchair-friendly path?", "Shuttle departures"],
    operator: ["Deploy stewards to Gate C", "Dispatch waste clearing ticket", "Review security grid"],
    accessibility: ["Route Section 112 (No Stairs)", "Audio guide settings", "Sensory map"],
    sustainability: ["Recycle volume trigger", "Solar power offset stats", "FIFA Green Compliance"],
    safety: ["Pace entries Gate D", "Establish line corridors", "Status check Area C"],
  });

  const [isLoading, setIsLoading] = useState(false);

  // Fetch telemetry updates from Express backend
  const fetchTelemetry = async () => {
    try {
      const [statusRes, gatesRes, concessionsRes, transitRes, wasteRes, alertsRes, crowdRes] = await Promise.all([
        fetch('/api/stadium/status'),
        fetch('/api/stadium/gates'),
        fetch('/api/stadium/concessions'),
        fetch('/api/stadium/transit'),
        fetch('/api/stadium/waste'),
        fetch('/api/stadium/alerts'),
        fetch('/api/stadium/crowd'),
      ]);

      if (statusRes.ok) setStatus(await statusRes.json());
      if (gatesRes.ok) setGates(await gatesRes.json());
      if (concessionsRes.ok) setConcessions(await concessionsRes.json());
      if (transitRes.ok) setTransit(await transitRes.json());
      if (wasteRes.ok) setWaste(await wasteRes.json());
      if (alertsRes.ok) setAlerts(await alertsRes.json());
      if (crowdRes.ok) {
        const crowdData = await crowdRes.json();
        setDeployments(crowdData.deployments || []);
      }
    } catch (e) {
      console.warn("Could not fetch live telemetry from Express, falling back to local simulated updates.", e);
    }
  };

  // Poll for live metrics updates
  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 6000);
    return () => clearInterval(interval);
  }, []);

  // Post Actions back to the Express backend
  const handleResolveAlert = async (id: string) => {
    try {
      const res = await fetch('/api/stadium/alerts/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        fetchTelemetry(); // refresh
      }
    } catch (e) {
      // local fallback
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'resolved' } : a));
    }
  };

  const handleDeployStaff = async (zone: string, stewardsNum: number, volunteersNum: number, taskText: string) => {
    try {
      const res = await fetch('/api/stadium/deployments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zone, stewards: stewardsNum, volunteers: volunteersNum, task: taskText })
      });
      if (res.ok) {
        fetchTelemetry(); // refresh
      }
    } catch (e) {
      // local fallback
      const newDep: StaffDeployment = {
        id: `sd_local_${Date.now()}`,
        zone,
        stewards: stewardsNum,
        volunteers: volunteersNum,
        task: taskText,
        status: 'active'
      };
      setDeployments(prev => [newDep, ...prev]);
    }
  };

  const handleCreateAlert = async (title: string, description: string, severity: 'low' | 'medium' | 'high' | 'critical', zone: string) => {
    try {
      const res = await fetch('/api/stadium/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, severity, zone })
      });
      if (res.ok) {
        fetchTelemetry(); // refresh
      }
    } catch (e) {
      // local fallback
      const newAlert: Alert = {
        id: `alert_local_${Date.now()}`,
        title,
        description,
        severity,
        zone,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'active',
        source: 'Manual Command'
      };
      setAlerts(prev => [newAlert, ...prev]);
    }
  };

  // Helper to gather real-time telemetry for a selected zone to feed to the AI Agent context
  const getZoneTelemetry = (zoneName: string) => {
    const lowerZone = zoneName.toLowerCase();
    
    // Find matching gates
    const matchingGates = gates.filter(g => 
      g.name.toLowerCase().includes(lowerZone) || lowerZone.includes(g.name.toLowerCase().split(' ')[0])
    );
    
    // Find matching concessions
    const matchingConcessions = concessions.filter(c => 
      c.name.toLowerCase().includes(lowerZone) || lowerZone.includes(c.name.toLowerCase().split(' ')[0])
    );

    // Find matching waste bins
    const matchingBins = waste.filter(b => 
      b.zone.toLowerCase().includes(lowerZone) || lowerZone.includes(b.zone.toLowerCase())
    );

    // Find matching alerts
    const matchingAlerts = alerts.filter(a => 
      a.zone.toLowerCase().includes(lowerZone) || lowerZone.includes(a.zone.toLowerCase())
    );

    return {
      zone: zoneName,
      occupancyRate: status.occupancyRate,
      globalAttendance: status.attendance,
      globalCapacity: status.capacity,
      energyConsumption: status.energyConsumption,
      renewableRatio: status.renewableRatio,
      carbonFootprint: status.carbonFootprint,
      activeStaff: status.activeStaff,
      matchingGates,
      matchingConcessions,
      matchingBins,
      matchingAlerts
    };
  };

  // Submit Chat Message to Gemini AI Agent proxy
  const handleSendMessage = async (text: string, imageUrl?: string) => {
    // 1. Create and add user message
    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      imageUrl,
    };

    const currentHistory = chatHistories[activeRole];
    const updatedHistory = [...currentHistory, userMessage];

    setChatHistories(prev => ({
      ...prev,
      [activeRole]: updatedHistory
    }));

    setIsLoading(true);

    try {
      // 2. Query Gemini API endpoint with injected zone telemetry context
      const response = await fetch('/api/agent/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: activeRole,
          message: text,
          chatHistory: updatedHistory,
          image: imageUrl, // send raw base64 image if attached
          selectedZone: selectedZone,
          zoneTelemetry: selectedZone ? getZoneTelemetry(selectedZone) : null
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const botMessage: ChatMessage = {
          id: `bot_${Date.now()}`,
          sender: 'assistant',
          text: data.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setChatHistories(prev => ({
          ...prev,
          [activeRole]: [...updatedHistory, botMessage]
        }));

        if (data.suggestions) {
          setSuggestions(prev => ({
            ...prev,
            [activeRole]: data.suggestions
          }));
        }
      } else {
        throw new Error("Backend query failed");
      }
    } catch (e) {
      console.error("Failed to query GenAI agent:", e);
      // Fallback message
      const fallbackMsg: ChatMessage = {
        id: `bot_err_${Date.now()}`,
        sender: 'assistant',
        text: "I experienced a minor latency lag accessing the stadium AI nodes. Let's try again! (The simulation engine recommends avoiding Gate C bottlenecks and utilizing public shuttles which are on time).",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatHistories(prev => ({
        ...prev,
        [activeRole]: [...updatedHistory, fallbackMsg]
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectZone = (zone: string) => {
    setSelectedZone(zone);
    // Auto-fill chat with the clicked zone context!
    const rolePrefill: Record<UserRole, string> = {
      fan: `How congested is ${zone} right now?`,
      operator: `Show me the tactical deployment summary for ${zone}.`,
      accessibility: `Is there a barrier-free elevator route to ${zone}?`,
      sustainability: `What is the waste sorting compliance index at ${zone}?`,
      safety: `Verify crowd densities and safety alerts around ${zone}.`
    };
    
    // We update the state, but we need to compute telemetry immediately based on the selected zone
    const currentHistory = chatHistories[activeRole];
    const userMessageText = rolePrefill[activeRole];
    
    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: userMessageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedHistory = [...currentHistory, userMessage];

    setChatHistories(prev => ({
      ...prev,
      [activeRole]: updatedHistory
    }));

    setIsLoading(true);

    // Call fetch directly with immediate zone context
    fetch('/api/agent/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: activeRole,
        message: userMessageText,
        chatHistory: updatedHistory,
        selectedZone: zone,
        zoneTelemetry: getZoneTelemetry(zone)
      }),
    })
    .then(res => {
      if (!res.ok) throw new Error("Backend query failed");
      return res.json();
    })
    .then(data => {
      const botMessage: ChatMessage = {
        id: `bot_${Date.now()}`,
        sender: 'assistant',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatHistories(prev => ({
        ...prev,
        [activeRole]: [...updatedHistory, botMessage]
      }));

      if (data.suggestions) {
        setSuggestions(prev => ({
          ...prev,
          [activeRole]: data.suggestions
        }));
      }
    })
    .catch(e => {
      console.error("Failed to query GenAI agent on zone select:", e);
      const fallbackMsg: ChatMessage = {
        id: `bot_err_${Date.now()}`,
        sender: 'assistant',
        text: `I have analyzed the current telemetry for **${zone}**: Occupancy level is high. (Simulated fallback suggestions suggest bypassing nearest stairs and taking the West gate ramp route).`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatHistories(prev => ({
        ...prev,
        [activeRole]: [...updatedHistory, fallbackMsg]
      }));
    })
    .finally(() => {
      setIsLoading(false);
    });
  };

  return (
    <div id="lumina-app" className="flex flex-col md:flex-row h-screen w-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      
      {/* Role Navigation Sidebar */}
      <Sidebar 
        currentRole={activeRole} 
        onChangeRole={(role) => {
          setActiveRole(role);
          setSelectedZone(null);
        }}
        activeAlertCount={alerts.filter(a => a.status === 'active' && a.severity === 'critical').length}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Upper Live Match Banner */}
        <header id="lumina-header" className="bg-slate-950/80 border-b border-slate-900 px-6 py-3.5 flex items-center justify-between backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <div className="flex flex-col">
              <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest leading-none">
                EVENT TELEMETRY BROADCAST
              </span>
              <span className="text-sm font-bold text-slate-200 mt-1 flex items-center gap-1">
                FIFA MATCHDAY 14 • USA vs MEXICO 
                <span className="text-xs font-normal text-slate-400">(@ METLIFE STADIUM)</span>
              </span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-6 text-xs font-mono text-slate-400">
            <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 px-3 py-1 rounded-lg">
              <span className="text-emerald-400">● GRID COMPLIANT</span>
              <span>• CO2: {status.carbonFootprint}kg</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 px-3 py-1 rounded-lg">
              <Globe className="w-4 h-4 text-violet-400" />
              <span>LANGUAGES: EN | ES | PT</span>
            </div>
          </div>
        </header>

        {/* Content Splitting Grid */}
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 overflow-hidden p-6 gap-6 bg-slate-950">
          
          {/* Tactical Arena Monitor (Heatmap and Dashboard) */}
          <section id="arena-monitor-section" className="xl:col-span-7 flex flex-col gap-6 overflow-hidden h-full">
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="text-violet-400 w-5 h-5" />
                <h2 className="font-black text-lg text-slate-100 tracking-tight font-sans">
                  Tactical Stadium Matrix
                </h2>
              </div>
              {selectedZone && (
                <span className="text-xs font-mono bg-violet-950/50 text-violet-300 border border-violet-800/40 px-2 py-0.5 rounded-full">
                  Focused Zone: {selectedZone}
                </span>
              )}
            </div>

            {/* Render Map & Command Dashboard based on View Splitting */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden">
              
              {/* Interactive Stadium Map Box */}
              <div className="lg:col-span-5 flex items-center justify-center h-full">
                <StadiumMap 
                  gates={gates} 
                  crowdHeatmap={[
                    { id: 'h1', zone: 'Gate D (South entrance)', x: 50, y: 80, density: 92, trend: 'increasing' },
                    { id: 'h2', zone: 'Gate C Bottleneck', x: 82, y: 50, density: 88, trend: 'stable' },
                    { id: 'h3', zone: 'Food Court A', x: 35, y: 35, density: 78, trend: 'increasing' },
                    { id: 'h4', zone: 'North Plaza Escalators', x: 50, y: 20, density: 45, trend: 'decreasing' },
                    { id: 'h5', zone: 'West Concourse Passage', x: 18, y: 50, density: 60, trend: 'stable' },
                  ]} 
                  selectedZone={selectedZone}
                  onSelectZone={handleSelectZone}
                />
              </div>

              {/* Operations Metrics/Controls Column */}
              <div className="lg:col-span-7 overflow-hidden h-full">
                <CommandDashboard
                  status={status}
                  gates={gates}
                  concessions={concessions}
                  transit={transit}
                  waste={waste}
                  alerts={alerts}
                  deployments={deployments}
                  onResolveAlert={handleResolveAlert}
                  onDeployStaff={handleDeployStaff}
                  onCreateAlert={handleCreateAlert}
                  selectedZone={selectedZone}
                  onSelectZone={handleSelectZone}
                />
              </div>

            </div>

          </section>

          {/* Intelligent GenAI Agent Panel (Chat Column) */}
          <section id="ai-agent-chat-section" className="xl:col-span-5 h-full overflow-hidden flex flex-col">
            <AgentChat 
              role={activeRole}
              chatHistory={chatHistories[activeRole]}
              onSendMessage={handleSendMessage}
              suggestions={suggestions[activeRole]}
              isLoading={isLoading}
            />
          </section>

        </div>

      </div>

    </div>
  );
}
