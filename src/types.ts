export type UserRole = 'fan' | 'operator' | 'accessibility' | 'sustainability' | 'safety';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  imageUrl?: string;
  audioUrl?: string;
  category?: string;
  suggestions?: string[];
}

export interface GateInfo {
  id: string;
  name: string;
  status: 'OPEN' | 'CLOSED' | 'RESTRICTED';
  flowRate: number; // people/min
  congestionLevel: 'low' | 'medium' | 'high';
  assignedStaff: number;
}

export interface ConcessionInfo {
  id: string;
  name: string;
  type: 'food' | 'merchandise' | 'beverage';
  waitTime: number; // minutes
  congestionLevel: 'low' | 'medium' | 'high';
  stockLevel: number; // percentage
}

export interface TransitInfo {
  id: string;
  name: string;
  type: 'metro' | 'shuttle' | 'rideshare' | 'ebikes';
  status: 'ON_TIME' | 'DELAYED' | 'SUSPENDED';
  nextArrival: number; // minutes
  crowdLevel: 'low' | 'medium' | 'high';
}

export interface WasteBinInfo {
  id: string;
  zone: string;
  type: 'recycle' | 'compost' | 'landfill';
  fillLevel: number; // percentage
  status: 'normal' | 'full' | 'overflow';
}

export interface StadiumStatus {
  attendance: number;
  capacity: number;
  occupancyRate: number;
  activeAlerts: number;
  energyConsumption: number; // kW
  renewableRatio: number; // percentage (solar/wind)
  carbonFootprint: number; // kg CO2e
  activeStaff: number;
}

export interface CrowdHeatmapPoint {
  id: string;
  zone: string;
  x: number; // percentage width
  y: number; // percentage height
  density: number; // percentage density
  trend: 'increasing' | 'stable' | 'decreasing';
}

export interface StaffDeployment {
  id: string;
  zone: string;
  stewards: number;
  volunteers: number;
  task: string;
  status: 'active' | 'moving' | 'standby';
}

export interface Alert {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  zone: string;
  timestamp: string;
  status: 'active' | 'resolved' | 'investigating';
  source: string;
}
