import React, { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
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

const Register = () => {
  const navigate = useNavigate();
  const { register, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [emailAlreadyExists, setEmailAlreadyExists] = useState(false);

  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEmailAlreadyExists(false);

    if (!email.trim() || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    try {
      setError('');
      setSuccess('');
      setLoading(true);
      await register(email, password);
      setSuccess(`A verification link was sent to ${email.trim()}. Verify your email, then sign in.`);
    } catch (err) {
      if (err?.code === 'auth/email-already-in-use') {
        setEmailAlreadyExists(true);
      }
      setError(getAuthErrorMessage(err, 'Failed to create account. Email may already be in use.'));
    } finally {
      setLoading(false);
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
          `radial-gradient(circle at top left, ${alpha(theme.palette.primary.light, 0.22)}, transparent 45%),
           radial-gradient(circle at bottom right, ${alpha(theme.palette.secondary.main, 0.16)}, transparent 45%),
           radial-gradient(circle at center, ${alpha('#6366F1', 0.1)}, transparent 60%)`,
      }}
    >
      <Container maxWidth="xs">
        <Paper elevation={3} sx={{ overflow: 'hidden', borderRadius: 4 }}>
          <Box
            sx={{
              height: 6,
              background: 'linear-gradient(90deg, #F97316 0%, #0EA5E9 50%, #0D9488 100%)',
            }}
          />
          <Box sx={{ p: { xs: 3, sm: 4 } }}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: 3.5,
                  background: 'linear-gradient(135deg, #F97316 0%, #F59E0B 100%)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  mb: 1.5,
                  boxShadow: '0 8px 20px rgba(249, 115, 22, 0.32)',
                }}
              >
                <CommuteRounded />
              </Box>
              <Typography variant="h4" component="h1" fontWeight={800} gutterBottom>
                Create account
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Join the SMVITM carpooling community in seconds
              </Typography>
            </Box>

            {error && (
              <Alert
                severity={emailAlreadyExists ? 'info' : 'error'}
                sx={{ mb: 2.5 }}
                action={
                  emailAlreadyExists ? (
                    <Button
                      color="inherit"
                      size="small"
                      sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}
                      onClick={() => navigate('/login')}
                    >
                      Sign In
                    </Button>
                  ) : null
                }
              >
                {error}
              </Alert>
            )}
            {success && (
              <Alert severity="success" sx={{ mb: 2.5 }}>
                {success}{' '}
                <Link component={RouterLink} to="/login" fontWeight={700} underline="hover">
                  Go to sign in
                </Link>
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <TextField
                name="email"
                label="Email address"
                type="email"
                fullWidth
                margin="normal"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailAlreadyExists) setEmailAlreadyExists(false);
                }}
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
                name="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                margin="normal"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                helperText="Must be at least 6 characters"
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

              <TextField
                name="confirmPassword"
                label="Confirm password"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                margin="normal"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlined fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                }}
              />

              <Button
                type="submit"
                variant="contained"
                color="primary"
                fullWidth
                size="large"
                endIcon={!loading && <ArrowForwardRounded />}
                sx={{ mt: 3, mb: 2 }}
                disabled={loading}
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </Button>
            </form>

            <Box sx={{ textAlign: 'center', mt: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Already have an account?{' '}
                <Link component={RouterLink} to="/login" fontWeight={700} underline="hover">
                  Sign in here
                </Link>
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default Register;
