// theme.js
// One place for every colour, size and spacing value in the app.
// Screens and components import from here instead of hard-coding values,
// so the whole look can be changed by editing this file.
//
// Palette: navy (table), glacier blue (main colour), lemon (highlights).

const palette = {
  navy: '#0B1D3A',
  navyLight: '#132B52',
  navyBorder: '#24467A',
  glacier: '#8EC5E8',
  glacierLight: '#CFE7F6',
  ice: '#F3F9FD',
  lemon: '#FFE66D',
  lemonDark: '#E8CB3F',
  red: '#D64550', // only for ♥ ♦ and warnings, so suits stay readable
};

export const colors = {
  background: palette.navy, // the "table"
  surface: palette.navyLight, // panels, opponent seats, score board
  border: palette.navyBorder,

  primary: palette.glacier, // main buttons, card backs
  primarySoft: palette.glacierLight,

  accent: palette.lemon, // your turn, playable cards, key buttons
  accentPressed: palette.lemonDark,

  cardFace: palette.ice,
  suitRed: palette.red,
  suitDark: palette.navy,

  text: palette.ice, // text on navy
  textMuted: '#9DB4CF',
  textOnAccent: palette.navy, // text on lemon or glacier buttons

  danger: palette.red,
};

// Spacing scale, so gaps are consistent everywhere.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
};

export const fontSize = {
  sm: 12,
  md: 15,
  lg: 18,
  xl: 24,
  title: 40,
};

// Playing-card size. Matches the shape of the card images (222 x 323).
export const card = {
  width: 60,
  height: 87,
};
