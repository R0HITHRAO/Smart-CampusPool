import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Button,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
  Chip,
  Stack,
  Divider,
  Avatar,
  TextField,
  alpha,
} from '@mui/material';
import {
  DirectionsCarRounded,
  EventRounded,
  PlaceRounded,
  AirlineSeatReclineNormalRounded,
  LockOutlined,
  AddCircleOutlineRounded,
  SearchRounded,
  CancelOutlined,
  AccessTimeRounded,
  VerifiedRounded,
  PinOutlined,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  runTransaction,
  getDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  formatRemainingTime,
  getRemainingCancelMs,
} from '../utils/cancellationWindow';

const CancellationControl = ({ createdAt, nowMs, buttonLabel, onCancel }) => {
  const remainingMs = getRemainingCancelMs(createdAt, nowMs);

  if (remainingMs <= 0) {
    return (
      <Button
        size="small"
        variant="outlined"
        disabled
        startIcon={<LockOutlined fontSize="small" />}
      >
        Cancel Locked (5m passed)
      </Button>
    );
  }

  return (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
      <Chip
        icon={<AccessTimeRounded sx={{ fontSize: 16 }} />}
        label={`${formatRemainingTime(remainingMs)} left`}
        size="small"
        color="warning"
        variant="outlined"
        sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
      />
      <Button
        size="small"
        color="error"
        variant="outlined"
        startIcon={<CancelOutlined fontSize="small" />}
        onClick={onCancel}
      >
        {buttonLabel}
      </Button>
    </Stack>
  );
};

