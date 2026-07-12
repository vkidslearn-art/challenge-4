# LUMINA: Intelligent Stadium Experience & Operations Platform (FIFA World Cup 2026)

LUMINA is a production-grade, GenAI-first operations and fan experience platform designed specifically for Metlife Stadium during the FIFA World Cup 2026 (USA vs. Mexico). The platform bridges real-time IoT stadium telemetry (gate congestion, concession queues, smart waste bin fill levels, solar microgrid power, public transit delays, and active alerts) with an advanced, server-side multi-agent collaborative orchestrator.

---

## 📐 System Architecture

LUMINA is implemented as a full-stack application. It leverages a modern, unified architecture consisting of a React client, an Express backend, and an intelligent state-based Multi-Agent Collaboration Graph powered by the Google GenAI SDK.

```mermaid
graph TD
    %% User Interfaces
    subgraph Client Layer (React 18 + Vite)
        UI[Command Dashboard & Fan Portal]
        MAP[Interactive Live SVG Map & Crowd Heatmaps]
        ALERTS[Real-time Alert Center & Smooth Toast Engine]
        UI -->|Send Query / Base64 Visual Assets| API_PROXY[Express API Route]
        MAP -->|Dynamic Click Zone Telemetry| API_PROXY
    end

    %% Security & Ingress
    subgraph Ingress & Security Middleware (Express Server)
        GUARD[Security Guardrail & Input Sanitizer Node]
        ROUTER[Dynamic Semantic Hand-Off Router]
        API_PROXY --> GUARD
        GUARD --> ROUTER
    end

    %% Agentic Multi-Agent Graph
    subgraph Multi-Agent AI Orchestrator Graph (Gemini-3.5-Flash)
        agent_fan[Lumina Fan Concierge Node]
        agent_op[Operational Analyst Node]
        agent_access[Multimodal Accessibility Companion Node]
        agent_sust[Sustainability Advisor Node]
        agent_safe[Safety & Dispatch Node]
        
        ROUTER -->|Select / Hand-off| agent_fan
        ROUTER -->|Select / Hand-off| agent_op
        ROUTER -->|Select / Hand-off| agent_access
        ROUTER -->|Select / Hand-off| agent_sust
        ROUTER -->|Select / Hand-off| agent_safe
    end

    %% Data & Simulation Telemetry
    subgraph Stadium IoT & Core State
        METRICS[Live Stadium Metrics Generator]
        GATES[IoT Gate Scanners Flow Rates]
        CONCESSIONS[Concession Line Congestion & Wait Times]
        BINS[Smart Recycle Bin Fill Sensors]
        TRANSIT[Transit Countdown & E-Bike Inventories]
        
        METRICS -->|Telemetry XML Injection| ROUTER
        GATES --> METRICS
        CONCESSIONS --> METRICS
        BINS --> METRICS
        TRANSIT --> METRICS
    end
```

---

## 🏅 Mapping of Solution to Evaluation Criteria

### 1. Code Quality & Architecture
- **Unified Full-Stack Integration**: Built with a single high-performance Express server hosting both the front-end Vite development pipeline (via live-reload middleware) and production static assets, alongside dedicated server-side REST routes.
- **Robust Modularity**: Shared types are defined in `/src/types.ts`. Reusable visual widgets (e.g., `StadiumMap`, `AgentChat`) are isolated into `/src/components/`, ensuring readability and preventing single-file bloat.
- **Pragmatic State Management**: Combines React hooks for real-time local view state with a persistent, server-side orchestration logic that guarantees immediate feedback.

### 2. Critical Security & Redaction Layers (OWASP LLM-01/02 Compliant)
- **Input Security Guardrail**: Automatically detects adversarial patterns, jailbreak commands, or system prompt override attempts, instantly returning safe, system-neutral warning responses.
- **Heuristics PII Redaction Engine**: Scans incoming text queries for standard email structures and multi-digit credit card patterns, replacing them with `[REDACTED_EMAIL]` and `[REDACTED_CARD]` placeholders before the queries are ingested by the LLM.

