// Extracted directly from assets/logo.png (measured pixel averages), not guessed.
const brand = {
  navy: '#02112A', // ring background — dominant color in the badge
  red: '#F1031B', // ring/ball accent
  blue: '#023D7B', // player-kit accent
};

export const colors = {
  brand,

  // Interactive / primary accent (buttons, active states, links)
  primary: brand.navy,
  primaryTint: '#E6E9EF',

  // Match status
  live: brand.red,
  liveTint: '#FCE7E9',
  win: '#16a34a',
  winTint: '#e9f9ef',
  loss: brand.red,
  lossTint: '#FCE7E9',
  upcoming: brand.blue,
  upcomingTint: '#E3EBF3',

  // Neutral ink / text
  ink: '#14171f',
  inkSecondary: '#5b6270',
  inkMuted: '#9aa1ae',

  // Surfaces
  surface: '#ffffff',
  surfaceMuted: '#f1f2f5',
  surfaceSubtle: '#f7f8fa',
  pageBackground: '#f3f4f6',
  border: '#e2e4e9',

  // Score highlight (top scorer / top bowler row)
  highlightBg: '#fff8ea',
  highlightText: '#b45309',
} as const;
