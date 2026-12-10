import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Checkbox,
  FormControlLabel,
  Divider,
  Autocomplete,
  Chip,
  Stack,
  InputAdornment,
  alpha,
} from '@mui/material';
import {
  TripOriginRounded,
  PlaceRounded,
  DirectionsCarRounded,
  MapRounded,
  RepeatRounded,
  LockOutlined,
  AddCircleOutlineRounded,
  InfoOutlined,
} from '@mui/icons-material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { getMapOptions, searchLocation, getRoute, isWithinDefaultLocation } from '../utils/maps';
import { handleNotification } from '../utils/notifications';
import { configureMapIcons } from '../utils/mapIcons';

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

const SafeMap = ({ sourceDetails, destinationDetails, routeGeometry }) => {
  const renderRoute = () => {
    if (!routeGeometry) return null;
    try {
      return (
        <GeoJSON
          key={getRouteKey(routeGeometry)}
          data={routeGeometry}
          className="route-line"
          style={{ color: '#0F766E', weight: 5, opacity: 0.85 }}
        />
      );
    } catch (error) {
      console.error('Error rendering route:', error);
      return null;
    }
  };

  return (
    <MapContainer {...getMapOptions()} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {sourceDetails?.location && (
        <Marker position={[sourceDetails.location.lat, sourceDetails.location.lng]}>
          <Popup>Pickup Location</Popup>
        </Marker>
      )}
      {destinationDetails?.location && (
        <Marker position={[destinationDetails.location.lat, destinationDetails.location.lng]}>
          <Popup>Drop-off Location</Popup>
        </Marker>
      )}
      {renderRoute()}
    </MapContainer>
  );
};

