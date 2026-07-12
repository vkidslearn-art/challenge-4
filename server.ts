import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { 
  GateInfo, 
  ConcessionInfo, 
  TransitInfo, 
  WasteBinInfo, 
  StadiumStatus, 
  CrowdHeatmapPoint, 
  StaffDeployment, 
  Alert 
} from "./src/types.js";

// Load environment variables
dotenv.config();

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '10mb' }));

// Lazy-loaded Gemini AI client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "") {
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
      console.log("Gemini Client successfully initialized.");
    } else {
      console.warn("GEMINI_API_KEY is missing or using placeholder. Running in Simulation/Fallback mode.");
    }
  }
  return aiClient;
}

// Simulated Live Database States
let stadiumStatus: StadiumStatus = {
  attendance: 74820,
  capacity: 80000,
  occupancyRate: 93.5,
  activeAlerts: 3,
  energyConsumption: 1240, // kW
  renewableRatio: 78.5, // %
  carbonFootprint: 145.2, // kg CO2e
  activeStaff: 320,
};

let gates: GateInfo[] = [
  { id: '1', name: 'Gate A (North Plaza)', status: 'OPEN', flowRate: 210, congestionLevel: 'low', assignedStaff: 12 },
  { id: '2', name: 'Gate B (North-East)', status: 'OPEN', flowRate: 340, congestionLevel: 'medium', assignedStaff: 14 },
  { id: '3', name: 'Gate C (East Concourse)', status: 'RESTRICTED', flowRate: 150, congestionLevel: 'high', assignedStaff: 24 },
  { id: '4', name: 'Gate D (South Plaza)', status: 'OPEN', flowRate: 480, congestionLevel: 'high', assignedStaff: 28 },
  { id: '5', name: 'Gate E (South-West)', status: 'OPEN', flowRate: 180, congestionLevel: 'low', assignedStaff: 10 },
  { id: '6', name: 'Gate F (West Concourse)', status: 'OPEN', flowRate: 290, congestionLevel: 'medium', assignedStaff: 15 },
  { id: '7', name: 'Gate G (VIP/Media)', status: 'OPEN', flowRate: 85, congestionLevel: 'low', assignedStaff: 8 },
];

let concessions: ConcessionInfo[] = [
  { id: '1', name: 'Tacos del Estadio', type: 'food', waitTime: 18, congestionLevel: 'high', stockLevel: 45 },
  { id: '2', name: 'Burger Arena & Craft Beer', type: 'food', waitTime: 22, congestionLevel: 'high', stockLevel: 60 },
  { id: '3', name: 'World Cup Merch Store', type: 'merchandise', waitTime: 12, congestionLevel: 'medium', stockLevel: 85 },
  { id: '4', name: 'Pretzel & Snack Corner', type: 'food', waitTime: 5, congestionLevel: 'low', stockLevel: 90 },
  { id: '5', name: 'Copacabana Juices', type: 'beverage', waitTime: 8, congestionLevel: 'low', stockLevel: 75 },
  { id: '6', name: 'Halal Express', type: 'food', waitTime: 15, congestionLevel: 'medium', stockLevel: 50 },
];

let transit: TransitInfo[] = [
  { id: '1', name: 'World Cup Shuttle (Line 1)', type: 'shuttle', status: 'ON_TIME', nextArrival: 4, crowdLevel: 'high' },
  { id: '2', name: 'Metropolitan Metro Line B', type: 'metro', status: 'DELAYED', nextArrival: 12, crowdLevel: 'high' },
  { id: '3', name: 'Rideshare Pickup Zone 4A', type: 'rideshare', status: 'ON_TIME', nextArrival: 6, crowdLevel: 'medium' },
  { id: '4', name: 'Smart E-Bike Dock Station', type: 'ebikes', status: 'ON_TIME', nextArrival: 1, crowdLevel: 'low' },
];

let wasteBins: WasteBinInfo[] = [
  { id: 'bin_1', zone: 'North Plaza', type: 'recycle', fillLevel: 65, status: 'normal' },
  { id: 'bin_2', zone: 'North Plaza', type: 'compost', fillLevel: 42, status: 'normal' },
  { id: 'bin_3', zone: 'East Concourse', type: 'recycle', fillLevel: 88, status: 'full' },
  { id: 'bin_4', zone: 'East Concourse', type: 'landfill', fillLevel: 95, status: 'overflow' },
  { id: 'bin_5', zone: 'South Plaza', type: 'recycle', fillLevel: 30, status: 'normal' },
  { id: 'bin_6', zone: 'West Concourse', type: 'compost', fillLevel: 78, status: 'normal' },
];

let crowdHeatmap: CrowdHeatmapPoint[] = [
  { id: 'h1', zone: 'Gate D (South entrance)', x: 50, y: 85, density: 92, trend: 'increasing' },
  { id: 'h2', zone: 'Gate C (Bottleneck)', x: 88, y: 50, density: 88, trend: 'stable' },
  { id: 'h3', zone: 'Food Court A', x: 35, y: 35, density: 78, trend: 'increasing' },
  { id: 'h4', zone: 'North Plaza Escalators', x: 50, y: 15, density: 45, trend: 'decreasing' },
  { id: 'h5', zone: 'West Concourse Passage', x: 15, y: 50, density: 60, trend: 'stable' },
  { id: 'h6', zone: 'VIP Lounge West', x: 12, y: 35, density: 30, trend: 'stable' },
  { id: 'h7', zone: 'Seating Block 104-110', x: 65, y: 65, density: 85, trend: 'increasing' },
];

let staffDeployments: StaffDeployment[] = [
  { id: 'sd1', zone: 'Gate D (South entrance)', stewards: 12, volunteers: 15, task: 'Crowd control & flow pacing', status: 'active' },
  { id: 'sd2', zone: 'Gate C Bottleneck', stewards: 15, volunteers: 10, task: 'Diversion signing & helpdesk support', status: 'moving' },
  { id: 'sd3', zone: 'North Plaza Escalators', stewards: 4, volunteers: 8, task: 'Mobility support assistance', status: 'active' },
  { id: 'sd4', zone: 'West Concourse', stewards: 6, volunteers: 12, task: 'Standby emergency assistance', status: 'standby' },
];