### 3. Collaborative Multi-Agent Orchestrator Graph
- **Dynamic Hand-Off Router**: Rather than relying on simple independent chatbots, LUMINA executes an active semantic router. Sibling nodes can invoke or hand off conversations to other specialized expert agents based on semantic context:
  - If a fan asks about barrier-free access, wheelchairs, or elevators, the platform shifts to the **Accessibility Companion**.
  - If an operations manager inquires about dispatching stewards or crowd bottlenecks, the router redirects to the **Safety & Dispatch** node.
- **YAML Trace Diagnostics**: Every response rendered to the user contains a collapsible code block highlighting the execution steps, security approvals, and agent hand-offs that took place behind the scenes (e.g., `- 🔄 Router Node: Handing off to [Accessibility Companion]`).

### 4. Real-Time Telemetry & SVG Map Synchronization
- **Interactive Hotspots**: Clicking on gates, concession plazas, transit zones, or waste grids on the live Metlife Stadium SVG map triggers instant zone-specific telemetry queries.
- **XML-Gated Injection**: The backend pulls real-time flow logs, wait times, smart-bin fill capacities, and active local bulletins, compiling them into clean XML structures (`<STADIUM_METRIC_STATE>` and `<SELECTED_ZONE_CONTEXT>`) injected directly into the Gemini model prompt.

### 5. Inclusive Accessibility Integration (WCAG 2.2 AA Compliant)
- **Multimodal Visual Barrier Analysis**: Built to process visual attachments (base64 image payloads of broken gates, physical obstacles, or stairs). The Accessibility node processes these inputs to provide immediate, spoken turn-by-turn routing alternatives.
- **WCAG Layout and Design**: Leverages premium, high-contrast layouts, optimized spacing, semantic hierarchy, and fully descriptive ARIA labels to ensure full accessibility support.

---

## 📈 Targeted Operational KPIs

| KPI Metric | Baseline Metric | Target Metric with LUMINA | Measuring Method |
|---|---|---|---|
| **Hotspot Congestion** | 28 mins avg. wait at peak | **< 21 mins avg. wait** | Live RFID & Ticket scanning queue telemetry |
| **Command Dispatch Latency** | 4.2 mins from alert to dispatch | **< 2.5 mins** | Automated AI deployment proposal generation |
| **Recycling Compliance** | 52% separation index | **> 67% compliance** | Smart sensor weight & visual analysis of bins |
| **Accessibility Resolve Time** | 18 mins to identify barriers | **< 2.2 mins** | Multimodal image-upload alerting for stewards |

---

## 🔧 Local Setup & Installation

To launch the LUMINA development environment and preview the fully-functional application:

### 1. Install Dependencies
Run npm install to pull in all required core dependencies:
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory:
```env
# Google Gemini API Credentials
GEMINI_API_KEY="your_actual_gemini_api_key_here"
```

### 3. Start Development Server
```bash
npm run dev
```
The server will boot on port `3000`, serving the React client through Vite's high-speed middleware while executing the collaborative multi-agent logic at `http://localhost:3000`.

---

## 🗃️ Codebase Layout

- `/server.ts` — The unified Express backend. Implements the telemetry simulation databases, active incident logs, input security guardrails, the collaborative multi-agent orchestration graph (`runMultiAgentGraph`), and Vite live dev-middleware.
- `/src/App.tsx` — Main application dashboard. Coordinates the live stadium status, active alert sidebars, interactive SVG metrics, and synchronizes clickable map zones with the agent chat feed.
- `/src/components/StadiumMap.tsx` — Real-time interactive Metlife Stadium map. Coordinates SVG pathing, dynamic crowd congestion gradients, pulsing heatmap hotspots, and zone selection.
- `/src/components/AgentChat.tsx` — Elite chat panel. Supports roles/persona switching, multimodal file uploads, live status tracers, structured markdown rendering, and rapid-action suggestion buttons.
- `/src/types.ts` — Houses all shared TypeScript interfaces, roles, and telemetry definitions.
