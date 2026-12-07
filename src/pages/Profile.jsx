import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  Button,
  TextField,
  Avatar,
  Alert,
  Divider,
  Stack,
  Chip,
  InputAdornment,
  alpha,
} from '@mui/material';
import {
  PersonOutlineRounded,
  PhoneOutlined,
  HomeOutlined,
  ContactEmergencyOutlined,
  LockOutlined,
  SaveRounded,
  PlaceOutlined,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const Profile = () => {
  const navigate = useNavigate();
  const { currentUser, userProfile, updateProfile, error: authError, clearError } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    gender: '',
    age: '',
    address: '',
    emergencyContact: '',
    preferredPickupLocations: '',
    preferredDropLocations: '',
  });

  useEffect(() => {
    if (userProfile) {
      setFormData({
        fullName: userProfile.fullName || '',
        phone: userProfile.phone || '',
        gender: userProfile.gender || '',
        age: userProfile.age || '',
        address: userProfile.address || '',
        emergencyContact: userProfile.emergencyContact || '',
        preferredPickupLocations: userProfile.preferredPickupLocations || '',
        preferredDropLocations: userProfile.preferredDropLocations || '',
      });
    }
  }, [userProfile]);

  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.fullName || !formData.phone) {
      setError('Name and phone number are required');
      return;
    }

    try {
      setError('');
      setSuccess(false);
      setLoading(true);
      await updateProfile(formData);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err?.message || authError || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Paper elevation={3} sx={{ p: 5, textAlign: 'center', borderRadius: 4 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
              color: 'primary.main',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 2,
            }}
          >
            <LockOutlined fontSize="medium" />
          </Box>
          <Typography variant="h5" fontWeight={800} gutterBottom>
            Sign in to view your profile
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Complete your profile details so drivers and co-riders can coordinate smoothly.
          </Typography>
          <Button variant="contained" size="large" onClick={() => navigate('/login')}>
            Login to Continue
          </Button>
        </Paper>
      </Container>
    );
  }

  const displayName = formData.fullName || currentUser.email?.split('@')[0] || 'Rider';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Box sx={{ py: { xs: 3, md: 5 } }}>
      <Container maxWidth="md">
        <Paper elevation={3} sx={{ overflow: 'hidden', borderRadius: 4 }}>
          {/* Profile Header Banner */}
          <Box
            sx={{
              p: { xs: 3, sm: 4 },
              background: 'linear-gradient(135deg, #0D9488 0%, #0284C7 55%, #6366F1 100%)',
              color: '#FFFFFF',
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'flex-start', sm: 'center' },
              gap: 2.5,
            }}
          >
            <Avatar
              sx={{
                width: 76,
                height: 76,
                fontSize: '1.6rem',
                fontWeight: 800,
                background: 'linear-gradient(135deg, #F97316 0%, #F59E0B 100%)',
                color: '#FFFFFF',
                border: '3px solid rgba(255,255,255,0.6)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
              }}
            >
              {initials}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="h4" fontWeight={800} sx={{ color: '#FFFFFF' }} noWrap>
                  {displayName}
                </Typography>
                <Chip
                  label="Campus Member"
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.2)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                  }}
                />
              </Stack>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.82)', mt: 0.5 }} noWrap>
                {currentUser.email}
              </Typography>
            </Box>
          </Box>

          {/* Form Content */}
          <Box sx={{ p: { xs: 3, sm: 4 } }}>
            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            {success && (
              <Alert severity="success" sx={{ mb: 3 }}>
                Profile updated successfully!
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                Personal Information
              </Typography>

              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="fullName"
                    label="Full Name"
                    required
                    fullWidth
                    value={formData.fullName}
                    onChange={handleChange}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonOutlineRounded fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    name="phone"
                    label="Phone Number"
                    required
                    fullWidth
                    value={formData.phone}
                    onChange={handleChange}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PhoneOutlined fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    name="gender"
                    label="Gender"
                    fullWidth
                    value={formData.gender}
                    onChange={handleChange}
                    select
                    SelectProps={{ native: true }}
                    InputLabelProps={{ shrink: true }}
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    name="age"
                    label="Age"
                    type="number"
                    fullWidth
                    value={formData.age}
                    onChange={handleChange}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    name="address"
                    label="Address"
                    fullWidth
                    multiline
                    rows={2}
                    value={formData.address}
                    onChange={handleChange}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start" sx={{ alignSelf: 'flex-start', mt: 1 }}>
                          <HomeOutlined fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    name="emergencyContact"
                    label="Emergency Contact"
                    fullWidth
                    value={formData.emergencyContact}
                    onChange={handleChange}
                    placeholder="Name & phone number"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <ContactEmergencyOutlined fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 3.5 }} />

              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                Commute Preferences
              </Typography>

              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="preferredPickupLocations"
                    label="Preferred Pickup Locations"
                    fullWidth
                    multiline
                    rows={2}
                    value={formData.preferredPickupLocations}
                    onChange={handleChange}
                    placeholder="e.g., Udupi Bus Stand, Manipal"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start" sx={{ alignSelf: 'flex-start', mt: 1 }}>
                          <PlaceOutlined fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    name="preferredDropLocations"
                    label="Preferred Drop Locations"
                    fullWidth
                    multiline
                    rows={2}
                    value={formData.preferredDropLocations}
                    onChange={handleChange}
                    placeholder="e.g., SMVITM Main Gate"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start" sx={{ alignSelf: 'flex-start', mt: 1 }}>
                          <PlaceOutlined fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                <Grid item xs={12} sx={{ mt: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      size="large"
                      startIcon={<SaveRounded />}
                      disabled={loading}
                    >
                      {loading ? 'Saving...' : 'Save Profile'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </form>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default Profile;
