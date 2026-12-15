import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Autocomplete,
  Chip,
  Stack,
  Divider,
  InputAdornment,
  Avatar,
  alpha,
} from '@mui/material';
import {
  SearchRounded,
  TripOriginRounded,
  PlaceRounded,
  EventRounded,
  AirlineSeatReclineNormalRounded,
  DirectionsCarRounded,
  MapRounded,
  RouteRounded,
} from '@mui/icons-material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { format } from 'date-fns';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { collection, query, where, getDocs, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getMapOptions, getRoute, isWithinDefaultLocation } from '../utils/maps';
import { useLocationSearch } from '../hooks/useLocationSearch';
import { handleNotification, requestBrowserNotificationPermission } from '../utils/notifications';
import { configureMapIcons } from '../utils/mapIcons';
import { generatePickupOtp } from '../utils/otp';
import { getNextRideExpirationDelayMs, isRideUpcoming } from '../utils/rideTime';

// Fix Leaflet default icon issue and apply local marker assets
delete L.Icon.Default.prototype._getIconUrl;
configureMapIcons();

const getRouteKey = (routeGeometry) => {
  const coords = routeGeometry?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length === 0) return 'empty';
  const first = coords[0];
  const last = coords[coords.length - 1];
  return `${coords.length}-${first?.[0]}-${first?.[1]}-${last?.[0]}-${last?.[1]}`;
};

const SIGN_IN_REQUIRED_MESSAGE =
  'Sign in with a verified @sode-edu.in account to search for rides.';

const FitMapToRoute = ({ searchResults, sourceLocation, destinationLocation }) => {
  const map = useMap();

  useEffect(() => {
    try {
      const points = [];
      if (sourceLocation?.lat && sourceLocation?.lng) {
        points.push([sourceLocation.lat, sourceLocation.lng]);
      }
      if (destinationLocation?.lat && destinationLocation?.lng) {
        points.push([destinationLocation.lat, destinationLocation.lng]);
      }
      if (Array.isArray(searchResults)) {
        searchResults.forEach((ride) => {
          if (ride?.sourceLocation?.lat && ride?.sourceLocation?.lng) {
            points.push([ride.sourceLocation.lat, ride.sourceLocation.lng]);
          }
          if (ride?.destinationLocation?.lat && ride?.destinationLocation?.lng) {
            points.push([ride.destinationLocation.lat, ride.destinationLocation.lng]);
          }
        });
      }
      if (points.length === 1) {
        map.setView(points[0], 13);
      } else if (points.length > 1) {
        map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 14 });
      }
    } catch (err) {
      console.error('Error fitting map bounds:', err);
    }
  }, [map, searchResults, sourceLocation, destinationLocation]);

  return null;
};

