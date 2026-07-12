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

const DEFAULT_SUGGESTIONS: Record<'en' | 'es' | 'pt', Record<UserRole, string[]>> = {
  en: {
    fan: ["Nearest fast concession?", "Wheelchair-friendly path?", "Shuttle departures"],
    operator: ["Deploy stewards to Gate C", "Dispatch waste clearing ticket", "Review security grid"],
    accessibility: ["Route Section 112 (No Stairs)", "Audio guide settings", "Sensory map"],
    sustainability: ["Recycle volume trigger", "Solar power offset stats", "FIFA Green Compliance"],
    safety: ["Pace entries Gate D", "Establish line corridors", "Status check Area C"],
  },
  es: {
    fan: ["¿Concesión rápida cercana?", "¿Ruta para silla de ruedas?", "Salidas de autobuses"],
    operator: ["Desplegar auxiliares a Puerta C", "Enviar orden de limpieza", "Revisar red de seguridad"],
    accessibility: ["Ruta Sección 112 (Sin Escaleras)", "Configurar audioguía", "Mapa sensorial"],
    sustainability: ["Gatillo de volumen de reciclaje", "Estadísticas de energía solar", "Cumplimiento verde FIFA"],
    safety: ["Regular entradas Puerta D", "Establecer pasillos de fila", "Control de estado Área C"],
  },
  pt: {
    fan: ["Lanchonete rápida mais próxima?", "Rota para cadeira de rodas?", "Partidas do ônibus"],
    operator: ["Implantar assistentes no Portão C", "Enviar tíquete de limpeza", "Revisar grade de segurança"],
    accessibility: ["Rota Seção 112 (Sem Escadas)", "Configurações do guia de áudio", "Mapa sensorial"],
    sustainability: ["Gatilho de volume de reciclagem", "Estatísticas de energia solar", "Conformidade verde FIFA"],
    safety: ["Controlar entradas Portão D", "Estabelecer corredores de fila", "Verificar status Área C"],
  },
};

const prefillTemplates: Record<'en' | 'es' | 'pt', Record<UserRole, string>> = {
  en: {
    fan: "How congested is {zone} right now?",
    operator: "Show me the tactical deployment summary for {zone}.",
    accessibility: "Is there a barrier-free elevator route to {zone}?",
    sustainability: "What is the waste sorting compliance index at {zone}?",
    safety: "Verify crowd densities and safety alerts around {zone}."
  },
  es: {
    fan: "¿Qué tan congestionada está {zone} en este momento?",
    operator: "Muéstrame el resumen táctico de despliegue para {zone}.",
    accessibility: "¿Hay una ruta de ascensor sin barreras hacia {zone}?",
    sustainability: "¿Cuál es el índice de cumplimiento de reciclaje en {zone}?",
    safety: "Verificar densidades de multitud y alertas de seguridad alrededor de {zone}."
  },
  pt: {
    fan: "Quão congestionada está {zone} agora?",
    operator: "Mostre-me o resumo tático de implantação para {zone}.",
    accessibility: "Existe uma rota de elevador sem barreiras para {zone}?",
    sustainability: "Qual é o índice de conformidade de reciclagem em {zone}?",
    safety: "Verifique as densidades de multidão e alertas de segurança ao redor de {zone}."
  },
};

const uiTranslations = {
  en: {
    telemetry: "EVENT TELEMETRY BROADCAST",
    matchday: "FIFA MATCHDAY 14 • USA vs MEXICO",
    grid: "GRID COMPLIANT",
    matrix: "Tactical Stadium Matrix",
    focused: "Focused Zone",
  },
  es: {
    telemetry: "TRANSMISIÓN DE TELEMETRÍA EN VIVO",
    matchday: "FIFA JORNADA 14 • EE. UU. vs MÉXICO",
    grid: "COMPATIBLE CON RED ELÉCTRICA",
    matrix: "Matriz Táctica del Estadio",
    focused: "Zona Enfocada",
  },
  pt: {
    telemetry: "TRANSMISSÃO DE TELEMETRIA EM TEMPO REAL",
    matchday: "FIFA JORNADA 14 • EUA vs MÉXICO",
    grid: "COMPATÍVEL COM A REDE ELÉTRICA",
    matrix: "Matriz Tática do Estádio",
    focused: "Zona Focada",
  },
};

