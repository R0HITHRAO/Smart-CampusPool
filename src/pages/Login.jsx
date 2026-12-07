import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Link,
  Box,
  Alert,
  InputAdornment,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  alpha,
} from '@mui/material';
import {
  EmailOutlined,
  LockOutlined,
  Visibility,
  VisibilityOff,
  CommuteRounded,
  ArrowForwardRounded,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { getAuthErrorMessage } from '../utils/authErrors';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, resetPassword, clearError } = useAuth();
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot password dialog state
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(getAuthErrorMessage(err, 'Failed to login. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReset = () => {
    setResetEmail(email);
    setResetError('');
    setResetMessage('');
    setResetOpen(true);
  };

  const handleSendReset = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetError('Please enter your email address');
      return;
    }
    try {
      setResetError('');
      setResetMessage('');
      setResetLoading(true);
      await resetPassword(resetEmail);
      setResetMessage('Password reset link sent! Check your inbox (and spam folder).');
    } catch (err) {
      setResetError(getAuthErrorMessage(err, 'Could not send reset email.'));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - 180px)',
        display: 'flex',
        alignItems: 'center',
        py: 6,
        background: (theme) =>
          `radial-gradient(circle at top right, ${alpha(theme.palette.primary.light, 0.22)}, transparent 45%),
           radial-gradient(circle at bottom left, ${alpha(theme.palette.secondary.main, 0.16)}, transparent 45%),
           radial-gradient(circle at center, ${alpha('#0284C7', 0.1)}, transparent 60%)`,
      }}
    >
      <Container maxWidth="xs">
        <Paper elevation={3} sx={{ overflow: 'hidden', borderRadius: 4 }}>
          <Box
            sx={{
              height: 6,
              background: 'linear-gradient(90deg, #0D9488 0%, #0EA5E9 55%, #F97316 100%)',
            }}
          />
          <Box sx={{ p: { xs: 3, sm: 4 } }}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: 3.5,
                  background: 'linear-gradient(135deg, #0D9488 0%, #0284C7 100%)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  mb: 1.5,
                  boxShadow: '0 8px 20px rgba(13, 148, 136, 0.32)',
                }}
              >
                <CommuteRounded />
              </Box>
              <Typography variant="h4" component="h1" fontWeight={800} gutterBottom>
                Welcome back
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Sign in to manage your campus rides and bookings
              </Typography>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 2.5 }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <TextField
                label="Email address"
                type="email"
                fullWidth
                margin="normal"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailOutlined fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                }}
              />

              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                margin="normal"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlined fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="Toggle password visibility"
                        onClick={() => setShowPassword((prev) => !prev)}
                        edge="end"
                        size="small"
                      >
                        {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.75 }}>
                <Link
                  component="button"
                  type="button"
                  variant="body2"
                  fontWeight={600}
                  underline="hover"
                  onClick={handleOpenReset}
                >
                  Forgot password?
                </Link>
              </Box>

              <Button
                type="submit"
                variant="contained"
                color="primary"
                fullWidth
                size="large"
                endIcon={!loading && <ArrowForwardRounded />}
                sx={{ mt: 2.5, mb: 2 }}
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <Box sx={{ textAlign: 'center', mt: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Don't have an account?{' '}
                <Link component={RouterLink} to="/register" fontWeight={700} underline="hover">
                  Register here
                </Link>
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Container>

      {/* Password Reset Dialog */}
      <Dialog open={resetOpen} onClose={() => setResetOpen(false)} maxWidth="xs" fullWidth>
        <form onSubmit={handleSendReset}>
          <DialogTitle sx={{ fontWeight: 800 }}>Reset Password</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Enter your registered email address and we'll send you a link to reset your password.
            </Typography>
            {resetError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {resetError}
              </Alert>
            )}
            {resetMessage && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {resetMessage}
              </Alert>
            )}
            <TextField
              label="Email address"
              type="email"
              fullWidth
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              required
              autoFocus
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setResetOpen(false)} color="inherit">
              Close
            </Button>
            <Button type="submit" variant="contained" disabled={resetLoading}>
              {resetLoading ? 'Sending...' : 'Send Reset Link'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Login;
