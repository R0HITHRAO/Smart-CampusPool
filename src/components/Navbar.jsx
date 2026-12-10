import React, { useState } from 'react';
import { useNavigate, Link as RouterLink, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Container,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip,
  alpha,
} from '@mui/material';
import {
  DirectionsCarRounded,
  SearchRounded,
  AddCircleOutlineRounded,
  MenuRounded,
  PersonOutlineRounded,
  LogoutRounded,
  LoginRounded,
  PersonAddAltRounded,
  CloseRounded,
  DarkModeRounded,
  LightModeRounded,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme } from '../contexts/ThemeContext';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, userProfile, logout } = useAuth();
  const { mode, toggleTheme, isDarkMode } = useAppTheme();
  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const displayName = userProfile?.fullName || currentUser?.email?.split('@')[0] || 'Rider';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleMenu = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);
  const toggleMobile = () => setMobileOpen((prev) => !prev);

  const handleLogout = async () => {
    try {
      await logout();
      handleClose();
      setMobileOpen(false);
      navigate('/');
    } catch (error) {
      console.error('Failed to log out:', error);
    }
  };

  const navLinks = [
    { label: 'Find a Ride', to: '/find-ride', icon: <SearchRounded fontSize="small" /> },
    { label: 'Offer a Ride', to: '/offer-ride', icon: <AddCircleOutlineRounded fontSize="small" /> },
    ...(currentUser
      ? [{ label: 'My Rides', to: '/my-rides', icon: <DirectionsCarRounded fontSize="small" /> }]
      : []),
  ];

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: (theme) => isDarkMode
            ? alpha(theme.palette.background.paper, 0.92)
            : 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderBottom: '1px solid',
          borderColor: 'divider',
          color: 'text.primary',
        }}
      >
        <Box
          sx={{
            height: 3.5,
            width: '100%',
            background: 'linear-gradient(90deg, #0D9488 0%, #0EA5E9 35%, #6366F1 68%, #F97316 100%)',
          }}
        />
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: { xs: 62, md: 70 }, gap: 2 }}>
            {/* Brand Logo */}
            <Box
              component={RouterLink}
              to="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                textDecoration: 'none',
                color: 'inherit',
                mr: 'auto',
              }}
            >
              <Box
                component="img"
                src="/smvitm-logo.png"
                alt="SMVITM logo"
                sx={{
                  width: 52,
                  height: 52,
                  objectFit: 'contain',
                  flexShrink: 0,
                }}
              />
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 800,
                      letterSpacing: '-0.02em',
                      lineHeight: 1.1,
                      background: isDarkMode
                        ? 'linear-gradient(135deg, #F8FAFC 0%, #5EEAD4 100%)'
                        : 'linear-gradient(135deg, #0F172A 0%, #0D9488 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    Smart CampusPool
                  </Typography>
                  <Chip
                    label="SMVITM"
                    size="small"
                    sx={{
                      height: 21,
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      background: 'linear-gradient(135deg, #F97316 0%, #F59E0B 100%)',
                      color: '#FFFFFF',
                      display: { xs: 'none', sm: 'inline-flex' },
                    }}
                  />
                </Box>
              </Box>
            </Box>

            {/* Desktop Navigation */}
            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.75 }}>
              {navLinks.map((item) => {
                const active = isActive(item.to);
                return (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    startIcon={item.icon}
                    sx={{
                      px: 2,
                      py: 1,
                      borderRadius: '10px',
                      color: active ? 'primary.main' : 'text.secondary',
                      bgcolor: active ? (theme) => alpha(theme.palette.primary.main, 0.09) : 'transparent',
                      fontWeight: active ? 700 : 600,
                      position: 'relative',
                      transition: 'color 180ms ease, background-color 180ms ease, transform 180ms ease',
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        left: '50%',
                        bottom: 2,
                        width: active ? 18 : 0,
                        height: 3,
                        borderRadius: 999,
                        bgcolor: 'primary.main',
                        transform: 'translateX(-50%)',
                        transition: 'width 180ms ease',
                      },
                      '&:hover': {
                        bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
                        color: 'primary.main',
                        transform: 'translateY(-1px)',
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Box>

            {/* Desktop Auth Actions */}
            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1.25, ml: 1 }}>
              {currentUser ? (
                <>
                  <Button
                    onClick={handleMenu}
                    sx={{
                      p: 0.5,
                      pr: 1.5,
                      borderRadius: '999px',
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: 'background.paper',
                      color: 'text.primary',
                      gap: 1,
                      '&:hover': {
                        borderColor: 'primary.light',
                        bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04),
                      },
                    }}
                  >
                    <Avatar
                      sx={{
                        width: 30,
                        height: 30,
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        bgcolor: 'primary.main',
                        color: '#fff',
                      }}
                    >
                      {initials}
                    </Avatar>
                    <Typography variant="body2" sx={{ fontWeight: 600, maxWidth: 130 }} noWrap>
                      {displayName}
                    </Typography>
                  </Button>
                  <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={handleClose}
                    transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                    anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                    PaperProps={{
                      elevation: 3,
                      sx: { mt: 1, minWidth: 210, borderRadius: 2.5, p: 0.5 },
                    }}
                  >
                    <Box sx={{ px: 2, py: 1.25 }}>
                      <Typography variant="subtitle2" noWrap>
                        {displayName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                        {currentUser.email}
                      </Typography>
                    </Box>
                    <Divider sx={{ my: 0.5 }} />
                    <MenuItem
                      component={RouterLink}
                      to="/profile"
                      onClick={handleClose}
                      sx={{ borderRadius: 1.5, gap: 1.25, py: 1 }}
                    >
                      <PersonOutlineRounded fontSize="small" color="action" />
                      My Profile
                    </MenuItem>
                    <MenuItem
                      onClick={handleLogout}
                      sx={{ borderRadius: 1.5, gap: 1.25, py: 1, color: 'error.main' }}
                    >
                      <LogoutRounded fontSize="small" />
                      Logout
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <>
                  <Button
                    component={RouterLink}
                    to="/login"
                    variant="text"
                    sx={{ color: 'text.primary', px: 2 }}
                  >
                    Login
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/register"
                    variant="contained"
                    color="primary"
                    sx={{ px: 2.5 }}
                  >
                    Get Started
                  </Button>
                </>
              )}
            </Box>

            {/* Mobile Menu Toggle */}
            <IconButton
              onClick={toggleTheme}
              aria-label={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}
              aria-pressed={isDarkMode}
              title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '10px',
                color: 'text.primary',
                transition: 'transform 180ms ease, background-color 180ms ease',
                '&:hover': { transform: 'rotate(12deg)' },
              }}
            >
              {isDarkMode ? <LightModeRounded /> : <DarkModeRounded />}
            </IconButton>
            <IconButton
              onClick={toggleMobile}
              aria-label="Open navigation menu"
              sx={{
                display: { xs: 'inline-flex', md: 'none' },
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '10px',
              }}
            >
              <MenuRounded />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Mobile Navigation Drawer */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={toggleMobile}
        PaperProps={{
          sx: { width: 290, p: 2, borderRadius: '20px 0 0 20px' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" fontWeight={700}>
            Menu
          </Typography>
          <IconButton onClick={toggleMobile} size="small">
            <CloseRounded />
          </IconButton>
        </Box>

        {currentUser && (
          <Box
            sx={{
              p: 1.75,
              mb: 2,
              borderRadius: 3,
              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.06),
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40, fontWeight: 700 }}>
              {initials}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" noWrap>
                {displayName}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {currentUser.email}
              </Typography>
            </Box>
          </Box>
        )}

        <List sx={{ gap: 0.5, display: 'flex', flexDirection: 'column' }}>
          {navLinks.map((item) => (
            <ListItem key={item.to} disablePadding>
              <ListItemButton
                component={RouterLink}
                to={item.to}
                selected={isActive(item.to)}
                onClick={toggleMobile}
                sx={{
                  borderRadius: 2.5,
                  '&.Mui-selected': {
                    bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
                    color: 'primary.main',
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 600 }} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>

        <Divider sx={{ my: 2 }} />

        <List sx={{ gap: 0.5, display: 'flex', flexDirection: 'column' }}>
          {currentUser ? (
            <>
              <ListItem disablePadding>
                <ListItemButton
                  component={RouterLink}
                  to="/profile"
                  selected={isActive('/profile')}
                  onClick={toggleMobile}
                  sx={{ borderRadius: 2.5 }}
                >
                  <ListItemIcon sx={{ minWidth: 38 }}>
                    <PersonOutlineRounded fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="My Profile" primaryTypographyProps={{ fontWeight: 600 }} />
                </ListItemButton>
              </ListItem>
              <ListItem disablePadding>
                <ListItemButton
                  onClick={handleLogout}
                  sx={{ borderRadius: 2.5, color: 'error.main' }}
                >
                  <ListItemIcon sx={{ minWidth: 38, color: 'error.main' }}>
                    <LogoutRounded fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="Logout" primaryTypographyProps={{ fontWeight: 600 }} />
                </ListItemButton>
              </ListItem>
            </>
          ) : (
            <>
              <ListItem disablePadding>
                <ListItemButton
                  component={RouterLink}
                  to="/login"
                  onClick={toggleMobile}
                  sx={{ borderRadius: 2.5 }}
                >
                  <ListItemIcon sx={{ minWidth: 38 }}>
                    <LoginRounded fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="Login" primaryTypographyProps={{ fontWeight: 600 }} />
                </ListItemButton>
              </ListItem>
              <ListItem disablePadding sx={{ mt: 1 }}>
                <Button
                  component={RouterLink}
                  to="/register"
                  variant="contained"
                  fullWidth
                  startIcon={<PersonAddAltRounded />}
                  onClick={toggleMobile}
                >
                  Create Account
                </Button>
              </ListItem>
            </>
          )}
        </List>
      </Drawer>
    </>
  );
};

export default Navbar;