// Top-level MapView so map container does not remount on search input changes
const MapView = ({ searchResults, routeGeometry, sourceLocation, destinationLocation }) => {
  const [mapError, setMapError] = useState(false);

  const renderGeoJSON = () => {
    try {
      if (!routeGeometry || !routeGeometry.geometry) return null;
      return (
        <GeoJSON
          key={getRouteKey(routeGeometry)}
          data={routeGeometry}
          className="route-line"
          style={{ color: '#0F766E', weight: 5, opacity: 0.85 }}
        />
      );
    } catch (error) {
      console.error('Error rendering GeoJSON:', error);
      return null;
    }
  };

  const renderMarkers = () => {
    try {
      if (!Array.isArray(searchResults)) return null;
      return searchResults.map((ride) => {
        if (!ride?.sourceLocation?.lat) return null;
        return (
          <Marker
            key={ride.id}
            position={[ride.sourceLocation.lat, ride.sourceLocation.lng]}
          >
            <Popup>
              <Typography variant="subtitle2" fontWeight={700}>
                {ride.source}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {ride.seats} seats • ₹{ride.price}/seat
              </Typography>
            </Popup>
          </Marker>
        );
      });
    } catch (error) {
      console.error('Error rendering markers:', error);
      return null;
    }
  };

  if (mapError) {
    return (
      <Box
        sx={{
          height: '100%',
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3,
        }}
      >
        <Typography color="error" variant="body2">
          Map could not be loaded. Please refresh the page.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', width: '100%' }}>
      <MapContainer
        {...getMapOptions()}
        style={{ height: '100%', width: '100%' }}
        onError={(e) => {
          console.error('Map error:', e);
          setMapError(true);
        }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <FitMapToRoute
          searchResults={searchResults}
          sourceLocation={sourceLocation}
          destinationLocation={destinationLocation}
        />
        {renderGeoJSON()}
        {renderMarkers()}
      </MapContainer>
    </Box>
  );
};

const FindRide = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedRide, setSelectedRide] = useState(null);
  const [bookingSeats, setBookingSeats] = useState(1);
  const [routeGeometry, setRouteGeometry] = useState(null);
  const [showBookingDialog, setShowBookingDialog] = useState(false);

  useEffect(() => {
    const delayMs = getNextRideExpirationDelayMs(searchResults);
    if (delayMs === null) return undefined;

    const timerId = setTimeout(() => {
      const currentMs = Date.now();
      setSearchResults((prev) => prev.filter((ride) => isRideUpcoming(ride.dateTime, currentMs)));
    }, delayMs);

    return () => clearTimeout(timerId);
  }, [searchResults]);

  const [searchData, setSearchData] = useState({
    source: '',
    sourceDetails: null,
    destination: '',
    destinationDetails: null,
    date: null,
  });

  const {
    options: sourceOptions,
    loading: sourceSearchLoading,
    search: searchSource,
    cancel: cancelSourceSearch,
  } = useLocationSearch(setError);
  const {
    options: destinationOptions,
    loading: destinationSearchLoading,
    search: searchDestination,
    cancel: cancelDestinationSearch,
  } = useLocationSearch(setError);

  const handleSourceSelect = async (event, place) => {
    if (!place || typeof place !== 'object') {
      setSearchData((prev) => ({ ...prev, sourceDetails: null }));
      setRouteGeometry(null);
      return;
    }
    try {
      setError('');
      if (!Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lng))) {
        setSearchData((prev) => ({ ...prev, sourceDetails: null }));
        setError('Invalid location data. Please try again.');
        return;
      }
      if (!isWithinDefaultLocation(place.lat, place.lng)) {
        setSearchData((prev) => ({ ...prev, sourceDetails: null }));
        setError('Source location must be within the SMVITM campus region');
        return;
      }

      const formattedPlace = {
        ...place,
        location: { lat: place.lat, lng: place.lng },
      };

      setSearchData((prev) => ({
        ...prev,
        source: place.display_name,
        sourceDetails: formattedPlace,
      }));

      if (searchData.destinationDetails?.location) {
        setLoading(true);
        try {
          const routeResult = await getRoute(
            { lat: place.lat, lng: place.lng },
            searchData.destinationDetails.location
          );
          setRouteGeometry(routeResult?.geometry || null);
        } finally {
          setLoading(false);
        }
      }
    } catch (err) {
      console.error('Error in handleSourceSelect:', err);
      setRouteGeometry(null);
      setLoading(false);
    }
  };

  const handleDestinationSelect = async (event, place) => {
    if (!place || typeof place !== 'object') {
      setSearchData((prev) => ({ ...prev, destinationDetails: null }));
      setRouteGeometry(null);
      return;
    }
    try {
      setError('');
      if (!Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lng))) {
        setSearchData((prev) => ({ ...prev, destinationDetails: null }));
        setError('Invalid location data. Please try again.');
        return;
      }
      if (!isWithinDefaultLocation(place.lat, place.lng)) {
        setSearchData((prev) => ({ ...prev, destinationDetails: null }));
        setError('Destination location must be within the SMVITM campus region');
        return;
      }

      const formattedPlace = {
        ...place,
        location: { lat: place.lat, lng: place.lng },
      };

      setSearchData((prev) => ({
        ...prev,
        destination: place.display_name,
        destinationDetails: formattedPlace,
      }));

      if (searchData.sourceDetails?.location) {
        setLoading(true);
        try {
          const routeResult = await getRoute(
            searchData.sourceDetails.location,
            { lat: place.lat, lng: place.lng }
          );
          setRouteGeometry(routeResult?.geometry || null);
        } finally {
          setLoading(false);
        }
      }
    } catch (err) {
      console.error('Error in handleDestinationSelect:', err);
      setRouteGeometry(null);
      setLoading(false);
    }
  };

  const calculateDistance = (point1, point2) => {
    const R = 6371e3;
    const φ1 = (point1.lat * Math.PI) / 180;
    const φ2 = (point2.lat * Math.PI) / 180;
    const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
    const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };

  const handleSearch = async () => {
    if (!currentUser) {
      setSearchResults([]);
      setHasSearched(false);
      setRouteGeometry(null);
      setError(SIGN_IN_REQUIRED_MESSAGE);
      return;
    }

    try {
      setError('');
      setLoading(true);

      if (!searchData.sourceDetails || !searchData.destinationDetails) {
        setError('Please select valid source and destination locations');
        setLoading(false);
        return;
      }

      if (!searchData.sourceDetails.location || !searchData.destinationDetails.location) {
        setError('Location data is invalid. Please reselect your locations.');
        setLoading(false);
        return;
      }

      const now = new Date();
      const nowMs = now.getTime();
      let ridesQuery = collection(db, 'rides');
      if (searchData.date) {
        const startOfSelectedDay = new Date(searchData.date);
        startOfSelectedDay.setHours(0, 0, 0, 0);
        const endDate = new Date(searchData.date);
        endDate.setHours(23, 59, 59, 999);

        if (endDate.getTime() <= nowMs) {
          setHasSearched(true);
          setSearchResults([]);
          setLoading(false);
          return;
        }

        const startDate = startOfSelectedDay.getTime() > nowMs ? startOfSelectedDay : now;

        ridesQuery = query(
          ridesQuery,
          where('status', '==', 'active'),
          where('dateTime', '>=', startDate),
          where('dateTime', '<=', endDate)
        );
      } else {
        ridesQuery = query(
          ridesQuery,
          where('status', '==', 'active'),
          where('dateTime', '>=', now)
        );
      }

      const querySnapshot = await getDocs(ridesQuery);
      const rides = [];
      querySnapshot.forEach((docSnap) => {
        try {
          const rideData = docSnap.data();
          if (!rideData.sourceLocation || !rideData.destinationLocation) return;
          if (!isRideUpcoming(rideData.dateTime, nowMs)) return;

          const sourceDistance = calculateDistance(
            searchData.sourceDetails.location,
            rideData.sourceLocation
          );
          const destinationDistance = calculateDistance(
            searchData.destinationDetails.location,
            rideData.destinationLocation
          );

          if (sourceDistance <= 2000 && destinationDistance <= 2000) {
            rides.push({ id: docSnap.id, ...rideData });
          }
        } catch (itemError) {
          console.error('Error processing ride item:', itemError);
        }
      });

      setHasSearched(true);
      setSearchResults(rides);

      if (rides.length > 0) {
        try {
          const routeResult = await getRoute(
            searchData.sourceDetails.location,
            searchData.destinationDetails.location
          );
          setRouteGeometry(routeResult.geometry);
        } catch (err) {
          console.error('Error getting route:', err);
        }
      }
    } catch (err) {
      console.error('Search error details:', err);
      setError(
        err.code === 'permission-denied'
          ? 'Ride access was denied. Sign out and sign in again with a verified @sode-edu.in account.'
          : 'Failed to search for rides: ' + (err.message || 'Unknown error')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBookRide = async () => {
    if (!currentUser) {
      setError('Please login to book a ride');
      return;
    }
    if (!selectedRide) {
      setError('Please select a ride to book');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setBookingSuccess('');
      const notificationPermissionGranted = await requestBrowserNotificationPermission();

      const seatsToBook = Number(bookingSeats);
      const rideRef = doc(db, 'rides', selectedRide.id);
      const bookingRef = doc(collection(db, 'bookings'));
      const otpRef = doc(db, 'bookings', bookingRef.id, 'secret', 'otp');
      const pickupOtp = generatePickupOtp();

      await runTransaction(db, async (transaction) => {
        const rideSnapshot = await transaction.get(rideRef);
        if (!rideSnapshot.exists()) {
          throw new Error('This ride is no longer available.');
        }

        const rideData = rideSnapshot.data();
        if (rideData.status !== 'active') {
          throw new Error('This ride is no longer available.');
        }
        if (!isRideUpcoming(rideData.dateTime)) {
          throw new Error('This ride has already departed and can no longer be booked.');
        }
        if (rideData.driverId === currentUser.uid) {
          throw new Error('You cannot book your own ride.');
        }
        if (!Number.isInteger(seatsToBook) || seatsToBook < 1) {
          throw new Error('Select a valid number of seats.');
        }
        if (!Number.isInteger(rideData.seats) || seatsToBook > rideData.seats) {
          throw new Error('Not enough seats are available. Please search again.');
        }

        transaction.set(bookingRef, {
          rideId: rideSnapshot.id,
          driverId: rideData.driverId,
          driverEmail: rideData.driverEmail || '',
          passengerId: currentUser.uid,
          passengerEmail: currentUser.email,
          seats: seatsToBook,
          status: 'active',
          otpVerified: false,
          createdAt: serverTimestamp(),
          source: rideData.source,
          destination: rideData.destination,
          dateTime: rideData.dateTime,
        });
        transaction.set(otpRef, {
          otp: pickupOtp,
          passengerId: currentUser.uid,
          driverId: rideData.driverId,
          createdAt: serverTimestamp(),
        });
        transaction.update(rideRef, {
          seats: rideData.seats - seatsToBook,
          lastSeatAdjustmentBookingId: bookingRef.id,
        });
      });

      const notificationShown =
        notificationPermissionGranted &&
        handleNotification('BOOKING_CONFIRMATION', {
          source: selectedRide.source,
          destination: selectedRide.destination,
          dateTime: selectedRide.dateTime,
          passengerEmail: currentUser.email,
          seats: seatsToBook,
          driverName: selectedRide.driverEmail,
        });
      setBookingSuccess(
        notificationShown
          ? `Booking confirmed! Your pickup OTP is ${pickupOtp}. Share it with the driver at pickup.`
          : `Booking confirmed! Your pickup OTP is ${pickupOtp}. Share it with the driver at pickup (also saved in My Rides).`
      );

      setShowBookingDialog(false);
      setSelectedRide(null);
      await handleSearch();
    } catch (err) {
      setError(err.message || 'Failed to book ride. Please try again.');
      console.error('Error booking ride:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ py: { xs: 3, md: 5 } }}>
      <Container maxWidth="lg">
        {/* Page Header */}
        <Box sx={{ mb: 3.5 }}>
          <Chip
            icon={<RouteRounded sx={{ fontSize: 16, color: '#FFFFFF !important' }} />}
            label="2 km Radius Route Matching"
            size="small"
            sx={{
              mb: 1,
              background: 'linear-gradient(135deg, #0D9488 0%, #0284C7 100%)',
              color: '#FFFFFF',
            }}
          />
          <Typography variant="h3" fontWeight={800} gutterBottom>
            Find a Ride
          </Typography>
          <Typography color="text.secondary">
            Search verified rides near your pickup and drop-off points around SMVITM.
          </Typography>
        </Box>

        {/* Search Card */}
        <Paper elevation={3} sx={{ overflow: 'hidden', mb: 4, borderRadius: 4 }}>
          <Box
            sx={{
              height: 5,
              background: 'linear-gradient(90deg, #0D9488 0%, #0EA5E9 55%, #F97316 100%)',
            }}
          />
          <Box sx={{ p: { xs: 2.5, md: 3.5 } }}>
          {error && (
            <Alert
              severity="error"
              sx={{ mb: 2.5 }}
              action={
                error === SIGN_IN_REQUIRED_MESSAGE ? (
                  <Button component={RouterLink} to="/login" color="inherit" size="small">
                    Sign in
                  </Button>
                ) : null
              }
            >
              {error}
            </Alert>
          )}
          {bookingSuccess && (
            <Alert severity="success" sx={{ mb: 2.5 }}>
              {bookingSuccess}
            </Alert>
          )}

          <Box component="form" noValidate>
            <Grid container spacing={2} alignItems="flex-start">
              <Grid item xs={12} md={4}>
                <Autocomplete
                  id="source-autocomplete"
                  options={sourceOptions}
                  filterOptions={(options) => options}
                  loading={sourceSearchLoading}
                  loadingText="Searching locations..."
                  getOptionLabel={(option) =>
                    typeof option === 'string' ? option : option.display_name || ''
                  }
                  inputValue={searchData.source}
                  onInputChange={(event, newInputValue, reason) => {
                    setSearchData((prev) => ({
                      ...prev,
                      source: newInputValue,
                      ...(reason === 'input' || reason === 'clear' ? { sourceDetails: null } : {}),
                    }));
                    if (reason === 'input' || reason === 'clear') {
                      searchSource(newInputValue);
                    } else {
                      cancelSourceSearch();
                    }
                  }}
                  onChange={handleSourceSelect}
                  value={searchData.sourceDetails || null}
                  isOptionEqualToValue={(option, value) =>
                    option && value ? option.place_id === value.place_id : false
                  }
                  noOptionsText={
                    searchData.source.trim().length < 3
                      ? 'Type at least 3 characters to search'
                      : 'No matching locations found. Try Udupi, Manipal, Bantakal, or SMVITM.'
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Pickup Location"
                      required
                      fullWidth
                      placeholder="e.g., Udupi, Manipal..."
                      error={!!error && error.toLowerCase().includes('source')}
                      helperText={
                        !searchData.sourceDetails && searchData.source.length > 0
                          ? 'Select a suggestion from the dropdown'
                          : ''
                      }
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <TripOriginRounded sx={{ fontSize: 18, color: 'primary.main' }} />
                            </InputAdornment>
                            {params.InputProps.startAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                />
              </Grid>

              <Grid item xs={12} md={4}>
                <Autocomplete
                  id="destination-autocomplete"
                  options={destinationOptions}
                  filterOptions={(options) => options}
                  loading={destinationSearchLoading}
                  loadingText="Searching locations..."
                  getOptionLabel={(option) =>
                    typeof option === 'string' ? option : option.display_name || ''
                  }
                  inputValue={searchData.destination}
                  onInputChange={(event, newInputValue, reason) => {
                    setSearchData((prev) => ({
                      ...prev,
                      destination: newInputValue,
                      ...(reason === 'input' || reason === 'clear' ? { destinationDetails: null } : {}),
                    }));
                    if (reason === 'input' || reason === 'clear') {
                      searchDestination(newInputValue);
                    } else {
                      cancelDestinationSearch();
                    }
                  }}
                  onChange={handleDestinationSelect}
                  value={searchData.destinationDetails || null}
                  isOptionEqualToValue={(option, value) =>
                    option && value ? option.place_id === value.place_id : false
                  }
                  noOptionsText={
                    searchData.destination.trim().length < 3
                      ? 'Type at least 3 characters to search'
                      : 'No matching locations found. Try Udupi, Manipal, Bantakal, or SMVITM.'
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Drop-off Location"
                      required
                      fullWidth
                      placeholder="e.g., Bantakal, SMVITM..."
                      error={!!error && error.toLowerCase().includes('destination')}
                      helperText={
                        !searchData.destinationDetails && searchData.destination.length > 0
                          ? 'Select a suggestion from the dropdown'
                          : ''
                      }
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <PlaceRounded sx={{ fontSize: 20, color: 'secondary.dark' }} />
                            </InputAdornment>
                            {params.InputProps.startAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <DatePicker
                    label="Date (optional)"
                    value={searchData.date}
                    onChange={(newDate) => setSearchData((prev) => ({ ...prev, date: newDate }))}
                    slotProps={{ textField: { fullWidth: true } }}
                    minDate={new Date()}
                  />
                </LocalizationProvider>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  onClick={handleSearch}
                  fullWidth
                  disabled={loading}
                  startIcon={!loading && <SearchRounded />}
                  sx={{ height: 56 }}
                >
                  {loading ? <CircularProgress size={22} color="inherit" /> : 'Search'}
                </Button>
              </Grid>
            </Grid>
          </Box>
          </Box>
        </Paper>

        {/* Results + Map Split View */}
        <Grid container spacing={3} alignItems="flex-start">
          {/* Ride Results */}
          <Grid item xs={12} md={7}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Typography variant="h5" fontWeight={700}>
                Available Rides
              </Typography>
              {hasSearched && (
                <Chip
                  label={`${searchResults.length} ${searchResults.length === 1 ? 'ride' : 'rides'} found`}
                  size="small"
                  color={searchResults.length > 0 ? 'primary' : 'default'}
                  variant="outlined"
                />
              )}
            </Stack>

            {searchResults.length === 0 ? (
              <Paper
                elevation={1}
                sx={{
                  p: 5,
                  textAlign: 'center',
                  borderRadius: 4,
                  borderStyle: 'dashed',
                }}
              >
                <Box
                  sx={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
                    color: 'primary.main',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 2,
                  }}
                >
                  <DirectionsCarRounded fontSize="large" />
                </Box>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  {hasSearched ? 'No matching rides found' : 'Ready to find your commute'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 380, mx: 'auto', mb: 2.5 }}>
                  {hasSearched
                    ? 'Try clearing the date filter or choosing nearby pickup and drop-off landmarks.'
                    : 'Enter your pickup and drop-off locations above and hit Search to see matching campus rides.'}
                </Typography>
                {hasSearched && (
                  <Button variant="outlined" onClick={() => navigate('/offer-ride')}>
                    Offer a Ride Instead
                  </Button>
                )}
              </Paper>
            ) : (
              <Stack spacing={2.5}>
                {searchResults.map((ride) => (
                  <Card
                    key={ride.id}
                    sx={{
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 12px 28px -10px rgba(15, 23, 42, 0.12)',
                        borderColor: (theme) => alpha(theme.palette.primary.main, 0.4),
                      },
                    }}
                  >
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
                            icon={<EventRounded sx={{ fontSize: 16 }} />}
                            label={format(ride.dateTime.toDate(), 'EEE, MMM d • p')}
                            size="small"
                            sx={{
                              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
                              color: 'primary.dark',
                            }}
                          />
                          <Chip
                            icon={<AirlineSeatReclineNormalRounded sx={{ fontSize: 16 }} />}
                            label={`${ride.seats} ${ride.seats === 1 ? 'seat' : 'seats'} left`}
                            size="small"
                            color={ride.seats > 0 ? 'success' : 'default'}
                            variant="outlined"
                          />
                        </Stack>

                        <Box
                          sx={{
                            px: 1.5,
                            py: 0.5,
                            borderRadius: 2.5,
                            background: 'linear-gradient(135deg, rgba(13,148,136,0.12), rgba(2,132,199,0.12))',
                            textAlign: { xs: 'left', sm: 'right' },
                          }}
                        >
                          <Typography variant="h5" fontWeight={800} color="primary.dark" lineHeight={1}>
                            ₹{ride.price}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>
                            per seat
                          </Typography>
                        </Box>
                      </Stack>

                      {/* Route Timeline */}
                      <Box sx={{ display: 'flex', gap: 1.75, mb: 2.5 }}>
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
                              minHeight: 24,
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
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                            Pickup point
                          </Typography>
                          <Typography variant="subtitle2" fontWeight={700} noWrap title={ride.destination}>
                            {ride.destination}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Drop-off point
                          </Typography>
                        </Box>
                      </Box>

                      <Divider sx={{ mb: 2 }} />

                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        justifyContent="space-between"
                        alignItems={{ xs: 'stretch', sm: 'center' }}
                        spacing={2}
                      >
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar
                            sx={{
                              width: 34,
                              height: 34,
                              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.14),
                              color: 'primary.dark',
                              fontSize: '0.85rem',
                              fontWeight: 700,
                            }}
                          >
                            {(ride.driverEmail?.[0] || 'D').toUpperCase()}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {ride.driverEmail}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {ride.carModel} • {ride.carNumber}
                            </Typography>
                          </Box>
                        </Stack>

                        <Button
                          variant="contained"
                          color="primary"
                          disabled={!currentUser || ride.seats === 0 || currentUser.uid === ride.driverId}
                          onClick={() => {
                            setSelectedRide(ride);
                            setBookingSeats(1);
                            setShowBookingDialog(true);
                          }}
                        >
                          {!currentUser
                            ? 'Login to Book'
                            : currentUser.uid === ride.driverId
                              ? 'Your Ride'
                              : ride.seats === 0
                                ? 'Full'
                                : 'Book Ride'}
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            )}
          </Grid>

          {/* Interactive Map Panel */}
          <Grid item xs={12} md={5} sx={{ position: { md: 'sticky' }, top: { md: 92 } }}>
            <Paper elevation={1} sx={{ p: 2, borderRadius: 4 }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5, px: 0.5 }}>
                <MapRounded color="primary" fontSize="small" />
                <Typography variant="subtitle1" fontWeight={700}>
                  Route & Pickup Map
                </Typography>
              </Stack>
              <Box sx={{ height: { xs: 300, md: 430 }, width: '100%', overflow: 'hidden', borderRadius: 3 }}>
                <MapView
                  searchResults={searchResults}
                  routeGeometry={routeGeometry}
                  sourceLocation={searchData.sourceDetails?.location}
                  destinationLocation={searchData.destinationDetails?.location}
                />
              </Box>
            </Paper>
          </Grid>
        </Grid>

        {/* Booking Dialog */}
        <Dialog
          open={showBookingDialog}
          onClose={() => setShowBookingDialog(false)}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>Confirm Your Booking</DialogTitle>
          <DialogContent>
            {selectedRide && (
              <Box sx={{ pt: 1 }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    mb: 2.5,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 3,
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    {format(selectedRide.dateTime.toDate(), 'PPP p')}
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 0.5 }} noWrap>
                    {selectedRide.source}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    to {selectedRide.destination}
                  </Typography>
                </Paper>

                <FormControl fullWidth>
                  <InputLabel>Number of Seats</InputLabel>
                  <Select
                    value={bookingSeats}
                    onChange={(e) => setBookingSeats(e.target.value)}
                    label="Number of Seats"
                  >
                    {[...Array(selectedRide?.seats || 0)].map((_, index) => (
                      <MenuItem key={index + 1} value={index + 1}>
                        {index + 1} {index === 0 ? 'seat' : 'seats'}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Box
                  sx={{
                    mt: 2.5,
                    p: 2,
                    borderRadius: 2.5,
                    bgcolor: (theme) => alpha(theme.palette.primary.main, 0.06),
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="body2" fontWeight={600} color="text.secondary">
                    Total Fare ({bookingSeats} × ₹{selectedRide.price})
                  </Typography>
                  <Typography variant="h6" fontWeight={800} color="primary.main">
                    ₹{bookingSeats * selectedRide.price}
                  </Typography>
                </Box>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setShowBookingDialog(false)} color="inherit">
              Cancel
            </Button>
            <Button
              onClick={handleBookRide}
              variant="contained"
              color="primary"
              disabled={loading}
            >
              {loading ? 'Booking...' : 'Confirm Booking'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default FindRide;