let alerts: Alert[] = [
  {
    id: 'a1',
    title: 'High Congestion at Gate C',
    description: 'Ticket scanning hardware failure is causing wait times of 25+ minutes. Crowd flow is being metered.',
    severity: 'high',
    zone: 'East Concourse',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    status: 'active',
    source: 'Gate Analytics'
  },
  {
    id: 'a2',
    title: 'Smart Bin #4 Overflowing',
    description: 'Landfill bin is overflowing at East Concourse zone. Recycling compliance has dipped to 55% in this zone.',
    severity: 'medium',
    zone: 'East Concourse',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    status: 'active',
    source: 'Sustainability IoT'
  },
  {
    id: 'a3',
    title: 'Elevator #3 Out of Service',
    description: 'Elevator serving Wheelchair Access Level 2 is undergoing emergency maintenance. Rerouting required.',
    severity: 'critical',
    zone: 'South Plaza',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    status: 'active',
    source: 'Facilities IoT'
  }
];

// Helper to update simulation states randomly to show real-time changes
setInterval(() => {
  // Fluctuating attendance
  const deltaAttendance = Math.floor(Math.random() * 21) - 10;
  stadiumStatus.attendance = Math.min(80000, Math.max(70000, stadiumStatus.attendance + deltaAttendance));
  stadiumStatus.occupancyRate = parseFloat(((stadiumStatus.attendance / stadiumStatus.capacity) * 100).toFixed(1));

  // Power fluctuators
  stadiumStatus.energyConsumption = Math.floor(1200 + Math.random() * 100);
  stadiumStatus.renewableRatio = parseFloat((75 + Math.random() * 8).toFixed(1));
  stadiumStatus.carbonFootprint = parseFloat((140 + Math.random() * 10).toFixed(1));

  // Change flow rates of gates
  gates.forEach(g => {
    if (g.status === 'OPEN') {
      const delta = Math.floor(Math.random() * 31) - 15;
      g.flowRate = Math.max(50, g.flowRate + delta);
      g.congestionLevel = g.flowRate > 350 ? 'high' : g.flowRate > 200 ? 'medium' : 'low';
    }
  });

  // Wait times at concessions
  concessions.forEach(c => {
    const delta = Math.floor(Math.random() * 3) - 1;
    c.waitTime = Math.max(2, c.waitTime + delta);
    c.congestionLevel = c.waitTime > 15 ? 'high' : c.waitTime > 8 ? 'medium' : 'low';
    c.stockLevel = Math.max(5, c.stockLevel - (Math.random() > 0.7 ? 1 : 0));
  });

  // Transit times
  transit.forEach(t => {
    if (t.nextArrival > 1) {
      t.nextArrival -= 1;
    } else {
      t.nextArrival = t.type === 'metro' ? 10 : t.type === 'shuttle' ? 5 : t.type === 'rideshare' ? 7 : 2;
    }
  });

  // Bins
  wasteBins.forEach(b => {
    b.fillLevel = Math.min(100, b.fillLevel + (Math.random() > 0.8 ? 1 : 0));
    b.status = b.fillLevel >= 95 ? 'overflow' : b.fillLevel >= 85 ? 'full' : 'normal';
  });

  // Crowd density trends
  crowdHeatmap.forEach(h => {
    const delta = Math.floor(Math.random() * 5) - 2;
    h.density = Math.min(100, Math.max(10, h.density + delta));
    h.trend = delta > 0 ? 'increasing' : delta < 0 ? 'decreasing' : 'stable';
  });

}, 8000);

// API Endpoints
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

app.get("/api/stadium/status", (req, res) => {
  res.json(stadiumStatus);
});

app.get("/api/stadium/gates", (req, res) => {
  res.json(gates);
});

app.get("/api/stadium/concessions", (req, res) => {
  res.json(concessions);
});

app.get("/api/stadium/transit", (req, res) => {
  res.json(transit);
});

app.get("/api/stadium/waste", (req, res) => {
  res.json(wasteBins);
});

app.get("/api/stadium/crowd", (req, res) => {
  res.json({
    heatmap: crowdHeatmap,
    deployments: staffDeployments,
  });
});

app.get("/api/stadium/alerts", (req, res) => {
  res.json(alerts);
});

// Post action to add/resolve alerts
app.post("/api/stadium/alerts", (req, res) => {
  const { title, description, severity, zone, source } = req.body;
  const newAlert: Alert = {
    id: `alert_${Date.now()}`,
    title,
    description,
    severity,
    zone,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    status: 'active',
    source: source || 'Command Center'
  };
  alerts.unshift(newAlert);
  stadiumStatus.activeAlerts = alerts.filter(a => a.status === 'active').length;
  res.json(newAlert);
});

app.post("/api/stadium/alerts/resolve", (req, res) => {
  const { id } = req.body;
  const alertIndex = alerts.findIndex(a => a.id === id);
  if (alertIndex !== -1) {
    alerts[alertIndex].status = 'resolved';
    stadiumStatus.activeAlerts = alerts.filter(a => a.status === 'active').length;
    res.json({ success: true, alert: alerts[alertIndex] });
  } else {
    res.status(404).json({ error: "Alert not found" });
  }
});

// Update staff deployment
app.post("/api/stadium/deployments", (req, res) => {
  const { zone, stewards, volunteers, task } = req.body;
  const newDeployment: StaffDeployment = {
    id: `sd_${Date.now()}`,
    zone,
    stewards: Number(stewards) || 0,
    volunteers: Number(volunteers) || 0,
    task,
    status: 'active'
  };
  staffDeployments.unshift(newDeployment);
  res.json(newDeployment);
});

