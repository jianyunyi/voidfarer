// The Kestrel's flight manual: sector geometry and every gameplay tuning value.
export const WIDTH = 2400;
export const HEIGHT = 1400;
export const FIXED_DT = 1 / 60;
export const MISSION_SECONDS = 300;
export const HOLD_CAPACITY = 28;
export const SHIP = Object.freeze({
  thrust: 24,
  maxSpeed: 115,
  drag: 0.025,
  fuelPerSecond: 3.3,
  brake: 110,
  brakeFuelPerSecond: 0.8,
  scanSeconds: 10.8,
  scanRange: 125,
  scanSpeed: 82,
  landingRange: 58,
  landingSpeed: 65,
  strandedSeconds: 4,
});

export const RESOURCE_TYPES = [
  { id: 'helium3', name: 'Helium-3', short: 'HE-3', value: 65, color: '#f4bd76' },
  { id: 'xenocrystal', name: 'Xenocrystal', short: 'XENO', value: 110, color: '#8dc8ff' },
  { id: 'biomass', name: 'Biomass', short: 'BIO', value: 80, color: '#a9dc9c' },
  { id: 'relics', name: 'Relics', short: 'RELIC', value: 175, color: '#c3acf4' },
];

export const PLANETS = [
  {
    id: 'emberreach', name: 'Emberreach', x: 540, y: 820, radius: 76,
    color: '#f59966', secondary: '#9c3b42', kind: 'lava', resource: 'helium3', units: 4,
    discovery: 'A sleeping sun beneath a skin of stone.',
    benefit: '+12% fuel from thermal vents', reward: { fuel: 12 },
  },
  {
    id: 'tideglass', name: 'Tideglass', x: 1040, y: 470, radius: 95,
    color: '#69d8da', secondary: '#226c94', kind: 'ocean', resource: 'xenocrystal', units: 4,
    discovery: 'A sea that never freezes.',
    benefit: '+8% fuel from tidal condensate', reward: { fuel: 8 },
  },
  {
    id: 'hollow-choir', name: 'Hollow Choir', x: 1650, y: 380, radius: 68,
    color: '#b59ae7', secondary: '#564477', kind: 'relic', resource: 'relics', units: 4,
    discovery: 'The empty caverns sing in perfect fifths.',
    benefit: 'Resonance improves all further scans', reward: { scanBoost: 0.3 },
  },
  {
    id: 'pale-foundry', name: 'Pale Foundry', x: 2050, y: 800, radius: 82,
    color: '#dbd1b2', secondary: '#827977', kind: 'industrial', resource: 'helium3', units: 4,
    discovery: 'Silent machines still tend a silver dawn.',
    benefit: '+18% fuel from ancient reserves', reward: { fuel: 18 },
  },
  {
    id: 'verdant-maw', name: 'Verdant Maw', x: 1490, y: 1100, radius: 91,
    color: '#b3d97b', secondary: '#3c7968', kind: 'garden', resource: 'biomass', units: 4,
    discovery: 'A forest breathing through a thousand mouths.',
    benefit: 'Living scrubbers recover +10% fuel', reward: { fuel: 10 },
  },
  {
    id: 'long-silence', name: 'The Long Silence', x: 500, y: 225, radius: 65,
    color: '#b6cce6', secondary: '#5e7297', kind: 'ice', resource: 'xenocrystal', units: 4,
    discovery: 'A frozen signal waits for someone to listen.',
    benefit: '+25 seconds from a recovered time beacon', reward: { seconds: 25 },
  },
  {
    id: 'cinder-gate', name: 'Cinder Gate', x: 2180, y: 205, radius: 78,
    color: '#ebad8c', secondary: '#744e75', kind: 'gate', resource: 'relics', units: 4,
    discovery: 'An archway faces a star that is no longer there.',
    benefit: 'The farthest relics carry the richest return', reward: { fuel: 6 },
  },
];

export const STATION = Object.freeze({ x: 270, y: 1110, radius: 62, name: 'Kestrel Anchorage' });
