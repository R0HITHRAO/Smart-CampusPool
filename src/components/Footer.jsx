import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Typography, Stack, Link, Divider } from '@mui/material';
import { CommuteRounded } from '@mui/icons-material';
import { alpha, useTheme } from '@mui/material/styles';

const Footer = () => {
  const theme = useTheme();
  return (
    <Box
      component="footer"
      sx={{
        mt: 'auto',
        bgcolor: alpha(theme.palette.background.paper, 0.92),
        backdropFilter: 'blur(8px)',
        position: 'relative',
      }}
    >
      <Box
        sx={{
          height: 3,
          width: '100%',
          background: 'linear-gradient(90deg, #0D9488 0%, #0EA5E9 50%, #F97316 100%)',
        }}
      />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={2}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #0D9488 0%, #0284C7 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 4px 12px rgba(13, 148, 136, 0.25)',
              }}
            >
              <CommuteRounded sx={{ fontSize: 18 }} />
            </Box>
            <Box>
              <Typography variant="subtitle2" fontWeight={800}>
                Smart CampusPool
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Shri Madhwa Vadiraja Institute of Technology & Management
              </Typography>
            </Box>
          </Box>

          <Stack direction="row" spacing={3}>
            <Link component={RouterLink} to="/find-ride" underline="hover" color="primary.dark" variant="body2" fontWeight={600}>
              Find a Ride
            </Link>
            <Link component={RouterLink} to="/offer-ride" underline="hover" color="info.dark" variant="body2" fontWeight={600}>
              Offer a Ride
            </Link>
            <Link component={RouterLink} to="/my-rides" underline="hover" color="secondary.dark" variant="body2" fontWeight={600}>
              My Rides
            </Link>
          </Stack>
        </Stack>

        <Divider sx={{ my: 2.5 }} />

        <Typography variant="caption" color="text.secondary">
          © {new Date().getFullYear()} Smart CampusPool • Built for vibrant, sustainable campus commuting.
        </Typography>
      </Container>
    </Box>
  );
};

export default Footer;
