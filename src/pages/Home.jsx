import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Typography,
  Grid,
  Paper,
  Stack,
  Chip,
  Avatar,
  Divider,
  alpha,
} from '@mui/material';
import {
  SearchRounded,
  AddCircleOutlineRounded,
  DirectionsCarRounded,
  SavingsRounded,
  NaturePeopleRounded,
  VerifiedUserRounded,
  RouteRounded,
  ScheduleRounded,
  ArrowForwardRounded,
  PlaceRounded,
  SchoolRounded,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const features = [
    {
      icon: <RouteRounded fontSize="medium" />,
      title: 'Smart Route Matching',
      description:
        'Interactive OpenStreetMap search matches riders and drivers within a 2 km radius of your pickup and drop-off points.',
      color: '#0D9488',
      gradient: 'linear-gradient(135deg, #0D9488 0%, #0EA5E9 100%)',
      bgTint: 'rgba(13, 148, 136, 0.06)',
    },
    {
      icon: <SavingsRounded fontSize="medium" />,
      title: 'Split Commute Costs',
      description:
        'Drivers offset daily fuel expenses while fellow students and faculty get affordable, comfortable campus rides.',
      color: '#F97316',
      gradient: 'linear-gradient(135deg, #F97316 0%, #F59E0B 100%)',
      bgTint: 'rgba(249, 115, 22, 0.06)',
    },
    {
      icon: <NaturePeopleRounded fontSize="medium" />,
      title: 'Greener Campus',
      description:
        'Fewer solo vehicles on Bantakal roads means less campus parking congestion and a smaller carbon footprint.',
      color: '#6366F1',
      gradient: 'linear-gradient(135deg, #6366F1 0%, #EC4899 100%)',
      bgTint: 'rgba(99, 102, 241, 0.06)',
    },
  ];

  const steps = [
    {
      step: '01',
      icon: <SearchRounded />,
      title: 'Pick Your Route',
      description: 'Search available rides near your pickup point or publish your daily commute in seconds.',
      gradient: 'linear-gradient(135deg, #0D9488 0%, #14B8A6 100%)',
      accent: '#0D9488',
    },
    {
      step: '02',
      icon: <ScheduleRounded />,
      title: 'Book Your Seat',
      description: 'Check departure times, available seats, and per-seat fare, then reserve with one click.',
      gradient: 'linear-gradient(135deg, #0284C7 0%, #38BDF8 100%)',
      accent: '#0284C7',
    },
    {
      step: '03',
      icon: <DirectionsCarRounded />,
      title: 'Ride to Campus',
      description: 'Meet fellow SMVITM commuters on time, split the travel cost, and track everything in My Rides.',
      gradient: 'linear-gradient(135deg, #F97316 0%, #F59E0B 100%)',
      accent: '#F97316',
    },
  ];

  return (
    <Box>
      {/* Hero Section */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #0F766E 0%, #0284C7 55%, #312E81 100%)',
          color: '#FFFFFF',
          pt: { xs: 7, md: 10 },
          pb: { xs: 8, md: 11 },
        }}
      >
        {/* Vibrant Decorative Glow Orbs */}
        <Box
          className="hero-orb"
          sx={{
            position: 'absolute',
            top: '-22%',
            right: '-8%',
            width: 540,
            height: 540,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(45,212,191,0.38) 0%, rgba(45,212,191,0) 70%)',
            pointerEvents: 'none',
          }}
        />
        <Box
          className="hero-orb"
          sx={{
            position: 'absolute',
            bottom: '-25%',
            left: '-10%',
            width: 460,
            height: 460,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(249,115,22,0.3) 0%, rgba(249,115,22,0) 70%)',
            pointerEvents: 'none',
          }}
        />

        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={5} alignItems="center">
            <Grid item xs={12} md={7} className="hero-content">
              <Chip
                icon={<SchoolRounded sx={{ color: '#FDE047 !important', fontSize: 18 }} />}
                label="SMVITM Bantakal • Campus Carpooling"
                sx={{
                  mb: 3,
                  px: 1,
                  height: 36,
                  bgcolor: 'rgba(255, 255, 255, 0.14)',
                  backdropFilter: 'blur(10px)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  fontWeight: 700,
                }}
              />

              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '2.15rem', sm: '2.85rem', md: '3.45rem' },
                  fontWeight: 800,
                  lineHeight: 1.12,
                  mb: 2.5,
                  color: '#FFFFFF',
                }}
              >
                Smarter daily commutes to{' '}
                <Box
                  component="span"
                  sx={{
                    background: 'linear-gradient(90deg, #5EEAD4 0%, #FDE047 55%, #FB923C 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Campus.
                </Box>
              </Typography>

              <Typography
                variant="h6"
                sx={{
                  color: 'rgba(255, 255, 255, 0.9)',
                  fontWeight: 400,
                  lineHeight: 1.6,
                  mb: 4,
                  maxWidth: 560,
                }}
              >
                Share rides with verified peers around Shri Madhwa Vadiraja Institute of Technology and Management. Save fuel, skip bus crowds, and commute together.
              </Typography>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<SearchRounded />}
                  onClick={() => navigate('/find-ride')}
                  sx={{
                    background: 'linear-gradient(135deg, #F97316 0%, #F59E0B 100%)',
                    color: '#FFFFFF',
                    px: 3.5,
                    boxShadow: '0 10px 25px rgba(249, 115, 22, 0.42)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #FB923C 0%, #FBBF24 100%)',
                      transform: 'translateY(-1px)',
                    },
                  }}
                >
                  Find a Ride
                </Button>

                {currentUser ? (
                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<AddCircleOutlineRounded />}
                    onClick={() => navigate('/offer-ride')}
                    sx={{
                      color: '#FFFFFF',
                      borderColor: 'rgba(255,255,255,0.45)',
                      bgcolor: 'rgba(255,255,255,0.12)',
                      px: 3.5,
                      '&:hover': {
                        borderColor: '#FFFFFF',
                        bgcolor: 'rgba(255,255,255,0.2)',
                      },
                    }}
                  >
                    Offer a Ride
                  </Button>
                ) : (
                  <Button
                    variant="outlined"
                    size="large"
                    endIcon={<ArrowForwardRounded />}
                    onClick={() => navigate('/register')}
                    sx={{
                      color: '#FFFFFF',
                      borderColor: 'rgba(255,255,255,0.45)',
                      bgcolor: 'rgba(255,255,255,0.12)',
                      px: 3.5,
                      '&:hover': {
                        borderColor: '#FFFFFF',
                        bgcolor: 'rgba(255,255,255,0.2)',
                      },
                    }}
                  >
                    Get Started
                  </Button>
                )}
              </Stack>

              <Stack
                direction="row"
                spacing={3}
                sx={{ mt: 5, pt: 3, borderTop: '1px solid rgba(255,255,255,0.2)' }}
                flexWrap="wrap"
                useFlexGap
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <VerifiedUserRounded sx={{ color: '#5EEAD4', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ color: '#FFFFFF', fontWeight: 600 }}>
                    Campus Community
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <RouteRounded sx={{ color: '#FDE047', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ color: '#FFFFFF', fontWeight: 600 }}>
                    Live Route Previews
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ScheduleRounded sx={{ color: '#FB923C', fontSize: 20 }} />
                  <Typography variant="body2" sx={{ color: '#FFFFFF', fontWeight: 600 }}>
                    Recurring Daily Rides
                  </Typography>
                </Box>
              </Stack>
            </Grid>

            {/* Right Visual Sample Commute Card */}
            <Grid item xs={12} md={5}>
              <Paper
                elevation={0}
                sx={{
                  overflow: 'hidden',
                  borderRadius: 4,
                  bgcolor: 'background.paper',
                  color: 'text.primary',
                  boxShadow: (theme) => theme.palette.mode === 'dark'
                    ? '0 25px 55px -12px rgba(0, 0, 0, 0.65)'
                    : '0 25px 55px -12px rgba(15, 23, 42, 0.4)',
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Box
                  sx={{
                    height: 6,
                    background: 'linear-gradient(90deg, #0D9488 0%, #0EA5E9 50%, #F97316 100%)',
                  }}
                />
                <Box sx={{ p: 3 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
                    <Chip
                      label="Sample Campus Route"
                      size="small"
                      sx={{
                        background: 'linear-gradient(135deg, rgba(13,148,136,0.14), rgba(2,132,199,0.14))',
                        color: 'primary.dark',
                        fontWeight: 700,
                      }}
                    />
                    <Chip
                      label="8:15 AM • Mon–Fri"
                      size="small"
                      sx={{
                        bgcolor: alpha('#F97316', 0.12),
                        color: 'secondary.dark',
                        fontWeight: 700,
                      }}
                    />
                  </Stack>

                  {/* Route Timeline Visual */}
                  <Box sx={{ display: 'flex', gap: 2, mb: 2.5 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 0.5 }}>
                      <Box
                        sx={{
                          width: 13,
                          height: 13,
                          borderRadius: '50%',
                          border: '3px solid #0D9488',
                          bgcolor: (theme) => alpha(theme.palette.primary.main, 0.2),
                        }}
                      />
                      <Box
                        sx={{
                          width: 2.5,
                          height: 36,
                          background: 'linear-gradient(180deg, #0D9488 0%, #F97316 100%)',
                          my: 0.5,
                          borderRadius: 2,
                        }}
                      />
                      <PlaceRounded sx={{ color: '#F97316', fontSize: 21 }} />
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2" fontWeight={700}>
                        Udupi Service Bus Stand
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                        Pickup radius: 2 km match
                      </Typography>
                      <Typography variant="subtitle2" fontWeight={700}>
                        SMVITM Campus, Bantakal
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Main Gate Drop-off
                      </Typography>
                    </Box>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Avatar
                        sx={{
                          width: 36,
                          height: 36,
                          background: 'linear-gradient(135deg, #6366F1 0%, #0EA5E9 100%)',
                          fontSize: '0.85rem',
                          fontWeight: 700,
                        }}
                      >
                        SR
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={700}>
                          3 seats available
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Swift Dzire • KA-20
                        </Typography>
                      </Box>
                    </Stack>
                    <Box
                      sx={{
                        px: 1.75,
                        py: 0.75,
                        borderRadius: 2.5,
                        background: 'linear-gradient(135deg, rgba(13,148,136,0.12), rgba(2,132,199,0.12))',
                        textAlign: 'right',
                      }}
                    >
                      <Typography variant="h6" fontWeight={800} color="primary.dark" lineHeight={1}>
                        ₹40
                      </Typography>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        per seat
                      </Typography>
                    </Box>
                  </Stack>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Why CampusPool Features */}
      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 9 } }}>
        <Box sx={{ textAlign: 'center', maxWidth: 620, mx: 'auto', mb: 6 }}>
          <Chip
            label="WHY CAMPUSPOOL"
            size="small"
            sx={{
              mb: 1.5,
              bgcolor: alpha('#0D9488', 0.12),
              color: 'primary.dark',
              fontWeight: 800,
              letterSpacing: '0.08em',
            }}
          />
          <Typography variant="h2" sx={{ mb: 1.5, fontSize: { xs: '1.75rem', md: '2.25rem' } }}>
            Built for daily campus travel
          </Typography>
          <Typography color="text.secondary">
            Designed around SMVITM routes so finding a reliable ride or filling empty seats takes less than a minute.
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {features.map((feature) => (
            <Grid item xs={12} md={4} key={feature.title}>
              <Paper
                elevation={1}
                sx={{
                  overflow: 'hidden',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  bgcolor: 'background.paper',
                  borderColor: alpha(feature.color, 0.22),
                  '&:hover': {
                    transform: 'translateY(-5px)',
                    boxShadow: `0 18px 34px -10px ${alpha(feature.color, 0.25)}`,
                    borderColor: feature.color,
                  },
                  transition: 'all 0.25s ease',
                }}
              >
                <Box sx={{ height: 5, background: feature.gradient }} />
                <Box sx={{ p: 3.5, flex: 1 }}>
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: 3.5,
                      background: feature.gradient,
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 2.5,
                      boxShadow: `0 8px 18px ${alpha(feature.color, 0.3)}`,
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" gutterBottom fontWeight={700}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {feature.description}
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* How It Works Section */}
      <Box
        sx={{
          bgcolor: (theme) => alpha(theme.palette.background.paper, 0.78),
          backdropFilter: 'blur(8px)',
          borderTop: '1px solid',
          borderBottom: '1px solid',
          borderColor: 'divider',
          py: { xs: 7, md: 9 },
        }}
      >
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', maxWidth: 600, mx: 'auto', mb: 6 }}>
            <Chip
              label="HOW IT WORKS"
              size="small"
              sx={{
                mb: 1.5,
                bgcolor: alpha('#F97316', 0.12),
                color: 'secondary.dark',
                fontWeight: 800,
                letterSpacing: '0.08em',
              }}
            />
            <Typography variant="h2" sx={{ fontSize: { xs: '1.75rem', md: '2.25rem' } }}>
              Three simple steps to share a ride
            </Typography>
          </Box>

          <Grid container spacing={3}>
            {steps.map((item) => (
              <Grid item xs={12} md={4} key={item.step}>
                <Paper
                  elevation={1}
                  sx={{
                    p: 3.5,
                    height: '100%',
                    borderRadius: 4,
                    bgcolor: 'background.paper',
                    borderColor: alpha(item.accent, 0.2),
                  }}
                >
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2.5 }}>
                    <Box
                      sx={{
                        width: 46,
                        height: 46,
                        borderRadius: '14px',
                        background: item.gradient,
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: `0 8px 18px ${alpha(item.accent, 0.28)}`,
                      }}
                    >
                      {item.icon}
                    </Box>
                    <Typography
                      variant="h3"
                      sx={{
                        fontWeight: 800,
                        color: alpha(item.accent, 0.24),
                      }}
                    >
                      {item.step}
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    {item.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {item.description}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Bottom CTA */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
        <Paper
          sx={{
            p: { xs: 4, md: 5 },
            borderRadius: 4,
            background: 'linear-gradient(120deg, #0F766E 0%, #0284C7 55%, #6366F1 100%)',
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'flex-start', md: 'center' },
            justifyContent: 'space-between',
            gap: 3,
            boxShadow: '0 20px 40px -12px rgba(2, 132, 199, 0.38)',
          }}
        >
          <Box>
            <Typography variant="h4" fontWeight={800} gutterBottom sx={{ color: '#FFFFFF' }}>
              Driving to college with empty seats?
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)', maxWidth: 560 }}>
              Post your one-time or recurring schedule in under a minute and help classmates reach campus comfortably.
            </Typography>
          </Box>
          <Button
            variant="contained"
            size="large"
            endIcon={<ArrowForwardRounded />}
            onClick={() => navigate('/offer-ride')}
            sx={{
              background: 'linear-gradient(135deg, #F97316 0%, #F59E0B 100%)',
              color: '#FFFFFF',
              fontWeight: 700,
              flexShrink: 0,
              boxShadow: '0 10px 24px rgba(249, 115, 22, 0.42)',
              '&:hover': {
                background: 'linear-gradient(135deg, #FB923C 0%, #FBBF24 100%)',
              },
            }}
          >
            Offer a Ride Now
          </Button>
        </Paper>
      </Container>
    </Box>
  );
};

export default Home;