const MyRides = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [offeredRides, setOfferedRides] = useState([]);
  const [bookedRides, setBookedRides] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [otpInputs, setOtpInputs] = useState({});
  const [otpErrors, setOtpErrors] = useState({});
  const [verifyingBookingId, setVerifyingBookingId] = useState(null);

  const fetchRides = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      setError('');

      const offeredQuery = query(
        collection(db, 'rides'),
        where('driverId', '==', currentUser.uid)
      );
      const driverBookingsQuery = query(
        collection(db, 'bookings'),
        where('driverId', '==', currentUser.uid)
      );
      const bookedQuery = query(
        collection(db, 'bookings'),
        where('passengerId', '==', currentUser.uid)
      );
      const [offeredSnapshot, driverBookingsSnapshot, bookedSnapshot] = await Promise.all([
        getDocs(offeredQuery),
        getDocs(driverBookingsQuery),
        getDocs(bookedQuery),
      ]);

      const bookingsByRideId = {};
      driverBookingsSnapshot.docs.forEach((bookingDoc) => {
        const data = bookingDoc.data();
        if (!data.rideId) return;
        if (!bookingsByRideId[data.rideId]) {
          bookingsByRideId[data.rideId] = [];
        }
        bookingsByRideId[data.rideId].push({
          bookingId: bookingDoc.id,
          ...data,
        });
      });

      const offeredData = offeredSnapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
        bookings: bookingsByRideId[docSnap.id] || [],
      }));
      setOfferedRides(offeredData);

      const bookingDocs = bookedSnapshot.docs.map((bookingDoc) => ({
        bookingId: bookingDoc.id,
        ...bookingDoc.data(),
      }));
      const uniqueRideIds = [...new Set(bookingDocs.map((b) => b.rideId).filter(Boolean))];
      const rideEntries = await Promise.all(
        uniqueRideIds.map(async (rideId) => {
          const rideDoc = await getDoc(doc(db, 'rides', rideId));
          return [rideId, rideDoc.exists() ? { id: rideDoc.id, ...rideDoc.data() } : null];
        })
      );
      const ridesById = Object.fromEntries(rideEntries);

      const bookedWithRides = bookingDocs
        .map((booking) => {
          const ride = ridesById[booking.rideId];
          return ride ? { ...booking, ride } : null;
        })
        .filter(Boolean);

      const bookedData = await Promise.all(
        bookedWithRides.map(async (booking) => {
          if (
            booking.status !== 'active' ||
            booking.ride.status === 'cancelled' ||
            booking.otpVerified
          ) {
            return booking;
          }
          try {
            const otpDoc = await getDoc(doc(db, 'bookings', booking.bookingId, 'secret', 'otp'));
            return {
              ...booking,
              pickupOtp: otpDoc.exists() ? otpDoc.data().otp : null,
            };
          } catch (otpErr) {
            console.warn('Could not read pickup OTP for booking:', booking.bookingId, otpErr);
            return booking;
          }
        })
      );

      setBookedRides(bookedData);
      setNowMs(Date.now());
    } catch (err) {
      console.error('Error fetching rides:', err);
      setError('Failed to load rides');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      fetchRides();
    } else {
      setLoading(false);
    }
  }, [currentUser, fetchRides]);

  useEffect(() => {
    const currentMs = Date.now();
    const hasActiveCountdown =
      offeredRides.some(
        (ride) => ride.status === 'active' && getRemainingCancelMs(ride.createdAt, currentMs) > 0
      ) ||
      bookedRides.some(
        (booking) =>
          booking.status === 'active' &&
          booking.ride?.status !== 'cancelled' &&
          !booking.otpVerified &&
          getRemainingCancelMs(booking.createdAt, currentMs) > 0
      );

    if (!hasActiveCountdown) return undefined;

    const timerId = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timerId);
  }, [offeredRides, bookedRides]);

  const handleCancelRide = async (rideId) => {
    try {
      setError('');
      const rideRef = doc(db, 'rides', rideId);
      await runTransaction(db, async (transaction) => {
        const rideSnapshot = await transaction.get(rideRef);
        if (!rideSnapshot.exists() || rideSnapshot.data().driverId !== currentUser.uid) {
          throw new Error('You are not allowed to cancel this ride.');
        }
        const rideData = rideSnapshot.data();
        if (rideData.status !== 'active') {
          throw new Error('This ride is no longer active.');
        }
        if (getRemainingCancelMs(rideData.createdAt, Date.now()) <= 0) {
          throw new Error('The 5-minute cancellation window for this ride has expired.');
        }
        transaction.update(rideRef, { status: 'cancelled' });
      });
      await fetchRides();
    } catch (err) {
      console.error('Error cancelling ride:', err);
      setError(
        err?.code === 'permission-denied'
          ? 'The 5-minute cancellation window for this ride has expired.'
          : err.message || 'Failed to cancel ride'
      );
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      setError('');
      const bookingRef = doc(db, 'bookings', bookingId);
      await runTransaction(db, async (transaction) => {
        const bookingSnapshot = await transaction.get(bookingRef);
        if (!bookingSnapshot.exists() || bookingSnapshot.data().passengerId !== currentUser.uid) {
          throw new Error('You are not allowed to cancel this booking.');
        }

        const bookingData = bookingSnapshot.data();
        if (bookingData.status !== 'active') {
          throw new Error('This booking is no longer active.');
        }
        if (bookingData.otpVerified) {
          throw new Error('This booking has already been verified at pickup and cannot be cancelled.');
        }
        if (getRemainingCancelMs(bookingData.createdAt, Date.now()) <= 0) {
          throw new Error('The 5-minute cancellation window for this booking has expired.');
        }

        const rideRef = doc(db, 'rides', bookingData.rideId);
        const rideSnapshot = await transaction.get(rideRef);
        transaction.update(bookingRef, { status: 'cancelled' });

        if (rideSnapshot.exists() && rideSnapshot.data().status === 'active') {
          const rideData = rideSnapshot.data();
          transaction.update(rideRef, {
            seats: rideData.seats + bookingData.seats,
            lastSeatAdjustmentBookingId: bookingRef.id,
          });
        }
      });
      await fetchRides();
    } catch (err) {
      console.error('Error cancelling booking:', err);
      setError(
        err?.code === 'permission-denied'
          ? 'The 5-minute cancellation window for this booking has expired.'
          : err.message || 'Failed to cancel booking'
      );
    }
  };

  const handleVerifyBookingOtp = async (bookingId) => {
    const enteredOtp = (otpInputs[bookingId] || '').trim();
    if (!/^\d{4}$/.test(enteredOtp)) {
      setOtpErrors((prev) => ({
        ...prev,
        [bookingId]: 'Enter the 4-digit OTP shared by the passenger.',
      }));
      return;
    }

    try {
      setVerifyingBookingId(bookingId);
      setOtpErrors((prev) => ({ ...prev, [bookingId]: '' }));
      setError('');

      await updateDoc(doc(db, 'bookings', bookingId), {
        otpVerified: true,
        otpVerifiedAt: serverTimestamp(),
        verifiedOtp: enteredOtp,
      });

      setOtpInputs((prev) => ({ ...prev, [bookingId]: '' }));
      await fetchRides();
    } catch (err) {
      console.error('Error verifying OTP:', err);
      setOtpErrors((prev) => ({
        ...prev,
        [bookingId]:
          err?.code === 'permission-denied'
            ? 'Incorrect OTP. Ask the passenger for the 4-digit pickup OTP.'
            : err.message || 'Failed to verify OTP',
      }));
    } finally {
      setVerifyingBookingId(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'completed':
        return 'info';
      case 'cancelled':
        return 'error';
      default:
        return 'default';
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
            Sign in to view your rides
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Track rides you have offered and bookings you have made with classmates.
          </Typography>
          <Button variant="contained" size="large" onClick={() => navigate('/login')}>
            Login to Continue
          </Button>
        </Paper>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <CircularProgress />
          <Typography variant="body2" color="text.secondary">
            Loading your rides...
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Box sx={{ py: { xs: 3, md: 5 } }}>
      <Container maxWidth="md">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={2}
          sx={{ mb: 3.5 }}
        >
          <Box>
            <Typography variant="h3" fontWeight={800} gutterBottom>
              My Rides
            </Typography>
            <Typography color="text.secondary">
              Manage rides you are driving and seats you have reserved.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<SearchRounded />}
              onClick={() => navigate('/find-ride')}
            >
              Find Ride
            </Button>
            <Button
              variant="contained"
              startIcon={<AddCircleOutlineRounded />}
              onClick={() => navigate('/offer-ride')}
            >
              Offer Ride
            </Button>
          </Stack>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Paper
          elevation={1}
          sx={{
            p: 0.75,
            mb: 3.5,
            borderRadius: 3,
            bgcolor: alpha('#0D9488', 0.08),
          }}
        >
          <Tabs
            value={activeTab}
            onChange={(e, newValue) => setActiveTab(newValue)}
            variant="fullWidth"
            TabIndicatorProps={{ style: { display: 'none' } }}
            sx={{
              minHeight: 46,
              '& .MuiTab-root': {
                minHeight: 46,
                borderRadius: 2.25,
                color: 'text.secondary',
                transition: 'all 0.2s ease',
              },
              '& .Mui-selected': {
                background: 'linear-gradient(135deg, #0D9488 0%, #0284C7 100%)',
                color: '#FFFFFF !important',
                boxShadow: '0 4px 12px rgba(13, 148, 136, 0.28)',
              },
            }}
          >
            <Tab label={`Rides Offered (${offeredRides.length})`} />
            <Tab label={`Rides Booked (${bookedRides.length})`} />
          </Tabs>
        </Paper>

        {activeTab === 0 ? (
          <Grid container spacing={2.5}>
            {offeredRides.map((ride) => (
              <Grid item xs={12} key={ride.id}>
                <Card>
                  <CardContent sx={{ p: 3 }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={1.5}
                      sx={{ mb: 2 }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Chip
                          label={ride.status.toUpperCase()}
                          color={getStatusColor(ride.status)}
                          size="small"
                        />
                        <Chip
                          icon={<EventRounded sx={{ fontSize: 16 }} />}
                          label={format(ride.dateTime.toDate(), 'EEE, MMM d • p')}
                          size="small"
                          variant="outlined"
                        />
                      </Stack>

                      <Typography variant="h6" fontWeight={800} color="primary.main">
                        ₹{ride.price} <Typography component="span" variant="caption" color="text.secondary">/ seat</Typography>
                      </Typography>
                    </Stack>

                    {/* Route Timeline */}
                    <Box sx={{ display: 'flex', gap: 1.75, mb: 2 }}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 0.5 }}>
                        <Box
                          sx={{
                            width: 11,
                            height: 11,
                            borderRadius: '50%',
                            border: '3px solid #0D9488',
                            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.2),
                          }}
                        />
                        <Box
                          sx={{
                            width: 2.5,
                            flexGrow: 1,
                            minHeight: 20,
                            background: 'linear-gradient(180deg, #0D9488 0%, #F97316 100%)',
                            my: 0.5,
                            borderRadius: 2,
                          }}
                        />
                        <PlaceRounded sx={{ color: '#F97316', fontSize: 19 }} />
                      </Box>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="subtitle2" fontWeight={700} noWrap title={ride.source}>
                          {ride.source}
                        </Typography>
                        <Box sx={{ height: 12 }} />
                        <Typography variant="subtitle2" fontWeight={700} noWrap title={ride.destination}>
                          {ride.destination}
                        </Typography>
                      </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={1.5}
                    >
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Chip
                          icon={<AirlineSeatReclineNormalRounded sx={{ fontSize: 16 }} />}
                          label={`${ride.seats} seats available`}
                          size="small"
                          sx={{ bgcolor: 'action.hover' }}
                        />
                        {ride.carModel && (
                          <Typography variant="caption" color="text.secondary" fontWeight={500}>
                            {ride.carModel} • {ride.carNumber}
                          </Typography>
                        )}
                      </Stack>

                      {ride.status === 'active' && (
                        <CancellationControl
                          createdAt={ride.createdAt}
                          nowMs={nowMs}
                          buttonLabel="Cancel Ride"
                          onCancel={() => handleCancelRide(ride.id)}
                        />
                      )}
                    </Stack>

                    {ride.bookings?.length > 0 && (
                      <>
                        <Divider sx={{ my: 2 }} />
                        <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
                          Passengers & Pickup Verification ({ride.bookings.length})
                        </Typography>
                        <Stack spacing={1.5}>
                          {ride.bookings.map((booking) => (
                            <Box
                              key={booking.bookingId}
                              sx={{
                                p: 1.75,
                                borderRadius: 2.5,
                                border: '1px solid',
                                borderColor: booking.otpVerified ? 'success.light' : 'divider',
                                bgcolor: (theme) =>
                                  booking.otpVerified
                                    ? alpha(theme.palette.success.main, 0.06)
                                    : theme.palette.action.hover,
                                display: 'flex',
                                flexDirection: { xs: 'column', sm: 'row' },
                                justifyContent: 'space-between',
                                alignItems: { xs: 'flex-start', sm: 'center' },
                                gap: 1.5,
                              }}
                            >
                              <Stack direction="row" spacing={1.25} alignItems="center">
                                <Avatar
                                  sx={{
                                    width: 30,
                                    height: 30,
                                    bgcolor: (theme) => alpha(theme.palette.primary.main, 0.14),
                                    color: 'primary.dark',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                  }}
                                >
                                  {(booking.passengerEmail?.[0] || 'P').toUpperCase()}
                                </Avatar>
                                <Box>
                                  <Typography variant="body2" fontWeight={600}>
                                    {booking.passengerEmail}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {booking.seats} {booking.seats === 1 ? 'seat' : 'seats'} booked
                                  </Typography>
                                </Box>
                              </Stack>

                              {booking.status === 'cancelled' ? (
                                <Chip label="CANCELLED" color="error" size="small" variant="outlined" />
                              ) : booking.otpVerified ? (
                                <Chip
                                  icon={<VerifiedRounded sx={{ fontSize: 16 }} />}
                                  label="OTP Verified • Continue Ride"
                                  color="success"
                                  size="small"
                                />
                              ) : ride.status === 'active' ? (
                                <Stack
                                  direction={{ xs: 'column', sm: 'row' }}
                                  spacing={1}
                                  alignItems={{ xs: 'stretch', sm: 'flex-start' }}
                                >
                                  <TextField
                                    size="small"
                                    label="4-digit OTP"
                                    placeholder="e.g., 4829"
                                    value={otpInputs[booking.bookingId] || ''}
                                    onChange={(e) => {
                                      const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                      setOtpInputs((prev) => ({
                                        ...prev,
                                        [booking.bookingId]: digits,
                                      }));
                                      if (otpErrors[booking.bookingId]) {
                                        setOtpErrors((prev) => ({
                                          ...prev,
                                          [booking.bookingId]: '',
                                        }));
                                      }
                                    }}
                                    error={!!otpErrors[booking.bookingId]}
                                    helperText={otpErrors[booking.bookingId] || ''}
                                    inputProps={{
                                      maxLength: 4,
                                      inputMode: 'numeric',
                                      style: { letterSpacing: '0.18em', fontWeight: 700, width: 96 },
                                    }}
                                  />
                                  <Button
                                    variant="contained"
                                    size="small"
                                    disabled={verifyingBookingId === booking.bookingId}
                                    onClick={() => handleVerifyBookingOtp(booking.bookingId)}
                                    sx={{ height: 40 }}
                                  >
                                    {verifyingBookingId === booking.bookingId
                                      ? 'Verifying...'
                                      : 'Verify OTP'}
                                  </Button>
                                </Stack>
                              ) : (
                                <Chip label="RIDE CANCELLED" color="error" size="small" variant="outlined" />
                              )}
                            </Box>
                          ))}
                        </Stack>
                      </>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}

            {offeredRides.length === 0 && (
              <Grid item xs={12}>
                <Paper elevation={1} sx={{ p: 5, textAlign: 'center', borderRadius: 4, borderStyle: 'dashed' }}>
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
                      color: 'primary.main',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 1.5,
                    }}
                  >
                    <DirectionsCarRounded />
                  </Box>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    No offered rides yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                    Heading to campus? Share your empty seats with fellow SMVITM students.
                  </Typography>
                  <Button variant="contained" onClick={() => navigate('/offer-ride')}>
                    Offer a Ride
                  </Button>
                </Paper>
              </Grid>
            )}
          </Grid>
        ) : (
          <Grid container spacing={2.5}>
            {bookedRides.map((booking) => (
              <Grid item xs={12} key={booking.bookingId}>
                <Card>
                  <CardContent sx={{ p: 3 }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={1.5}
                      sx={{ mb: 2 }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Chip
                          label={(booking.ride.status === 'cancelled' ? 'cancelled' : booking.status).toUpperCase()}
                          color={getStatusColor(booking.ride.status === 'cancelled' ? 'cancelled' : booking.status)}
                          size="small"
                        />
                        <Chip
                          icon={<EventRounded sx={{ fontSize: 16 }} />}
                          label={format(booking.ride.dateTime.toDate(), 'EEE, MMM d • p')}
                          size="small"
                          variant="outlined"
                        />
                      </Stack>

                      <Typography variant="h6" fontWeight={800} color="primary.main">
                        ₹{booking.seats * booking.ride.price}{' '}
                        <Typography component="span" variant="caption" color="text.secondary">
                          total ({booking.seats} {booking.seats === 1 ? 'seat' : 'seats'})
                        </Typography>
                      </Typography>
                    </Stack>

                    {/* Route Timeline */}
                    <Box sx={{ display: 'flex', gap: 1.75, mb: 2 }}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 0.5 }}>
                        <Box
                          sx={{
                            width: 11,
                            height: 11,
                            borderRadius: '50%',
                            border: '3px solid #0D9488',
                            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.2),
                          }}
                        />
                        <Box
                          sx={{
                            width: 2.5,
                            flexGrow: 1,
                            minHeight: 20,
                            background: 'linear-gradient(180deg, #0D9488 0%, #F97316 100%)',
                            my: 0.5,
                            borderRadius: 2,
                          }}
                        />
                        <PlaceRounded sx={{ color: '#F97316', fontSize: 19 }} />
                      </Box>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="subtitle2" fontWeight={700} noWrap title={booking.ride.source}>
                          {booking.ride.source}
                        </Typography>
                        <Box sx={{ height: 12 }} />
                        <Typography variant="subtitle2" fontWeight={700} noWrap title={booking.ride.destination}>
                          {booking.ride.destination}
                        </Typography>
                      </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={1.5}
                    >
                      <Stack direction="row" spacing={1.25} alignItems="center">
                        <Avatar
                          sx={{
                            width: 30,
                            height: 30,
                            bgcolor: (theme) => alpha(theme.palette.primary.main, 0.14),
                            color: 'primary.dark',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                          }}
                        >
                          {(booking.ride.driverEmail?.[0] || 'D').toUpperCase()}
                        </Avatar>
                        <Typography variant="body2" color="text.secondary">
                          Driver: <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>{booking.ride.driverEmail}</Box>
                        </Typography>
                      </Stack>

                      {booking.status === 'active' && booking.ride.status !== 'cancelled' && (
                        booking.otpVerified ? (
                          <Chip
                            icon={<VerifiedRounded sx={{ fontSize: 16 }} />}
                            label="OTP Verified • Ride Confirmed"
                            color="success"
                            size="small"
                          />
                        ) : (
                          <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            spacing={1}
                            alignItems={{ xs: 'flex-start', sm: 'center' }}
                            flexWrap="wrap"
                            useFlexGap
                          >
                            {booking.pickupOtp && (
                              <Chip
                                icon={<PinOutlined sx={{ fontSize: 16 }} />}
                                label={`Pickup OTP: ${booking.pickupOtp}`}
                                size="small"
                                color="primary"
                                sx={{ fontWeight: 800, letterSpacing: '0.06em' }}
                              />
                            )}
                            <CancellationControl
                              createdAt={booking.createdAt}
                              nowMs={nowMs}
                              buttonLabel="Cancel Booking"
                              onCancel={() => handleCancelBooking(booking.bookingId)}
                            />
                          </Stack>
                        )
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}

            {bookedRides.length === 0 && (
              <Grid item xs={12}>
                <Paper elevation={1} sx={{ p: 5, textAlign: 'center', borderRadius: 4, borderStyle: 'dashed' }}>
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
                      color: 'primary.main',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 1.5,
                    }}
                  >
                    <SearchRounded />
                  </Box>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    No booked rides yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                    Search available routes around campus to reserve your seat.
                  </Typography>
                  <Button variant="contained" onClick={() => navigate('/find-ride')}>
                    Find a Ride
                  </Button>
                </Paper>
              </Grid>
            )}
          </Grid>
        )}
      </Container>
    </Box>
  );
};

export default MyRides;
