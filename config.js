/* Every tunable number lives here. */
window.CFG = {
  startStat: 10,
  levelUpStatBonus: 1,
  level: { base: 1000, growth: 1.005 },   /* EXP for next level = base * growth^(level-1) */
  skill: { base: 100000, growth: 1.2 },   /* skill EXP for next level = base * growth^(level-1) */
  allDaily: { exp: 500, sp: 4 },
  penalty: { exp: 700, sp: 5 },
  stats: ['STR', 'AGI', 'VIT', 'PER', 'INT'],
  ranks: [
    { min: 1, name: 'E', color: '#8fa3bf' },
    { min: 13, name: 'D', color: '#4ade80' },
    { min: 25, name: 'C', color: '#22d3ee' },
    { min: 37, name: 'B', color: '#60a5fa' },
    { min: 49, name: 'A', color: '#a78bfa' },
    { min: 61, name: 'S', color: '#f472b6' },
    { min: 73, name: 'S+', color: '#fb923c' },
    { min: 85, name: 'National Level', color: '#fde047' }
  ]
};
