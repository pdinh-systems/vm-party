// Shared facts: the four teams, the onesies, colours. Used by both the TV and the phones.
export const TEAMS = [
  { id: 0, key: 'hats', name: 'Hats', color: '#ffbe3d', dark: '#b36b00', light: '#ffe9b0' },
  { id: 1, key: 'umbrellas', name: 'Umbrellas', color: '#4fa9ff', dark: '#1a5fb4', light: '#cfe8ff' },
  { id: 2, key: 'fans', name: 'Fans', color: '#ff6b9d', dark: '#b52a5e', light: '#ffd6e4' },
  { id: 3, key: 'partners', name: 'Partners', color: '#4fce8c', dark: '#1c8552', light: '#cdf6de' },
];
export const ANIMALS = ['panda', 'bunny', 'tiger', 'dragon', 'reindeer', 'bear', 'frog', 'cat', 'shark', 'penguin', 'cow', 'dino'];
export const SKINS = ['#ffe3cf', '#f8d2ae', '#e8b88a', '#c88d62', '#98664a'];
export const BOT_NAMES = ['Boba', 'Mochi', 'Taro', 'Lychee', 'Mango', 'Pandan', 'Ginger', 'Sesame', 'Tofu', 'Durian', 'Papaya', 'Coconut', 'Matcha', 'Jelly', 'Dumpling', 'Noodle', 'Peanut', 'Basil', 'Lime', 'Waffle'];
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const dampAngle = (a, b, k, dt) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-k * dt)); };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