export default function App() {
  const [activeRole, setActiveRole] = useState<UserRole>('fan');
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [activeLang, setActiveLang] = useState<'en' | 'es' | 'pt'>('en');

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

  // Role custom suggestions override
  const [customSuggestions, setCustomSuggestions] = useState<Record<UserRole, string[] | null>>({
    fan: null,
    operator: null,
    accessibility: null,
    sustainability: null,
    safety: null,
  });

  const currentSuggestions = customSuggestions[activeRole] || DEFAULT_SUGGESTIONS[activeLang][activeRole];
  const t = uiTranslations[activeLang];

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
      // 2. Query Gemini API endpoint with injected zone telemetry context & language
      const response = await fetch('/api/agent/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: activeRole,
          message: text,
          chatHistory: updatedHistory,
          image: imageUrl, // send raw base64 image if attached
          selectedZone: selectedZone,
          zoneTelemetry: selectedZone ? getZoneTelemetry(selectedZone) : null,
          language: activeLang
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
          setCustomSuggestions(prev => ({
            ...prev,
            [activeRole]: data.suggestions
          }));
        }
      } else {
        throw new Error("Backend query failed");
      }
    } catch (e) {
      console.error("Failed to query GenAI agent:", e);
      // Fallback message depending on language
      const fallbackText = activeLang === 'es' 
        ? "Experimenté un pequeño retraso al acceder a los nodos de IA del estadio. ¡Intentémoslo de nuevo! (El motor de simulación recomienda evitar cuellos de botella en la Puerta C y utilizar autobuses públicos)."
        : activeLang === 'pt'
        ? "Experimentei um pequeno atraso ao acessar os nós de IA do estádio. Vamos tentar novamente! (O motor de simulação recomenda evitar gargalos no Portão C e usar ônibus públicos)."
        : "I experienced a minor latency lag accessing the stadium AI nodes. Let's try again! (The simulation engine recommends avoiding Gate C bottlenecks and utilizing public shuttles which are on time).";
      
      const fallbackMsg: ChatMessage = {
        id: `bot_err_${Date.now()}`,
        sender: 'assistant',
        text: fallbackText,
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
    const template = prefillTemplates[activeLang][activeRole];
    const userMessageText = template.replace('{zone}', zone);
    
    // We update the state, but we need to compute telemetry immediately based on the selected zone
    const currentHistory = chatHistories[activeRole];
    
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

    // Call fetch directly with immediate zone context and language
    fetch('/api/agent/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: activeRole,
        message: userMessageText,
        chatHistory: updatedHistory,
        selectedZone: zone,
        zoneTelemetry: getZoneTelemetry(zone),
        language: activeLang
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
        setCustomSuggestions(prev => ({
          ...prev,
          [activeRole]: data.suggestions
        }));
      }
    })
    .catch(e => {
      console.error("Failed to query GenAI agent on zone select:", e);
      const fallbackText = activeLang === 'es'
        ? `Analicé la telemetría actual para **${zone}**: El nivel de ocupación es alto. (Las sugerencias simuladas recomiendan omitir las escaleras más cercanas y usar la rampa del portón oeste).`
        : activeLang === 'pt'
        ? `Analisei a telemetria atual para **${zone}**: O nível de ocupação é alto. (Sugestões simuladas recomendam evitar as escadas mais próximas e usar a rampa do portão oeste).`
        : `I have analyzed the current telemetry for **${zone}**: Occupancy level is high. (Simulated fallback suggestions suggest bypassing nearest stairs and taking the West gate ramp route).`;

      const fallbackMsg: ChatMessage = {
        id: `bot_err_${Date.now()}`,
        sender: 'assistant',
        text: fallbackText,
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
                {t.telemetry}
              </span>
              <span className="text-sm font-bold text-slate-200 mt-1 flex items-center gap-1">
                {t.matchday} 
                <span className="text-xs font-normal text-slate-400">(@ METLIFE STADIUM)</span>
              </span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-6 text-xs font-mono text-slate-400">
            <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 px-3 py-1 rounded-lg">
              <span className="text-emerald-400">● {t.grid}</span>
              <span>• CO2: {status.carbonFootprint}kg</span>
            </div>
            
            <div className="flex items-center gap-1 bg-slate-900/60 border border-slate-800 p-1 rounded-lg">
              <Globe className="w-4 h-4 text-violet-400 mx-1.5" />
              <button 
                onClick={() => setActiveLang('en')}
                aria-pressed={activeLang === 'en'}
                aria-label="Switch language to English"
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all focus:ring-1 focus:ring-violet-500 focus:outline-none outline-none ${
                  activeLang === 'en' ? 'bg-violet-600 text-slate-50' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                EN
              </button>
              <button 
                onClick={() => setActiveLang('es')}
                aria-pressed={activeLang === 'es'}
                aria-label="Switch language to Spanish"
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all focus:ring-1 focus:ring-violet-500 focus:outline-none outline-none ${
                  activeLang === 'es' ? 'bg-violet-600 text-slate-50' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ES
              </button>
              <button 
                onClick={() => setActiveLang('pt')}
                aria-pressed={activeLang === 'pt'}
                aria-label="Switch language to Portuguese"
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all focus:ring-1 focus:ring-violet-500 focus:outline-none outline-none ${
                  activeLang === 'pt' ? 'bg-violet-600 text-slate-50' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                PT
              </button>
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
                  {t.matrix}
                </h2>
              </div>
              {selectedZone && (
                <span className="text-xs font-mono bg-violet-950/50 text-violet-300 border border-violet-800/40 px-2 py-0.5 rounded-full">
                  {t.focused}: {selectedZone}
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
              suggestions={currentSuggestions}
              isLoading={isLoading}
            />
          </section>

        </div>

      </div>

    </div>
  );
}
