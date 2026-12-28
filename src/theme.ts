export const THEME = {
  bg: '#FAF7F2',
  bgAccent: '#F3EDE3',
  surface: '#FFFFFF',
  surfaceMuted: '#F5F1E9',
  ink: '#1E2430',
  inkSoft: '#555E6E',
  inkMuted: '#8B92A0',
  border: '#E6DFD3',
  borderStrong: '#D3C9B8',
  primary: '#1E6B64',
  primaryDark: '#16524C',
  primarySoft: '#E2F1EE',
  accent: '#D96B43',
  accentSoft: '#FCEBE4',
  gold: '#C88D20',
  goldSoft: '#FDF3DD',
  danger: '#C94444',
  dangerSoft: '#FCE9E9',
  success: '#1E8259',
  successSoft: '#E2F5EC',
  selection: '#E89B4C',
} as const;

export const WORD_HIGHLIGHT_COLORS = [
  '#F59E0B', // amber
  '#10B981', // emerald
  '#3B82F6', // blue
  '#EC4899', // pink
  '#8B5CF6', // violet
  '#F97316', // orange
  '#06B6D4', // cyan
  '#EF4444', // rose/red
  '#14B8A6', // teal
  '#84CC16', // lime
  '#6366F1', // indigo
  '#D946EF', // fuchsia
] as const;

export const SHADOW = {
  card: {
    shadowColor: '#2C261D',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  soft: {
    shadowColor: '#2C261D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  button: {
    shadowColor: '#16524C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
} as const;
