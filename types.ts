export type ScaleType = 'equal' | 'ratio' | 'custom';

export interface ScaleDefinition {
  id: string;
  name: string;
  type: ScaleType;
  // For equal temperament, the number of divisions (e.g., 12)
  divisions?: number; 
  // For ratio/custom, the list of decimal positions [0..1] or frequency ratios [1..2]
  // We will standardize on normalized positions [0, 1] for internal logic, 
  // but allow definitions to provide ratios.
  ratios?: number[]; 
  description?: string;
}

export interface Marker {
  position: number; // 0 to 1
  label?: string;
}

export interface AudioEngineState {
  isPlaying: boolean;
  frequency: number;
  volume: number;
}