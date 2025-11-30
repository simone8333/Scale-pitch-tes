import { ScaleDefinition } from './types';

// Helper to log2
const log2 = (x: number) => Math.log(x) / Math.log(2);

// Standard Reference Scales for Bar 1
export const REFERENCE_SCALES: ScaleDefinition[] = [
  { id: 'chromatic', name: '12-TET Chromatic', type: 'equal', divisions: 12 },
  { id: 'major', name: 'Major Scale (12-TET)', type: 'custom', ratios: [1, 1.12246, 1.25992, 1.33483, 1.49830, 1.68179, 1.88774, 2] }, 
  { id: 'minor_natural', name: 'Natural Minor (12-TET)', type: 'custom', ratios: [1, 1.122, 1.189, 1.334, 1.498, 1.587, 1.781, 2] },
];

// Quantized Tuning Systems for Bar 2
export const TUNING_SYSTEMS: ScaleDefinition[] = [
  { id: '12tet', name: '12-TET Chromatic', type: 'equal', divisions: 12, description: 'Standard Western tuning.' },
  { id: 'major_just', name: 'Just Intonation (Major)', type: 'ratio', ratios: [1, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8, 2], description: 'Pure harmonic ratios.' },
  { id: 'pythagorean', name: 'Pythagorean', type: 'ratio', ratios: [1, 9/8, 81/64, 4/3, 3/2, 27/16, 243/128, 2], description: 'Based on perfect fifths.' },
  { id: 'meantone', name: 'Quarter-comma Meantone', type: 'ratio', ratios: [1, 1.118, 1.25, 1.337, 1.495, 1.671, 1.869, 2], description: 'Historical temperament with pure thirds.' },
  { id: '19tet', name: '19-TET', type: 'equal', divisions: 19, description: '19 equal divisions per octave.' },
  { id: '24tet', name: '24-TET (Quarter tones)', type: 'equal', divisions: 24, description: 'Quarter tone scale.' },
  { id: 'rast', name: 'Arab Maqam Rast', type: 'ratio', ratios: [1, 1.125, 1.209, 1.333, 1.5, 1.687, 1.8, 2], description: 'Features the neutral third (approx).' },
  { id: 'slendro', name: 'Javanese Slendro', type: 'ratio', ratios: [1, 1.15, 1.32, 1.52, 1.75, 2], description: 'Approximate pentatonic structure.' },
  { id: 'pelog', name: 'Javanese Pelog', type: 'ratio', ratios: [1, 1.1, 1.25, 1.45, 1.55, 1.65, 1.85, 2], description: 'Approximate heptatonic structure.' },
  { id: 'custom', name: 'Custom Scale (from Editor)', type: 'custom', ratios: [], description: 'User-defined in Bar 3.' }
];

// --- Helpers ---

export const getMarkersFromScale = (scale: ScaleDefinition): number[] => {
  if (scale.type === 'equal' && scale.divisions) {
    return Array.from({ length: scale.divisions + 1 }, (_, i) => i / scale.divisions);
  }
  
  if ((scale.type === 'ratio' || scale.type === 'custom') && scale.ratios) {
    return scale.ratios.map(r => {
      // If ratio is already normalized (<=1), treat as position. Otherwise log2.
      // But robustly, we expect ratios >=1 usually. 
      // If someone passed 0.5, treat as position.
      if (r <= 1.01 && r >= 0) return r; 
      return log2(r);
    }).sort((a, b) => a - b);
  }
  
  return [0, 1];
};

export const freqFromPosition = (baseFreq: number, position: number) => {
  return baseFreq * Math.pow(2, position);
};

export const getIntervalLabel = (position: number): string => {
  const cents = position * 1200;
  
  const intervals = [
    { name: 'P1', cents: 0 },
    { name: 'm2', cents: 100 },
    { name: 'M2', cents: 200 },
    { name: 'm3', cents: 300 },
    { name: 'M3', cents: 400 },
    { name: 'P4', cents: 500 },
    { name: 'TT', cents: 600 },
    { name: 'P5', cents: 700 },
    { name: 'm6', cents: 800 },
    { name: 'M6', cents: 900 },
    { name: 'm7', cents: 1000 },
    { name: 'M7', cents: 1100 },
    { name: 'P8', cents: 1200 },
  ];

  const tolerance = 15;
  for (const interval of intervals) {
    if (Math.abs(cents - interval.cents) < tolerance) {
      return interval.name;
    }
  }

  if (Math.abs(cents - 150) < 25) return 'Neut 2';
  if (Math.abs(cents - 350) < 25) return 'Neut 3';
  if (Math.abs(cents - 50) < 20) return 'Qrtr';

  return `${Math.round(cents)}¢`;
};

// --- Templates ---

const semitonesToMarkers = (semitones: number[]) => {
  return semitones.map(s => s / 12);
};

export const EDITOR_TEMPLATES = [
  {
    label: "Standard",
    options: [
      { name: "12-TET Chromatic", markers: semitonesToMarkers([0,1,2,3,4,5,6,7,8,9,10,11,12]) },
      { name: "Major Scale", markers: semitonesToMarkers([0,2,4,5,7,9,11,12]) },
      { name: "Natural Minor", markers: semitonesToMarkers([0,2,3,5,7,8,10,12]) },
      { name: "Harmonic Minor", markers: semitonesToMarkers([0,2,3,5,7,8,11,12]) },
    ]
  },
  {
    label: "Major Modes",
    options: [
      { name: "Ionian (Major)", markers: semitonesToMarkers([0,2,4,5,7,9,11,12]) },
      { name: "Dorian", markers: semitonesToMarkers([0,2,3,5,7,9,10,12]) },
      { name: "Phrygian", markers: semitonesToMarkers([0,1,3,5,7,8,10,12]) },
      { name: "Lydian", markers: semitonesToMarkers([0,2,4,6,7,9,11,12]) },
      { name: "Mixolydian", markers: semitonesToMarkers([0,2,4,5,7,9,10,12]) },
      { name: "Aeolian (Nat. Minor)", markers: semitonesToMarkers([0,2,3,5,7,8,10,12]) },
      { name: "Locrian", markers: semitonesToMarkers([0,1,3,5,6,8,10,12]) },
    ]
  },
  {
    label: "Melodic Minor Modes",
    options: [
      { name: "Melodic Minor", markers: semitonesToMarkers([0,2,3,5,7,9,11,12]) },
      { name: "Dorian b2", markers: semitonesToMarkers([0,1,3,5,7,9,10,12]) },
      { name: "Lydian Augmented", markers: semitonesToMarkers([0,2,4,6,8,9,11,12]) },
      { name: "Lydian Dominant", markers: semitonesToMarkers([0,2,4,6,7,9,10,12]) },
      { name: "Mixolydian b6", markers: semitonesToMarkers([0,2,4,5,7,8,10,12]) },
      { name: "Locrian #2", markers: semitonesToMarkers([0,2,3,5,6,8,10,12]) },
      { name: "Altered (Super Locrian)", markers: semitonesToMarkers([0,1,3,4,6,8,10,12]) },
    ]
  }
];