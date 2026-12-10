import { createTheme, alpha } from '@mui/material/styles';

const primaryMain = '#0D9488'; // Vivid Emerald Teal
const primaryLight = '#2DD4BF';
const primaryDark = '#0F766E';
const secondaryMain = '#F97316'; // Vibrant Coral Orange
const accentBlue = '#0284C7'; // Bright Ocean Sky
const accentViolet = '#6366F1'; // Crisp Indigo
const slate900 = '#0F172A';
const slate700 = '#334155';
const slate500 = '#64748B';
const slate200 = '#E2E8F0';
const bgDefault = '#F4F9F9';

export const createAppTheme = (mode = 'light') => {
  const isDark = mode === 'dark';
  const textPrimary = isDark ? '#F1F5F9' : slate900;
  const textSecondary = isDark ? '#94A3B8' : slate500;
  const backgroundDefault = isDark ? '#0B1220' : bgDefault;
  const backgroundPaper = isDark ? '#111827' : '#FFFFFF';

  return createTheme({
    palette: {
    mode,
    primary: {
      main: isDark ? primaryLight : primaryMain,
      light: isDark ? '#5EEAD4' : primaryLight,
      dark: isDark ? '#99F6E4' : primaryDark,
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: secondaryMain,
      light: '#FB923C',
      dark: isDark ? '#FDBA74' : '#EA580C',
      contrastText: '#FFFFFF',
    },
    success: {
      main: '#10B981',
      light: '#D1FAE5',
      dark: '#047857',
    },
    error: {
      main: '#EF4444',
      light: '#FEE2E2',
      dark: '#B91C1C',
    },
    info: {
      main: accentBlue,
      light: '#E0F2FE',
      dark: '#0369A1',
    },
    warning: {
      main: '#F59E0B',
      light: '#FEF3C7',
      dark: '#B45309',
    },
    text: {
      primary: textPrimary,
      secondary: textSecondary,
    },
    divider: isDark ? '#334155' : slate200,
    background: {
      default: backgroundDefault,
      paper: backgroundPaper,
    },
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontSize: '2.75rem',
      fontWeight: 800,
      letterSpacing: '-0.03em',
      lineHeight: 1.15,
    },
    h2: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontSize: '2.25rem',
      fontWeight: 700,
      letterSpacing: '-0.025em',
      lineHeight: 1.2,
    },
    h3: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontSize: '1.75rem',
      fontWeight: 700,
      letterSpacing: '-0.02em',
      lineHeight: 1.25,
    },
    h4: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontSize: '1.5rem',
      fontWeight: 700,
      letterSpacing: '-0.015em',
      lineHeight: 1.3,
    },
    h5: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontSize: '1.2rem',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    h6: {
      fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
      fontSize: '1.05rem',
      fontWeight: 600,
    },
    subtitle1: {
      fontWeight: 500,
      color: isDark ? '#CBD5E1' : slate700,
    },
    subtitle2: {
      fontWeight: 600,
      color: isDark ? '#CBD5E1' : slate700,
    },
    button: {
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: backgroundDefault,
          backgroundImage: isDark
            ? `
              radial-gradient(at 0% 0%, ${alpha(primaryLight, 0.07)} 0px, transparent 45%),
              radial-gradient(at 100% 10%, ${alpha(accentBlue, 0.06)} 0px, transparent 40%),
              radial-gradient(at 80% 90%, ${alpha(secondaryMain, 0.04)} 0px, transparent 45%),
              radial-gradient(at 10% 90%, ${alpha(accentViolet, 0.04)} 0px, transparent 40%)
            `
            : `
              radial-gradient(at 0% 0%, ${alpha(primaryLight, 0.12)} 0px, transparent 45%),
              radial-gradient(at 100% 10%, ${alpha(accentBlue, 0.1)} 0px, transparent 40%),
              radial-gradient(at 80% 90%, ${alpha(secondaryMain, 0.08)} 0px, transparent 45%),
              radial-gradient(at 10% 90%, ${alpha(accentViolet, 0.07)} 0px, transparent 40%)
            `,
          backgroundAttachment: 'fixed',
          color: textPrimary,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 11,
          textTransform: 'none',
          fontWeight: 600,
          padding: '9px 18px',
          transition: 'all 0.2s ease-in-out',
        },
        sizeLarge: {
          padding: '12px 24px',
          fontSize: '0.975rem',
          borderRadius: 12,
        },
        containedPrimary: {
          background: `linear-gradient(135deg, ${primaryMain} 0%, ${accentBlue} 100%)`,
          boxShadow: `0 6px 18px ${alpha(primaryMain, 0.32)}`,
          '&:hover': {
            background: `linear-gradient(135deg, #14B8A6 0%, #0EA5E9 100%)`,
            boxShadow: `0 8px 22px ${alpha(accentBlue, 0.38)}`,
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'translateY(0)',
          },
        },
        containedSecondary: {
          background: `linear-gradient(135deg, ${secondaryMain} 0%, #F59E0B 100%)`,
          color: '#FFFFFF',
          boxShadow: `0 6px 18px ${alpha(secondaryMain, 0.32)}`,
          '&:hover': {
            background: `linear-gradient(135deg, #FB923C 0%, #FBBF24 100%)`,
            boxShadow: `0 8px 22px ${alpha(secondaryMain, 0.38)}`,
            transform: 'translateY(-1px)',
          },
        },
        outlined: {
          borderWidth: '1.5px',
          '&:hover': {
            borderWidth: '1.5px',
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          borderRadius: 16,
          color: textPrimary,
        },
        elevation1: {
          border: `1px solid ${alpha(primaryMain, isDark ? 0.28 : 0.14)}`,
          boxShadow: isDark
            ? '0 4px 18px rgba(0, 0, 0, 0.22)'
            : '0 4px 16px rgba(15, 23, 42, 0.05)',
        },
        elevation3: {
          border: `1px solid ${alpha(primaryMain, isDark ? 0.3 : 0.16)}`,
          boxShadow: isDark
            ? '0 14px 36px -12px rgba(0, 0, 0, 0.45), 0 6px 16px -6px rgba(0, 0, 0, 0.22)'
            : '0 14px 36px -12px rgba(13, 148, 136, 0.16), 0 6px 16px -6px rgba(15, 23, 42, 0.06)',
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: `1px solid ${alpha(primaryMain, isDark ? 0.24 : 0.15)}`,
          backgroundColor: backgroundPaper,
          boxShadow: isDark
            ? '0 6px 20px -6px rgba(0, 0, 0, 0.32)'
            : '0 6px 20px -6px rgba(15, 23, 42, 0.07)',
          transition: 'transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease',
          '&:hover': {
            borderColor: alpha(primaryMain, 0.28),
            boxShadow: isDark
              ? '0 14px 32px -12px rgba(0, 0, 0, 0.5), 0 8px 18px -10px rgba(13, 148, 136, 0.2)'
              : '0 14px 32px -12px rgba(13, 148, 136, 0.24), 0 8px 18px -10px rgba(15, 23, 42, 0.12)',
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: backgroundPaper,
          transition: 'box-shadow 0.2s ease',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: isDark ? '#475569' : '#CBD5E1',
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: primaryMain,
          },
          '&.Mui-focused': {
            boxShadow: `0 0 0 3px ${alpha(primaryMain, 0.16)}`,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 8,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          fontWeight: 500,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 20,
          border: `1px solid ${alpha(primaryMain, 0.2)}`,
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.95rem',
        },
      },
    },
    },
  });
};

export default createAppTheme();