const OfferRide = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [routeGeometry, setRouteGeometry] = useState(null);
  const [isRecurring, setIsRecurring] = useState(false);
  const [sourceOptions, setSourceOptions] = useState([]);
  const [destinationOptions, setDestinationOptions] = useState([]);
  const [sourceSearchLoading, setSourceSearchLoading] = useState(false);
  const [destinationSearchLoading, setDestinationSearchLoading] = useState(false);
  const sourceSearchRequestId = useRef(0);
  const destinationSearchRequestId = useRef(0);

  const [formData, setFormData] = useState({
    source: '',
    sourceDetails: null,
    destination: '',
    destinationDetails: null,
    date: null,
    time: null,
    seats: '',
    price: '',
    carModel: '',
    carNumber: '',
    recurringDays: {
      monday: false,
      tuesday: false,
      wednesday: false,
      thursday: false,
      friday: false,
      saturday: false,
      sunday: false,
    },
  });

  const handleSourceSearch = async (event, value) => {
    const requestId = ++sourceSearchRequestId.current;
    if (!value || typeof value !== 'string' || value.length < 3) {
      setSourceOptions([]);
      setSourceSearchLoading(false);
      return;
    }
    setSourceSearchLoading(true);
    try {
      setError('');
      const results = await searchLocation(value);
      if (requestId === sourceSearchRequestId.current) {
        setSourceOptions(Array.isArray(results) ? results : []);
      }
    } catch (err) {
      console.error('Error searching source location:', err);
      if (requestId === sourceSearchRequestId.current) {
        setSourceOptions([]);
        setError(`Location suggestions could not be loaded: ${err.message || 'Please try again.'}`);
      }
    } finally {
      if (requestId === sourceSearchRequestId.current) {
        setSourceSearchLoading(false);
      }
    }
  };

  const handleDestinationSearch = async (event, value) => {
    const requestId = ++destinationSearchRequestId.current;
    if (!value || typeof value !== 'string' || value.length < 3) {
      setDestinationOptions([]);
      setDestinationSearchLoading(false);
      return;
    }
    setDestinationSearchLoading(true);
    try {
      setError('');
      const results = await searchLocation(value);
      if (requestId === destinationSearchRequestId.current) {
        setDestinationOptions(Array.isArray(results) ? results : []);
      }
    } catch (err) {
      console.error('Error searching destination location:', err);
      if (requestId === destinationSearchRequestId.current) {
        setDestinationOptions([]);
        setError(`Location suggestions could not be loaded: ${err.message || 'Please try again.'}`);
      }
    } finally {
      if (requestId === destinationSearchRequestId.current) {
        setDestinationSearchLoading(false);
      }
    }
  };

  const handleSourceSelect = async (event, place) => {
    if (!place || typeof place !== 'object') {
      setFormData((prev) => ({ ...prev, sourceDetails: null }));
      setRouteGeometry(null);
      return;
    }
    try {
      setError('');
      if (!place.lat || !place.lng) {
        setFormData((prev) => ({ ...prev, sourceDetails: null }));
        setError('Invalid location data. Please try again.');
        return;
      }
      if (!isWithinDefaultLocation(place.lat, place.lng)) {
        setFormData((prev) => ({ ...prev, sourceDetails: null }));
        setError('Source location must be within the SMVITM campus region');
        return;
      }

      const formattedPlace = {
        ...place,
        location: { lat: place.lat, lng: place.lng },
      };

      setFormData((prev) => ({
        ...prev,
        source: place.display_name,
        sourceDetails: formattedPlace,
      }));

      if (formData.destinationDetails?.location) {
        setLoading(true);
        try {
          const routeResult = await getRoute(
            { lat: place.lat, lng: place.lng },
            formData.destinationDetails.location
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
      setFormData((prev) => ({ ...prev, destinationDetails: null }));
      setRouteGeometry(null);
      return;
    }
    try {
      setError('');
      if (!place.lat || !place.lng) {
        setFormData((prev) => ({ ...prev, destinationDetails: null }));
        setError('Invalid location data. Please try again.');
        return;
      }
      if (!isWithinDefaultLocation(place.lat, place.lng)) {
        setFormData((prev) => ({ ...prev, destinationDetails: null }));
        setError('Destination location must be within the SMVITM campus region');
        return;
      }

      const formattedPlace = {
        ...place,
        location: { lat: place.lat, lng: place.lng },
      };

      setFormData((prev) => ({
        ...prev,
        destination: place.display_name,
        destinationDetails: formattedPlace,
      }));

      if (formData.sourceDetails?.location) {
        setLoading(true);
        try {
          const routeResult = await getRoute(
            formData.sourceDetails.location,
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRecurringDayChange = (day) => {
    setFormData((prev) => ({
      ...prev,
      recurringDays: {
        ...prev.recurringDays,
        [day]: !prev.recurringDays[day],
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);

      if (!formData.sourceDetails || !formData.destinationDetails) {
        setError('Please select valid source and destination locations');
        setLoading(false);
        return;
      }

      if (!formData.sourceDetails.location || !formData.destinationDetails.location) {
        setError('Location data is invalid. Please reselect your locations.');
        setLoading(false);
        return;
      }

      if (!formData.date || !formData.time) {
        setError('Please select valid date and time');
        setLoading(false);
        return;
      }

      const rideDateTime = new Date(formData.date);
      const timeDate = new Date(formData.time);
      rideDateTime.setHours(timeDate.getHours());
      rideDateTime.setMinutes(timeDate.getMinutes());

      if (!formData.seats || !formData.price || !formData.carModel || !formData.carNumber) {
        setError('Please fill in all required fields');
        setLoading(false);
        return;
      }

      const rideData = {
        source: formData.source,
        sourceLocation: formData.sourceDetails.location,
        destination: formData.destination,
        destinationLocation: formData.destinationDetails.location,
        dateTime: rideDateTime,
        seats: parseInt(formData.seats),
        price: parseFloat(formData.price),
        carModel: formData.carModel,
        carNumber: formData.carNumber,
        driverId: currentUser.uid,
        driverEmail: currentUser.email,
        createdAt: new Date(),
        status: 'active',
        isRecurring,
        recurringDays: isRecurring ? formData.recurringDays : null,
      };

      await addDoc(collection(db, 'rides'), rideData);

      try {
        navigate('/my-rides');
      } catch (navError) {
        console.error('Navigation error:', navError);
        alert('Ride offer created successfully!');
      }
    } catch (err) {
      console.error('Error details:', err);
      setError('Failed to create ride offer: ' + (err.message || 'Unknown error'));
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
            Sign in to offer a ride
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            You need an account so fellow SMVITM riders can book seats with you.
          </Typography>
          <Button variant="contained" size="large" onClick={() => navigate('/login')}>
            Login to Continue
          </Button>
        </Paper>
      </Container>
    );
  }

  return (
    <Box sx={{ py: { xs: 3, md: 5 } }}>
      <Container maxWidth="lg">
        {/* Header */}
        <Box sx={{ mb: 3.5 }}>
          <Chip
            icon={<AddCircleOutlineRounded sx={{ fontSize: 16, color: '#FFFFFF !important' }} />}
            label="Share Empty Seats"
            size="small"
            sx={{
              mb: 1,
              background: 'linear-gradient(135deg, #F97316 0%, #F59E0B 100%)',
              color: '#FFFFFF',
            }}
          />
          <Typography variant="h3" fontWeight={800} gutterBottom>
            Offer a Ride
          </Typography>
          <Typography color="text.secondary">
            Publish your route and schedule to split fuel costs with students heading your way.
          </Typography>
        </Box>

        <Grid container spacing={3} alignItems="flex-start">
          {/* Left Form */}
          <Grid item xs={12} md={7}>
            <Paper elevation={3} sx={{ overflow: 'hidden', borderRadius: 4 }}>
              <Box
                sx={{
                  height: 5,
                  background: 'linear-gradient(90deg, #F97316 0%, #0EA5E9 50%, #0D9488 100%)',
                }}
              />
              <Box sx={{ p: { xs: 2.5, md: 4 } }}>
              {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {error}
                </Alert>
              )}

              <form onSubmit={handleSubmit}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  1. Route & Schedule
                </Typography>

                <Grid container spacing={2.5}>
                  <Grid item xs={12}>
                    <Autocomplete
                      options={sourceOptions}
                      filterOptions={(options) => options}
                      loading={sourceSearchLoading}
                      loadingText="Searching locations..."
                      getOptionLabel={(option) =>
                        typeof option === 'string' ? option : option.display_name || ''
                      }
                      inputValue={formData.source}
                      onInputChange={(event, newInputValue, reason) => {
                        setFormData((prev) => ({
                          ...prev,
                          source: newInputValue,
                          ...(reason === 'input' || reason === 'clear' ? { sourceDetails: null } : {}),
                        }));
                        if (reason === 'input') {
                          handleSourceSearch(event, newInputValue);
                        } else if (reason === 'clear') {
                          handleSourceSearch(event, newInputValue);
                        } else {
                          sourceSearchRequestId.current += 1;
                          setSourceSearchLoading(false);
                        }
                      }}
                      onChange={handleSourceSelect}
                      value={formData.sourceDetails || null}
                      isOptionEqualToValue={(option, value) =>
                        option && value ? option.place_id === value.place_id : false
                      }
                      noOptionsText={
                        formData.source.trim().length < 3
                          ? 'Type at least 3 characters to search'
                          : 'No matching locations found. Try Udupi, Manipal, Bantakal, or SMVITM.'
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Pickup Location"
                          fullWidth
                          required
                          placeholder="Enter pickup location"
                          error={!!error && error.toLowerCase().includes('source')}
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

                  <Grid item xs={12}>
                    <Autocomplete
                      options={destinationOptions}
                      filterOptions={(options) => options}
                      loading={destinationSearchLoading}
                      loadingText="Searching locations..."
                      getOptionLabel={(option) =>
                        typeof option === 'string' ? option : option.display_name || ''
                      }
                      inputValue={formData.destination}
                      onInputChange={(event, newInputValue, reason) => {
                        setFormData((prev) => ({
                          ...prev,
                          destination: newInputValue,
                          ...(reason === 'input' || reason === 'clear' ? { destinationDetails: null } : {}),
                        }));
                        if (reason === 'input') {
                          handleDestinationSearch(event, newInputValue);
                        } else if (reason === 'clear') {
                          handleDestinationSearch(event, newInputValue);
                        } else {
                          destinationSearchRequestId.current += 1;
                          setDestinationSearchLoading(false);
                        }
                      }}
                      onChange={handleDestinationSelect}
                      value={formData.destinationDetails || null}
                      isOptionEqualToValue={(option, value) =>
                        option && value ? option.place_id === value.place_id : false
                      }
                      noOptionsText={
                        formData.destination.trim().length < 3
                          ? 'Type at least 3 characters to search'
                          : 'No matching locations found. Try Udupi, Manipal, Bantakal, or SMVITM.'
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Drop-off Location"
                          fullWidth
                          required
                          placeholder="Enter drop-off location"
                          error={!!error && error.toLowerCase().includes('destination')}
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

                  <Grid item xs={12} sm={6}>
                    <LocalizationProvider dateAdapter={AdapterDateFns}>
                      <DatePicker
                        label="Departure Date"
                        value={formData.date}
                        onChange={(newDate) => setFormData((prev) => ({ ...prev, date: newDate }))}
                        slotProps={{ textField: { fullWidth: true, required: true } }}
                        minDate={new Date()}
                      />
                    </LocalizationProvider>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <LocalizationProvider dateAdapter={AdapterDateFns}>
                      <TimePicker
                        label="Departure Time"
                        value={formData.time}
                        onChange={(newTime) => setFormData((prev) => ({ ...prev, time: newTime }))}
                        slotProps={{ textField: { fullWidth: true, required: true } }}
                      />
                    </LocalizationProvider>
                  </Grid>

                  <Grid item xs={12}>
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 3,
                        bgcolor: 'action.hover',
                        border: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={isRecurring}
                            onChange={(e) => setIsRecurring(e.target.checked)}
                            color="primary"
                          />
                        }
                        label={
                          <Stack direction="row" spacing={1} alignItems="center">
                            <RepeatRounded fontSize="small" color="primary" />
                            <Typography variant="body2" fontWeight={600}>
                              This is a recurring commute
                            </Typography>
                          </Stack>
                        }
                      />

                      {isRecurring && (
                        <Box sx={{ mt: 1.5 }}>
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                            Select the days you travel:
                          </Typography>
                          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            {Object.keys(formData.recurringDays).map((day) => {
                              const active = formData.recurringDays[day];
                              return (
                                <Chip
                                  key={day}
                                  label={day.slice(0, 3).toUpperCase()}
                                  clickable
                                  onClick={() => handleRecurringDayChange(day)}
                                  color={active ? 'primary' : 'default'}
                                  variant={active ? 'filled' : 'outlined'}
                                  sx={{ fontWeight: 700 }}
                                />
                              );
                            })}
                          </Stack>
                        </Box>
                      )}
                    </Box>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3.5 }} />

                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
                  2. Seats, Fare & Vehicle
                </Typography>

                <Grid container spacing={2.5}>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth required>
                      <InputLabel>Available Seats</InputLabel>
                      <Select
                        name="seats"
                        value={formData.seats}
                        onChange={handleChange}
                        label="Available Seats"
                      >
                        {[1, 2, 3, 4, 5, 6].map((num) => (
                          <MenuItem key={num} value={num}>
                            {num} {num === 1 ? 'seat' : 'seats'}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      name="price"
                      label="Price per Seat"
                      type="number"
                      fullWidth
                      value={formData.price}
                      onChange={handleChange}
                      required
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Typography fontWeight={700} color="text.primary">
                              ₹
                            </Typography>
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      name="carModel"
                      label="Vehicle Model"
                      fullWidth
                      value={formData.carModel}
                      onChange={handleChange}
                      required
                      placeholder="e.g., Honda City"
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <DirectionsCarRounded fontSize="small" color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      name="carNumber"
                      label="License Plate"
                      fullWidth
                      value={formData.carNumber}
                      onChange={handleChange}
                      required
                      placeholder="e.g., KA-20-AB-1234"
                    />
                  </Grid>

                  <Grid item xs={12} sx={{ mt: 1 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      size="large"
                      fullWidth
                      disabled={loading}
                    >
                      {loading ? 'Publishing Ride...' : 'Publish Ride Offer'}
                    </Button>
                  </Grid>
                </Grid>
              </form>
              </Box>
            </Paper>
          </Grid>

          {/* Right Sticky Map Preview */}
          <Grid item xs={12} md={5} sx={{ position: { md: 'sticky' }, top: { md: 92 } }}>
            <Stack spacing={2.5}>
              <Paper elevation={1} sx={{ p: 2, borderRadius: 4 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5, px: 0.5 }}>
                  <MapRounded color="primary" fontSize="small" />
                  <Typography variant="subtitle1" fontWeight={700}>
                    Live Route Preview
                  </Typography>
                </Stack>
                <Box sx={{ height: 340, width: '100%', overflow: 'hidden', borderRadius: 3 }}>
                  <SafeMap
                    sourceDetails={formData.sourceDetails}
                    destinationDetails={formData.destinationDetails}
                    routeGeometry={routeGeometry}
                  />
                </Box>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 4,
                  background: 'linear-gradient(135deg, rgba(249,115,22,0.1) 0%, rgba(245,158,11,0.12) 100%)',
                  border: '1px solid',
                  borderColor: alpha('#F97316', 0.28),
                }}
              >
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <InfoOutlined sx={{ color: 'secondary.main', mt: 0.25 }} fontSize="small" />
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} color="secondary.dark" gutterBottom>
                      Driver Tip
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6, display: 'block' }}>
                      Pick recognizable landmarks (like bus stands, junctions, or SMVITM Main Gate) so nearby riders can match within the 2 km search radius.
                    </Typography>
                  </Box>
                </Stack>
              </Paper>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default OfferRide;
