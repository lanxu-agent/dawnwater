// Dawnwater tuning: one 90-second dusk session on a quiet lake.
// Cast far for deep-water species, hook on the bite, then work the reel
// without snapping the line. Everything numeric lives here.

export const VIEW = { w: 960, h: 600, waterY: 252, dockX: 150 };

export const SESSION_SECONDS = 90;

// Species by depth band. `zone` is the cast-distance band (0 near dock,
// 1 mid-lake, 2 far/deep) where the fish prefers to cruise; `fight` scales
// how hard it surges against the reel, `points` is the base score.
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', zone: 0, size: 14, speed: 46, fight: 0.35, points: 40, body: '#c8d6e5', fin: '#8fb0cc', rarity: 'common' },
  { id: 'perch', name: 'Sun Perch', zone: 0, size: 20, speed: 40, fight: 0.55, points: 80, body: '#e8b34b', fin: '#c96f2e', rarity: 'common' },
  { id: 'trout', name: 'Brook Trout', zone: 1, size: 27, speed: 52, fight: 0.85, points: 160, body: '#7fae8e', fin: '#d97757', rarity: 'uncommon' },
  { id: 'bass', name: 'Dusk Bass', zone: 1, size: 33, speed: 44, fight: 1.15, points: 260, body: '#5d7a52', fin: '#33482c', rarity: 'uncommon' },
  { id: 'koi', name: 'Ember Koi', zone: 2, size: 36, speed: 38, fight: 1.35, points: 480, body: '#f2e3c9', fin: '#e4572e', rarity: 'rare' },
  { id: 'sturgeon', name: 'Old Sturgeon', zone: 2, size: 48, speed: 30, fight: 1.8, points: 900, body: '#6b7c8c', fin: '#3d4a57', rarity: 'legendary' },
];

export const TUNING = {
  fishCount: 14,
  powerSpeed: 1.15, // power bar sweeps 0..1 in about a second
  castMinX: 300,
  castMaxX: 905,
  bobberSink: 26, // how deep the lure drifts while waiting
  biteWindow: 0.85, // seconds to strike after the splash
  nibbleMin: 1.6,
  nibbleMax: 5.5,
  reelRate: 0.26, // fight progress per second while reeling safely
  tensionRise: 0.55,
  tensionFall: 0.42,
  tensionSafeHi: 0.82, // above this the line strains toward snapping
  snapAfter: 0.55, // seconds pinned in the red before the line breaks
  slackEscape: 6.5, // seconds of near-zero tension before the fish shakes free
};
