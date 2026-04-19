// Light theme color utilities for Bond Desk

export const ratingColors = {
  AAA: { bg: '#e6f7ed', color: '#2d7a4f', border: '#c6e9d5' },
  AA: { bg: '#e8eef7', color: '#3d5a80', border: '#d0dce9' },
  A: { bg: '#f0f4f8', color: '#4a5f7f', border: '#dce4ec' },
  BBB: { bg: '#fef5e7', color: '#b7791f', border: '#f9e4c1' },
  BB: { bg: '#fce8e8', color: '#c53030', border: '#f5c6c6' },
  B: { bg: '#fce8e8', color: '#c53030', border: '#f5c6c6' },
};

export const statusColors = {
  success: { bg: '#e6f7ed', color: '#48bb78', border: '#c6e9d5' },
  warning: { bg: '#fef5e7', color: '#ed8936', border: '#f9e4c1' },
  error: { bg: '#fce8e8', color: '#e53e3e', border: '#f5c6c6' },
  info: { bg: '#e8eef7', color: '#5b7fc7', border: '#d0dce9' },
  neutral: { bg: '#f1f3f7', color: '#718096', border: '#e2e8f0' },
};

export const theme = {
  // Backgrounds
  bg: {
    primary: '#ffffff',
    secondary: '#f8f9fb',
    tertiary: '#f1f3f7',
    elevated: '#ffffff',
  },
  
  // Text
  text: {
    primary: '#1a2332',
    secondary: '#4a5568',
    tertiary: '#718096',
    muted: '#a0aec0',
  },
  
  // Borders
  border: {
    light: '#e2e8f0',
    medium: '#cbd5e0',
    strong: '#a0aec0',
  },
  
  // Accents
  accent: {
    primary: '#5b7fc7',
    primaryHover: '#4a6ba8',
    primaryLight: '#e8eef7',
    secondary: '#7c9cbf',
    tertiary: '#a8c5e4',
  },
  
  // Semantic colors
  success: '#48bb78',
  successLight: '#e6f7ed',
  successBg: '#f0fdf4',
  
  warning: '#ed8936',
  warningLight: '#fef5e7',
  warningBg: '#fffaf0',
  
  error: '#e53e3e',
  errorLight: '#fce8e8',
  errorBg: '#fff5f5',
  
  info: '#4299e1',
  infoLight: '#e6f2ff',
  infoBg: '#ebf8ff',
  
  // Shadows
  shadow: {
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
    md: '0 2px 4px 0 rgba(0, 0, 0, 0.04)',
    lg: '0 4px 8px 0 rgba(0, 0, 0, 0.05)',
    xl: '0 8px 16px 0 rgba(0, 0, 0, 0.06)',
  },
};

export function getRatingColor(rating: string) {
  const normalized = rating.toUpperCase().replace(/[+-]/g, '');
  return ratingColors[normalized as keyof typeof ratingColors] || ratingColors.BBB;
}

export function getStatusColor(status: 'success' | 'warning' | 'error' | 'info' | 'neutral') {
  return statusColors[status];
}