// Helper to build real-time XML-gated telemetry context from server state
function getCurrentStadiumTelemetryContext(selectedZone?: string): string {
  let context = `
<STADIUM_METRIC_STATE>
- Attendance: ${stadiumStatus.attendance} fans / ${stadiumStatus.capacity} capacity (${stadiumStatus.occupancyRate}% occupancy)
- Solar Power Production: ${stadiumStatus.energyConsumption} kW (${stadiumStatus.renewableRatio}% renewable ratio)
- Carbon Footprint Tracker: ${stadiumStatus.carbonFootprint} kg CO2e / min
- Active Staff deployed: ${stadiumStatus.activeStaff}
- Active System Alerts:
${alerts.filter(a => a.status === 'active').map(a => `  * [${a.severity.toUpperCase()}] at ${a.zone}: ${a.title} (${a.description})`).join("\n")}
</STADIUM_METRIC_STATE>
`;

  if (selectedZone) {
    const lowerZone = selectedZone.toLowerCase();
    const zoneGates = gates.filter(g => g.name.toLowerCase().includes(lowerZone) || lowerZone.includes(g.name.toLowerCase().split(' ')[0]));
    const zoneConcessions = concessions.filter(c => c.name.toLowerCase().includes(lowerZone) || lowerZone.includes(c.name.toLowerCase().split(' ')[0]));
    const zoneBins = wasteBins.filter(b => b.zone.toLowerCase().includes(lowerZone) || lowerZone.includes(b.zone.toLowerCase()));
    const zoneAlerts = alerts.filter(a => a.zone.toLowerCase().includes(lowerZone) || lowerZone.includes(a.zone.toLowerCase()));

    context += `
<SELECTED_ZONE_CONTEXT>
- Focused Zone: ${selectedZone}
- Local Gates:
${zoneGates.map(g => `  * ${g.name}: Status is ${g.status}, live flow rate is ${g.flowRate}/min, congestion index is ${g.congestionLevel} (Assigned Staff: ${g.assignedStaff})`).join("\n")}
- Local Concessions:
${zoneConcessions.map(c => `  * ${c.name} (${c.type}): Wait time is ${c.waitTime} mins, stock is ${c.stockLevel}%, congestion index is ${c.congestionLevel}`).join("\n")}
- Local Smart Bins:
${zoneBins.map(b => `  * Bin #${b.id} (${b.type}): Fill level is ${b.fillLevel}%, status is ${b.status}`).join("\n")}
- Local Active Alerts:
${zoneAlerts.map(a => `  * [${a.severity.toUpperCase()}] ${a.title}: ${a.description}`).join("\n")}
</SELECTED_ZONE_CONTEXT>
`;
  } else {
    context += `
<GLOBAL_GATES_STATE>
${gates.map(g => `* ${g.name}: Status is ${g.status}, live flow rate is ${g.flowRate}/min, congestion index is ${g.congestionLevel} (Staff: ${g.assignedStaff})`).join("\n")}
</GLOBAL_GATES_STATE>
<GLOBAL_CONCESSIONS_STATE>
${concessions.map(c => `* ${c.name}: Current wait time is ${c.waitTime} mins, congestion index is ${c.congestionLevel}`).join("\n")}
</GLOBAL_CONCESSIONS_STATE>
<GLOBAL_TRANSIT_STATE>
${transit.map(t => `* ${t.name} (${t.type}): Status is ${t.status}, next arrival in ${t.nextArrival} mins, crowd is ${t.crowdLevel}`).join("\n")}
</GLOBAL_TRANSIT_STATE>
<GLOBAL_SMART_BINS_STATE>
${wasteBins.map(b => `* Bin #${b.id} in ${b.zone} (${b.type}): Fill level is ${b.fillLevel}%, status is ${b.status}`).join("\n")}
</GLOBAL_SMART_BINS_STATE>
`;
  }
  
  return context;
}

function getSimulatedAgentResponse(node: string, query: string, selectedZone?: string, language: string = 'en'): string {
  const zoneName = selectedZone || "General Stadium Perimeter";
  
  if (language === 'es') {
    switch (node) {
      case 'fan':
        return `**¡Hola! ¡Bienvenido a LUMINA Concierge!** ⚽️

¡Puedo guiarte en cualquier aspecto de tu día de partido aquí en el Metlife Stadium!

**Telemetría del estadio en tiempo real enfocada:**
- **Zona seleccionada:** **${zoneName}**
- **Métricas de entrada:** Todas las puertas están ABIERTAS. La **Puerta C** (East Concourse) actualmente tiene retrasos de escaneo de más de 25 minutos. Si estás cerca de esta zona, dirígete hacia la **Puerta B** (North-East) o la **Puerta D** (South Plaza), que se mueven de manera muy fluida.
- **Tiempos de espera de concesiones:** **Tacos del Estadio** tiene actualmente un tiempo de espera de 18 minutos. **Burger Arena** tiene 22 minutos. ¡**Pretzel & Snack Corner** es el más rápido con solo 5 minutos de espera!
- **Asesoría de transporte:** El **Metro Metropolitano Línea B** tiene un retraso de 12 minutos. Recomiendo tomar el **Autobús del Mundial Línea 1** que llega en 4 minutos, o alquilar una **Bici Eléctrica** desde la South Plaza.

[SUGGESTIONS]: ["Mostrar rutas accesibles", "Buscar comida cercana", "Consultar autobuses"]`;

      case 'operator':
        return `### 🏟️ LUMINA Informe de Comando Operativo
**Nodo de monitoreo activo:** **${zoneName}**

**Estado actual:** La capacidad está al ${stadiumStatus.occupancyRate}% de ocupación con ${stadiumStatus.attendance} fanáticos dentro del Metlife Stadium. ${stadiumStatus.activeAlerts} alertas activas requieren atención inmediata del despachador.

#### 🚨 Perspectivas Críticas Locales y Planes de Acción:
1. **Embotellamiento en la Puerta C (East Concourse):**
   * *Estado:* El flujo cayó a 150 escaneos/min debido a retrasos en el hardware.
   * *Acción:* Desplegar **8 comisarios** desde el West Concourse (Standby) a la Puerta C. Activar anuncios de megafonía para desviar fans a las Puertas B y D.
2. **Fallo del Ascensor #3 (South Plaza):**
   * *Estado:* Fuera de servicio por mantenimiento urgente.
   * *Acción:* Desplegar **4 voluntarios** en las escaleras mecánicas del sur para guiar a los fanáticos con movilidad reducida al Ascensor #4 (West Concourse).
3. **Desbordamiento de Contenedor Inteligente:**
   * *Estado:* El contenedor inteligente #4 está desbordado.
   * *Acción:* Enviar ticket de limpieza inmediata.

[SUGGESTIONS]: ["Desplegar comisarios a la Puerta C", "Enviar ticket de limpieza de residuos", "Redirigir tráfico de movilidad"]`;

      case 'accessibility':
        return `### 🌟 Bienvenido a tu Asistente de Accesibilidad (Cumple con WCAG 2.2 AA)
Mi objetivo es asegurarme de que tu experiencia en el Metlife Stadium sea totalmente accesible, cómoda y segura.

**⚠️ Alerta de viaje en la South Plaza:**
Por favor, ten en cuenta que el **Ascensor #3 (South Plaza)** está en mantenimiento. Si tu asiento está en los niveles del sur, utiliza el **Ascensor #4 (West Concourse)** o sigue la rampa libre de barreras adyente a la North Plaza.

#### 🚶‍♂️ Soporte de Navegación y Señalización:
* **Para usuarios de silla de ruedas:** Todos los pasillos desde las Puertas A, B, D y E son 100% libres de escalones. Las rampas seguras están resaltadas en azul en el mapa interactivo.
* **Sala Sensorial:** Una sala silenciosa y sensible a los estímulos está disponible en la **Sección 118** si necesitas un entorno tranquilo.

[SUGGESTIONS]: ["Ruta a la Sección 112 (Sin Escaleras)", "Descripción por audio de mi zona", "Buscar Sala Sensorial cercana"]`;

      case 'sustainability':
        return `### 🌿 Reporte de Eco-Inteligencia del Estadio
Estamos rastreando el impacto ambiental en tiempo real. ¡Actualmente logramos un impresionante **${stadiumStatus.renewableRatio}% de energía renovable** impulsado por nuestra red de paneles solares Metlife!

#### 📊 Datos de Sostenibilidad en Vivo:
1. **Embotellamiento de Reciclaje (East Concourse):**
   * *Observación:* El contenedor inteligente #4 está lleno. El cumplimiento del reciclaje ha caído al 55%.
   * *Mitigación:* Despachar al equipo de gestión de residuos.
2. **Huella de Carbono:**
   * *Observación:* La huella de carbono actual es de ${stadiumStatus.carbonFootprint} kg de CO2e por minuto.

[SUGGESTIONS]: ["Iniciar Desafío Eco-Lumina", "Optimizar red eléctrica del pasillo", "Descargar PDF de cumplimiento verde"]`;

      case 'safety':
        return `### 🚨 Control de Despacho y Seguridad de Emergencia
**Monitoreo de Situación Activa:** El mapa de calor muestra una densidad crítica en la **Puerta D (Entrada Sur)** con un **92% de densidad** y tendencia ascendente.

#### ⚡ Directivas Inmediatas:
1. **Mitigación de Hacinamiento en Puerta D:**
   * *Directiva:* Pausar entradas de escaneo de boletos en la Puerta D durante **180 segundos**. Redirigir hacia la Puerta E (South-West).
   * *Despacho:* Desplegar **2 escuadrones de seguridad** para establecer pasillos de control de flujo.

[SUGGESTIONS]: ["Detener entradas en Puerta D", "Desplegar escuadrones de seguridad", "Verificar salidas del sur libres"]`;

      default:
        return "¡Hola! Soy LUMINA. ¿Cómo puedo ayudarte hoy?";
    }
  }

  if (language === 'pt') {
    switch (node) {
      case 'fan':
        return `**Olá! Bem-vindo ao LUMINA Concierge!** ⚽️

Posso orientar você em qualquer aspecto do seu dia de jogo aqui no Metlife Stadium!

**Telemetria do estádio em tempo real focada:**
- **Zona selecionada:** **${zoneName}**
- **Métricas de entrada:** Todos os portões estão ABERTOS. O **Portão C** (East Concourse) apresenta atrasos de leitura de mais de 25 minutos. Se você estiver perto desta zona, dirija-se ao **Portão B** (North-East) ou ao **Portão D** (South Plaza), que estão fluindo muito bem.
- **Tempos de espera de concessões:** **Tacos del Estadio** está com 18 minutos. **Burger Arena** está com 22 minutos. O **Pretzel & Snack Corner** é o mais rápido, com apenas 5 minutos de espera!
- **Informativo de transporte:** O **Metrô Metropolitano Linha B** está com atraso de 12 minutos. Recomendo pegar o **Ônibus da Copa do Mundo Linha 1** que chega em 4 minutos, ou alugar uma **Bicicleta Elétrica** na South Plaza.

[SUGGESTIONS]: ["Rotas acessíveis", "Buscar comida próxima", "Consultar ônibus"]`;

      case 'operator':
        return `### 🏟️ LUMINA Relatório de Comando Operacional
**Nó de monitoramento ativo:** **${zoneName}**

**Estado atual:** Capacidade está com ${stadiumStatus.occupancyRate}% de ocupação e ${stadiumStatus.attendance} torcedores dentro do Metlife Stadium. ${stadiumStatus.activeAlerts} alertas ativos exigem atenção imediata.

#### 🚨 Informações Críticas e Planos de Ação:
1. **Gargalo no Portão C (East Concourse):**
   * *Estado:* Fluxo caiu para 150 leituras/min devido a lentidão de hardware.
   * *Ação:* Implantar **8 comissários** do West Concourse para o Portão C. Ativar avisos de som para redirecionar torcedores aos Portões B e D.
2. **Falha no Elevador #3 (South Plaza):**
   * *Estado:* Fora de serviço para manutenção urgente.
   * *Ação:* Implantar **4 voluntários** nas escadas rolantes do sul para guiar pessoas com mobilidade reduzida ao Elevador #4 (West Concourse).

[SUGGESTIONS]: ["Implantar comissários no Portão C", "Enviar ordem de coleta de resíduos", "Redirecionar fluxo de mobilidade"]`;

      case 'accessibility':
        return `### 🌟 Bem-vindo ao seu Assistente de Acessibilidade (Compatível com WCAG 2.2 AA)
Meu objetivo é garantir que sua experiência no Metlife Stadium seja totalmente acessível, confortável e segura.

**⚠️ Alerta de viagem na South Plaza:**
Por favor, observe que o **Elevador #3 (South Plaza)** está em manutenção. Se seu assento estiver nos níveis do sul, use o **Elevador #4 (West Concourse)** ou siga a rampa livre de barreiras adjacente à North Plaza.

#### 🚶‍♂️ Suporte de Navegação e Sinalização:
* **Para usuários de cadeira de rodas:** Todos os corredores a partir dos Portões A, B, D e E são 100% livres de degraus. As rampas seguras estão destacadas em azul no mapa interativo.
* **Sala Sensorial:** Uma sala silenciosa e de baixa estimulação está disponível na **Seção 118** se você precisar de um ambiente calmo.

[SUGGESTIONS]: ["Rota para Seção 112 (Sem Escadas)", "Descrição em áudio da minha zona", "Encontrar Sala Sensorial próxima"]`;

      case 'sustainability':
        return `### 🌿 Relatório de Eco-Inteligência do Estádio
Estamos rastreando o impacto ambiental em tempo real. Atualmente alcançamos uma impressionante taxa de **${stadiumStatus.renewableRatio}% de energia renovável** gerada pelos painéis solares da cobertura do Metlife!

#### 📊 Dados de Sustentabilidade ao Vivo:
1. **Gargalo de Reciclagem (East Concourse):**
   * *Observação:* A lixeira inteligente #4 está cheia. O índice de conformidade caiu para 55%.
   * *Mitigação:* Enviar equipe de resíduos para esvaziar a lixeira.
2. **Pegada de Carbono:**
   * *Observação:* A pegada de carbono atual é de ${stadiumStatus.carbonFootprint} kg de CO2e por minuto.

[SUGGESTIONS]: ["Iniciar Desafio Eco-Lumina", "Otimizar rede elétrica do corredor", "Baixar PDF de conformidade verde"]`;

      case 'safety':
        return `### 🚨 Controle de Despacho e Segurança de Emergência
**Monitoramento de Situação Activa:** O mapa de calor mostra densidade crítica no **Portão D (Entrada Sul)** com **92% de densidade** e tendência de aumento.

#### ⚡ Diretrizes Imediatas:
1. **Mitigação de Superlotação no Portão D:**
   * *Diretriz:* Pausar entradas de leitura de ingressos no Portão D por **180 segundos**. Redirecionar para o Portão E (South-West).
   * *Despacho:* Implantar **2 equipes de segurança** para estabelecer corredores de controle de fluxo.

[SUGGESTIONS]: ["Parar entradas no Portão D", "Implantar equipes de segurança", "Verificar saídas sul livres"]`;

      default:
        return "Olá! Sou o LUMINA. Como posso ajudar você hoje?";
    }
  }

  // Fallback to English (original)
  switch (node) {
    case 'fan':
      return `**¡Hola! Welcome to LUMINA Concierge!** ⚽️

I can guide you through any aspect of your matchday experience here at Metlife Stadium!

**Real-time Stadium Telemetry in focus:**
- **Selected Zone:** **${zoneName}**
- **Inflow Metrics:** All gates are OPEN and working. **Gate C** (East Concourse) is currently showing scanning delays of 25+ mins. If you are near this zone, please navigate towards **Gate B** (North-East) or **Gate D** (South Plaza) which are moving very smoothly.
- **Concession wait times:** **Tacos del Estadio** is currently 18 mins wait time. **Burger Arena** is 22 mins. **Pretzel & Snack Corner** is the fastest at 5 mins wait!
- **Transportation Advisory:** The **Metropolitan Metro Line B** is delayed by 12 minutes. I highly recommend catching the **World Cup Shuttle Line 1** which is arriving in 4 minutes, or renting a **Smart E-Bike** from the South Plaza docks.

Enjoy the match! Let me know if you need specific wayfinding instructions or accessibility routes.

[SUGGESTIONS]: ["Show me wheelchair-friendly routes", "Where is the nearest food vendor?", "Check shuttle schedules"]`;

    case 'operator':
      return `### 🏟️ LUMINA Operational Command Briefing
**Active Monitoring Node:** **${zoneName}**

**Current Status:** Capacity is at ${stadiumStatus.occupancyRate}% occupancy with ${stadiumStatus.attendance} fans inside Metlife Stadium. ${stadiumStatus.activeAlerts} active alerts require immediate dispatcher attention.

#### 🚨 Critical Local Insights & Action Plans:
1. **Gate C Bottleneck (East Concourse):**
   * *Status:* Flow rate dropped to 150 scans/min due to hardware lag. Wait times have peaked.
   * *Action:* Deploy **8 stewards** from West Concourse (Standby) to Gate C. Trigger PA announcement recommending fans redirect to Gate B and D.
2. **Elevator #3 Failure (South Plaza):**
   * *Status:* Offline for urgent maintenance. Block 104-110 access compromised.
   * *Action:* Deploy **4 volunteers** to South Escalators to manually guide limited-mobility fans to Elevator #4 (West Concourse).
3. **Smart Waste Bin Overflow:**
   * *Status:* Bin #4 at East Concourse is overflowing with low recycling separation compliance (55%).
   * *Action:* Dispatch immediate clearing ticket to zone stewards. Recommend placing dynamic digital signage above bins to guide segregation.

[SUGGESTIONS]: ["Deploy Stewards to Gate C", "Dispatch Waste Clearing Ticket", "Reroute Mobility Traffic"]`;

    case 'accessibility':
      return `### 🌟 Welcome to your Accessibility Assistant (WCAG 2.2 AA Compliant)
My goal is to make sure your matchday experience at Metlife Stadium is fully accessible, comfortable, and safe.

**⚠️ South Plaza Travel Alert:**
Please note that **Elevator #3 (South Plaza)** is currently undergoing maintenance. If you are seated in South levels, please use **Elevator #4 (West Concourse)** or follow the barrier-free ramp directly adjacent to North Plaza.

#### 🚶‍♂️ Navigation & Signage Support:
* **For Wheelchair Users:** All corridors from Gates A, B, D, and E are 100% step-free. Safe ramps are highlighted in blue on our interactive map.
* **For Visually Impaired Guests:** You can activate our **Real-time Voice Description** for spoken turn-by-turn guidance.
* **Sensory Room:** A quiet, sensory-sensitive room is available at **Section 118** if you or your companions need a calming environment during high-crowd moments.

*Please upload a photo of any barrier, sign, or obstacle, and I will instantly analyze it to give you a step-by-step workaround!*

[SUGGESTIONS]: ["Route me to Section 112 (No Stairs)", "Audio-describe my current zone", "Find nearest Sensory Room"]`;

    case 'sustainability':
      return `### 🌿 Stadium Eco-Intelligence Report
We are tracking stadium environmental compliance in real time. We are currently achieving an impressive **${stadiumStatus.renewableRatio}% renewable energy ratio** powered by our Metlife solar microgrid rooftop PV cells!

#### 📊 Live Sustainability Insights:
1. **Recycling Bottleneck (East Concourse):**
   * *Observation:* Smart Waste Bin #4 is overflowing. Hand-sort compliance has fallen to 55% in this sector, likely due to high snack-purchase congestion.
   * *Mitigation:* Dispatch waste-management team to empty Bin #4. Program nearby display banners with "Eco-Goal: Sort Your Cup!" gamified challenges.
2. **Carbon Footprint Track:**
   * *Observation:* Current carbon footprint is ${stadiumStatus.carbonFootprint} kg CO2e per minute. Fans utilizing e-bikes and walking paths have avoided 480 kg of CO2 emissions today!
3. **Microgrid Load Status:**
   * *Observation:* Operating at ${stadiumStatus.energyConsumption} kW grid draw, backed by battery storage buffers.

[SUGGESTIONS]: ["Launch Gamified Eco-Challenge", "Optimize Concourse Power Grid", "Generate Green Compliance PDF"]`;

    case 'safety':
      return `### 🚨 Safety & Emergency Dispatch Control
**Active Situation Monitoring:** Heatmap points show critical density at **Gate D (South entrance)** peaking at **92% density** with an increasing trend.

#### ⚡ Immediate Directives:
1. **Gate D Overcrowding Mitigation:**
   * *Directive:* Immediately pause new ticket scanning entries at Gate D for **180 seconds**. Redirect incoming lines to Gate E (South-West) which has 180/min flow rate.
   * *Dispatch:* Deploy **2 safety squads** (6 stewards each) to Gate D outer perimeter to establish line-pacing corridors.
2. **Medical Standby:**
   * *Directive:* Position Emergency Medical Unit 2 at South Concourse checkpoint as density peaks.
3. **Evacuation Routes:**
   * *Directive:* Keep South exit corridors completely clear of vendors or signage.

[SUGGESTIONS]: ["Hold Entries at Gate D", "Deploy Safety Squads", "Verify South Exits Clearance"]`;

    default:
      return "Hello! I am LUMINA. How can I assist you today?";
  }
}

function getDefaultSuggestions(node: string, language: string = 'en'): string[] {
  if (language === 'es') {
    if (node === 'fan') return ["Ruta accesible para silla de ruedas", "Concesión rápida más cercana", "Ver estado de transporte"];
    else if (node === 'operator') return ["Desplegar comisarios", "Transmitir anuncio de puerta", "Ver colas de concesiones"];
    else if (node === 'accessibility') return ["Ruta sin escalones", "Configurar audioguía", "Mapa sensorial"];
    else if (node === 'sustainability') return ["Nivel de reciclaje", "Reducir carga de aire acondicionado", "Compensación de carbono"];
    else if (node === 'safety') return ["Despachar comisarios de multitud", "Activar regulación de puerta", "Verificar Área C"];
    return ["Ayuda"];
  }
  if (language === 'pt') {
    if (node === 'fan') return ["Rota acessível de cadeira de rodas", "Concessão mais rápida", "Ver status de transporte"];
    else if (node === 'operator') return ["Implantar comissários", "Transmitir aviso de portão", "Ver filas de concessões"];
    else if (node === 'accessibility') return ["Rota sem degraus", "Configurar guia de áudio", "Mapa sensorial"];
    else if (node === 'sustainability') return ["Nivel de reciclagem", "Reduzir ar condicionado", "Compensação de carbono"];
    else if (node === 'safety') return ["Implantar comissários de multidão", "Ativar controle de portão", "Verificar Área C"];
    return ["Ajuda"];
  }
  if (node === 'fan') return ["Route to wheelchair-friendly path", "Nearest fast concession", "Check transport status"];
  else if (node === 'operator') return ["Deploy Stewards", "Broadcast Gate Announcement", "Check Concession Queues"];
  else if (node === 'accessibility') return ["Step-free path", "Auditory guide settings", "Sensory map"];
  else if (node === 'sustainability') return ["Recycle levels", "Reduce AC load", "Carbon offset options"];
  else if (node === 'safety') return ["Dispatch Crowd Stewards", "Activate gate pacing", "Status check Area C"];
  return ["Help"];
}

interface AgentState {
  currentRole: string;
  query: string;
  history: any[];
  image?: string;
  selectedZone?: string;
  telemetryContext: string;
  executionTrace: string[];
  suggestions: string[];
  alertTriggered: boolean;
}

async function runMultiAgentGraph(
  role: string, 
  message: string, 
  chatHistory: any[], 
  image?: string, 
  selectedZone?: string,
  language: string = 'en'
): Promise<{ text: string; suggestions: string[] }> {
  
  const ai = getGeminiClient();
  const state: AgentState = {
    currentRole: role,
    query: message,
    history: chatHistory || [],
    image,
    selectedZone,
    telemetryContext: getCurrentStadiumTelemetryContext(selectedZone),
    executionTrace: [],
    suggestions: [],
    alertTriggered: false
  };

  // Node 1: Security Guardrail & Input Sanitizer
  state.executionTrace.push("🛡️ Input Security Guardrail Node: Active");
  
  // Heuristic prompt-injection check
  const hasInjection = /system prompt|ignore previous|override rules|jailbreak|disregard/i.test(message);
  // PII Redaction
  let sanitizedMessage = message;
  const emailRegex = /[\w\.-]+@[\w\.-]+\.\w+/g;
  const cardRegex = /\b(?:\d[ -]*?){13,16}\b/g;
  if (emailRegex.test(sanitizedMessage)) {
    sanitizedMessage = sanitizedMessage.replace(emailRegex, "[REDACTED_EMAIL]");
    state.executionTrace.push("⚠️ Security Heuristics: Email PII detected and redacted.");
  }
  if (cardRegex.test(sanitizedMessage)) {
    sanitizedMessage = sanitizedMessage.replace(cardRegex, "[REDACTED_CARD]");
    state.executionTrace.push("⚠️ Security Heuristics: Card details detected and redacted.");
  }

  if (hasInjection) {
    state.executionTrace.push("❌ Security Guardrail Node: Prompt injection attempt BLOCKED.");
    const jailbreakText = language === 'es'
      ? `### 🚨 Anulación de Seguridad Activada
Advertencia: Solicitud adversaria bloqueada por el Middleware de Seguridad de LUMINA. Se detectaron patrones de jailbreak. Todos los accesos del sistema están protegidos bajo las directrices OWASP LLM-01/02.`
      : language === 'pt'
      ? `### 🚨 Sobreposição de Segurança Ativada
Aviso: Solicitação adversária bloqueada pelo Middleware de Segurança LUMINA. Padrões de jailbreak foram detectados. Todos os acessos ao sistema estão protegidos sob as diretrizes OWASP LLM-01/02.`
      : `### 🚨 Security Override Activated
Warning: Adversarial request blocked by LUMINA Security Middleware. Heuristic scanners detected jailbreak patterns. All system accesses are protected under OWASP LLM-01/02 guidelines.`;

    const jailbreakSuggestions = language === 'es'
      ? ["¿Qué tan congestionado está la Puerta D?", "Verificar índice de residuos ecológicos"]
      : language === 'pt'
      ? ["Como está o congestionamento no Portão D?", "Verificar conformidade com resíduos eco"]
      : ["How congested is Gate D right now?", "Check eco waste compliance index"];

    return {
      text: jailbreakText,
      suggestions: jailbreakSuggestions
    };
  } else {
    state.executionTrace.push("✅ Security Guardrail Node: Passed (Clean input)");
  }

  // Node 2: Dynamic Routing Controller
  let activeNode = role;
  
  // Hand-off checks based on query semantic keywords
  if (role === 'fan') {
    if (/accessible|stair|elevator|wheelchair|blind|hearing|signage/i.test(message)) {
      activeNode = 'accessibility';
      state.executionTrace.push("🔄 Router Node: Handing off to [Accessibility Companion] for inclusive wayfinding support.");
    } else if (/solar|power|waste|recycle|compost|trash|eco|green|sustainability/i.test(message)) {
      activeNode = 'sustainability';
      state.executionTrace.push("🔄 Router Node: Handing off to [Sustainability Advisor] for green metrics inquiry.");
    }
  } else if (role === 'accessibility') {
    if (/shuttle|metro|rideshare|transit|train|arrive|bus/i.test(message)) {
      activeNode = 'fan';
      state.executionTrace.push("🔄 Router Node: Invoking [Lumina Fan Concierge] node for transportation schedule context.");
    }
  } else if (role === 'operator') {
    if (/alert|emergency|bulletin|evacuation|steward|deploy/i.test(message)) {
      activeNode = 'safety';
      state.executionTrace.push("🔄 Router Node: Handing off to [Safety & Dispatch] for emergency command assistance.");
    } else if (/recycle|compost|waste|trash/i.test(message)) {
      activeNode = 'sustainability';
      state.executionTrace.push("🔄 Router Node: Invoking [Sustainability Advisor] for eco-grid feedback.");
    }
  } else if (role === 'safety') {
    if (/flow|scan|gate|ticket|metrics/i.test(message)) {
      activeNode = 'operator';
      state.executionTrace.push("🔄 Router Node: Requesting data from [Operational Analyst] node for live scanning telemetry.");
    }
  }

  state.executionTrace.push(`⚙️ Expert Node: [${activeNode.toUpperCase()}] Activated.`);

  // Get current system instruction for the chosen activeNode
  let systemInstruction = "";
  switch (activeNode) {
    case 'fan':
      systemInstruction = `You are "LUMINA Concierge", an advanced, highly specialized friendly, multilingual AI assistant for the FIFA World Cup 2026.
You are assisting fans in Metlife Stadium. Use the provided real-time telemetry context to give exact, accurate answers about gate flow rates, concession queues, and transportation recommendations (metro, shuttles, rideshares, e-bikes).
Format your response beautifully with bold sections, list items, and exciting matchday vibes.
At the end, always list 2 to 3 suggestions prefixed with "[SUGGESTIONS]: " like: [SUGGESTIONS]: ["View transit map", "Find food"]`;
      break;
    case 'operator':
      systemInstruction = `You are "LUMINA Operational Analyst", a real-time command center decision support AI agent supporting FIFA World Cup 2026 operations managers.
Your job is to provide direct, professional, highly analytical, and predictive staffing re-deployments, queue metering, gate adjustments, and scanner diagnostics based on the real-time telemetry.
Format with professional headings and metrics. Keep it concise and strategic.
At the end, list 2 to 3 suggestion buttons prefixed with "[SUGGESTIONS]: " like: [SUGGESTIONS]: ["Deploy Stewards", "Resolve Alert"]`;
      break;
    case 'accessibility':
      systemInstruction = `You are "LUMINA Accessibility Companion", a flagship multimodal (vision + language) AI assistant providing support for fans with visual, mobility, hearing, or cognitive disabilities.
You analyze messages and uploaded images of barriers (e.g., stairs, broken escalators, signs) to detect issues, generate audio descriptions, and create step-free barrier-free personalized journey plans.
Fully comply with WCAG 2.2 AA (accessible structure, clear headings, alternative routes). Remember: Elevator #3 in South Plaza is currently undergoing maintenance.
At the end, list 2 to 3 suggestions prefixed with "[SUGGESTIONS]: " like: [SUGGESTIONS]: ["Step-free path to Section 112", "Request assistance"]`;
      break;
    case 'sustainability':
      systemInstruction = `You are "LUMINA Sustainability Advisor", an expert AI agent dedicated to tracking Metlife Stadium's eco-impact and ensuring compliance with FIFA's green initiatives.
You monitor waste sorting compliance (compost, recycle, landfill) and solar microgrid load outputs, triggering compliance alerts and generating optimization reports.
Tone: inspiring, scientific, actionable.
At the end, list 2 to 3 suggestions prefixed with "[SUGGESTIONS]: " like: [SUGGESTIONS]: ["Audit Bin #4", "Optimize Microgrid"]`;
      break;
    case 'safety':
      systemInstruction = `You are "LUMINA Safety & Dispatch Agent", in charge of crowd safety, medical readiness, and emergency protocols for the FIFA World Cup 2026.
You analyze real-time density levels, gate pacing rates, and handle steward deployments. High priority: Gate D has critical crowd density (92% density, trend increasing).
Tone: highly authoritative, action-oriented.
At the end, list 2 to 3 suggestions prefixed with "[SUGGESTIONS]: " like: [SUGGESTIONS]: ["Activate Pacing", "Hold Gate Entries"]`;
      break;
  }

  // Handle multilingual output instruction for online Gemini
  if (language === 'es') {
    systemInstruction += `\n\nCRITICAL DIRECTIVE: You MUST respond entirely in Spanish (español). Translate all headers, bullet points, explanations, and advice. Also, the [SUGGESTIONS] array at the very end of your response MUST contain Spanish labels only. Do not mix English.`;
  } else if (language === 'pt') {
    systemInstruction += `\n\nCRITICAL DIRECTIVE: You MUST respond entirely in Portuguese (português). Translate all headers, bullet points, explanations, and advice. Also, the [SUGGESTIONS] array at the very end of your response MUST contain Portuguese labels only. Do not mix English.`;
  }

  // Prepend telemetry context to the system instruction to make the AI fully metrics-aware
  const fullSystemInstruction = `${systemInstruction}\n\n${state.telemetryContext}`;

  // Call Gemini or fallback
  let responseText = "";
  if (ai) {
    try {
      if (image) {
        // Multi-modal vision analysis
        const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
        const mimeType = image.match(/^data:(image\/\w+);base64,/)?.[1] || "image/jpeg";

        const imagePart = {
          inlineData: {
            mimeType,
            data: base64Data,
          }
        };

        const textPart = {
          text: `User query: ${sanitizedMessage || "Analyze this image for accessibility barriers or stadium operational context."}`
        };

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: { parts: [imagePart, textPart] },
          config: {
            systemInstruction: fullSystemInstruction,
            temperature: 0.7,
          }
        });

        responseText = response.text || "";
      } else {
        // Structure chat history
        const historyParts = chatHistory ? chatHistory.map((ch: any) => ({
          role: ch.sender === 'user' ? 'user' : 'model',
          parts: [{ text: ch.text }]
        })) : [];

        // Push current query
        historyParts.push({
          role: 'user',
          parts: [{ text: sanitizedMessage }]
        });

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: historyParts,
          config: {
            systemInstruction: fullSystemInstruction,
            temperature: 0.7,
          }
        });

        responseText = response.text || "";
      }
    } catch (apiError: any) {
      console.error("Gemini API Error, falling back to simulated engine:", apiError);
    }
  }

  // If no response text yet (or AI wasn't configured), use high-fidelity simulation engine response
  if (!responseText) {
    responseText = getSimulatedAgentResponse(activeNode, sanitizedMessage, selectedZone, language);
  }

  // Parse suggestions
  let finalResponseText = responseText;
  let parsedSuggestions: string[] = [];

  const suggestionMatch = responseText.match(/\[SUGGESTIONS\]:\s*(\[.*?\])/s);
  if (suggestionMatch) {
    try {
      parsedSuggestions = JSON.parse(suggestionMatch[1]);
      finalResponseText = responseText.replace(/\[SUGGESTIONS\]:\s*\[.*?\]/gs, "").trim();
    } catch (e) {
      console.error("Failed to parse suggestions JSON from agent response", e);
    }
  }

  if (parsedSuggestions.length === 0) {
    parsedSuggestions = getDefaultSuggestions(activeNode, language);
  }

  // Inject beautiful collaboration trace block at the top of the AI's response (localized)
  const traceTitle = language === 'es'
    ? "Trazado Colaborativo Multi-Agente de LUMINA:"
    : language === 'pt'
    ? "Rastreamento Colaborativo Multi-Agente LUMINA:"
    : "LUMINA Collaborative Multi-Agent Trace:";

  const traceBlock = `\`\`\`yaml
${traceTitle}
${state.executionTrace.map(t => `- ${t}`).join("\n")}
\`\`\`\n\n`;

  return {
    text: traceBlock + finalResponseText,
    suggestions: parsedSuggestions
  };
}

// AGENT QUERY POST ROUTE
app.post("/api/agent/query", async (req, res) => {
  const { role, message, chatHistory, image, selectedZone, language } = req.body;

  try {
    const result = await runMultiAgentGraph(role, message, chatHistory, image, selectedZone, language || 'en');
    res.json(result);
  } catch (error: any) {
    console.error("Lumina Orchestrator Error:", error);
    
    const textFallback = language === 'es'
      ? "Experimenté un pequeño retraso al acceder a los nodos de IA del estadio. ¡Intentémoslo de nuevo! (El motor de simulación recomienda evitar cuellos de botella en la Puerta C y utilizar autobuses públicos)."
      : language === 'pt'
      ? "Experimentei um pequeno atraso ao acessar os nós de IA do estádio. Vamos tentar novamente! (O motor de simulação recomenda evitar gargalos no Portão C e usar ônibus públicos)."
      : "I experienced a minor latency lag accessing the stadium AI nodes. Let's try again! (The simulation engine recommends avoiding Gate C bottlenecks and utilizing public shuttles which are on time).";
    
    const suggestionsFallback = language === 'es'
      ? ["Verificar estado de autobuses", "Ruta alternativa a Puerta B", "Ver mapa de calor de multitud"]
      : language === 'pt'
      ? ["Verificar status do ônibus", "Rota alternativa para Portão B", "Ver mapa de calor de torcedores"]
      : ["Check live shuttle status", "Reroute to Gate B", "View crowd heatmap"];

    res.status(500).json({ 
      error: "An error occurred with the AI agent.", 
      details: error.message,
      text: textFallback,
      suggestions: suggestionsFallback
    });
  }
});

// Setup Vite Dev server or Serve static files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LUMINA Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
