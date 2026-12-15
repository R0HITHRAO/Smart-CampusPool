import campusLocations from '../data/campusLocations.json';

export const DEFAULT_LOCATION = {
  name: 'Shri Madhwa Vadiraja Institute of Technology and Management',
  lat: 13.2545952,
  lng: 74.7850731,
};

export const DEFAULT_LOCATION_BOUNDS = {
  north: 13.454595,
  south: 13.054595,
  east: 74.985073,
  west: 74.585073,
};

// Create autocomplete options with the default location region as bounds
export const createAutocompleteOptions = () => ({
  bounds: [
    [DEFAULT_LOCATION_BOUNDS.south, DEFAULT_LOCATION_BOUNDS.west],
    [DEFAULT_LOCATION_BOUNDS.north, DEFAULT_LOCATION_BOUNDS.east]
  ],
  country: 'IN',
  strictBounds: true,
  types: ['geocode', 'establishment'],
});

// Default map options centered on the campus region
export const getMapOptions = () => ({
  center: [DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng],
  zoom: 12,
  minZoom: 11,
  maxZoom: 18,
  maxBounds: [
    [DEFAULT_LOCATION_BOUNDS.south, DEFAULT_LOCATION_BOUNDS.west],
    [DEFAULT_LOCATION_BOUNDS.north, DEFAULT_LOCATION_BOUNDS.east]
  ]
});

// Get route between two points using OSRM
export const getRoute = async (origin, destination) => {
  // Validate input parameters
  if (!origin || !destination || !origin.lat || !origin.lng || !destination.lat || !destination.lng) {
    console.error('Invalid parameters for getRoute:', { origin, destination });
    return { geometry: null, distance: 0, duration: 0 }; // Return empty data instead of throwing
  }

  try {
    console.log('Fetching route between', origin, 'and', destination);
    
    // Add timeout to fetch to prevent hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout
    
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`,
      { signal: controller.signal }
    );
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Route API error:', response.status, errorText);
      return { geometry: null, distance: 0, duration: 0 };
    }

    const data = await response.json();
    
    if (!data.routes || data.routes.length === 0) {
      console.error('No route found between points');
      return { geometry: null, distance: 0, duration: 0 };
    }

    // Validate geometry data before returning
    if (!data.routes[0].geometry || 
        !data.routes[0].geometry.coordinates || 
        !Array.isArray(data.routes[0].geometry.coordinates) ||
        data.routes[0].geometry.coordinates.length === 0) {
      console.error('Invalid geometry data received');
      return { geometry: null, distance: 0, duration: 0 };
    }

    return {
      geometry: {
        type: 'Feature',
        properties: {},
        geometry: data.routes[0].geometry
      },
      distance: data.routes[0].distance || 0,
      duration: data.routes[0].duration || 0
    };
  } catch (error) {
    console.error('Error getting route:', error);
    return { geometry: null, distance: 0, duration: 0 };
  }
};

const GEOCODE_TIMEOUT_MS = 3500;
const MAX_SEARCH_RESULTS = 40;

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizePhonetic = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word
        .replace(/oo/g, 'u')
        .replace(/ee/g, 'i')
        .replace(/aa/g, 'a')
        .replace(/cch|chh/g, 'ch')
        .replace(/([tdb])h/g, '$1')
        .replace(/([a-z])\1+/g, '$1')
        .replace(/y$/, 'i')
    );

const indexedCampusLocations = campusLocations.map((place) => {
  const nameLower = place.display_name.toLowerCase();
  const haystack = `${nameLower} ${(place.keywords || '').toLowerCase()}`;
  const normNameWords = normalizePhonetic(nameLower);
  const normHaystackWords = normalizePhonetic(haystack);
  return {
    place,
    nameLower,
    haystack,
    normName: normNameWords.join(' '),
    normHaystack: normHaystackWords.join(' '),
    normHaystackWords,
  };
});

const isWithinEditDistanceOne = (a, b) => {
  if (a === b) return true;
  const lenDiff = Math.abs(a.length - b.length);
  if (lenDiff > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (a.length > b.length) i += 1;
      else if (b.length > a.length) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  if (i < a.length || j < b.length) edits += 1;
  return edits <= 1;
};

const formatLocalPlace = (place) => ({
  display_name: place.display_name,
  place_id: place.place_id,
  lat: place.lat,
  lng: place.lng,
  location: { lat: place.lat, lng: place.lng },
  address: {},
  type: 'local',
});

const searchLocalDataset = (rawQuery) => {
  const normalized = rawQuery.trim().toLowerCase();
  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const normTokens = normalizePhonetic(rawQuery);
  const normQuery = normTokens.join(' ');
  const wordBoundaryRe = new RegExp(`\\b${escapeRegExp(normalized)}`, 'i');
  const normBoundaryRe = normQuery ? new RegExp(`\\b${escapeRegExp(normQuery)}`, 'i') : null;
  const scored = [];

  for (const entry of indexedCampusLocations) {
    const { place, nameLower, haystack, normName, normHaystack } = entry;
    const exactMatch = tokens.every((token) => haystack.includes(token));
    const phoneticMatch =
      !exactMatch &&
      normTokens.length > 0 &&
      normTokens.every((token) => normHaystack.includes(token));

    if (!exactMatch && !phoneticMatch) continue;

    let score = exactMatch ? 200 : 100;
    if (nameLower.startsWith(normalized)) score += 100;
    else if (normQuery && normName.startsWith(normQuery)) score += 90;
    else if (wordBoundaryRe.test(nameLower)) score += 60;
    else if (normBoundaryRe && normBoundaryRe.test(normName)) score += 50;
    else if (nameLower.includes(normalized) || (normQuery && normName.includes(normQuery))) score += 30;
    else if (tokens.every((token) => nameLower.includes(token)) || normTokens.every((token) => normName.includes(token))) {
      score += 15;
    }

    if (place.place_id?.startsWith('local-')) score += 25;

    scored.push({ score, place: formatLocalPlace(place) });
  }

  if (scored.length < 5 && normTokens.length > 0) {
    const matchedIds = new Set(scored.map((entry) => entry.place.place_id));
    for (const entry of indexedCampusLocations) {
      const { place, normName, normHaystackWords } = entry;
      if (matchedIds.has(place.place_id)) continue;
      const fuzzyMatch = normTokens.every((token) =>
        normHaystackWords.some((word) =>
          word.startsWith(token) || (token.length >= 4 && isWithinEditDistanceOne(token, word))
        )
      );
      if (!fuzzyMatch) continue;

      let score = normName.startsWith(normTokens[0]) ? 40 : 10;
      if (place.place_id?.startsWith('local-')) score += 25;
      scored.push({ score, place: formatLocalPlace(place) });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.place.display_name.localeCompare(b.place.display_name));
  return scored.slice(0, MAX_SEARCH_RESULTS).map((entry) => entry.place);
};

const deduplicatePlaces = (places) => {
  const seenNames = new Set();
  const seenIds = new Set();
  const unique = [];

  for (const place of places) {
    if (!place?.display_name) continue;
    const normalizedName = place.display_name.trim().toLowerCase();
    if (seenNames.has(normalizedName) || (place.place_id && seenIds.has(place.place_id))) {
      continue;
    }
    seenNames.add(normalizedName);
    if (place.place_id) seenIds.add(place.place_id);
    unique.push(place);
    if (unique.length >= MAX_SEARCH_RESULTS) break;
  }

  return unique;
};

const fetchWithTimeout = async (url, timeoutMs = GEOCODE_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
};

const searchPhoton = async (query) => {
  const searchUrl = new URL('https://photon.komoot.io/api/');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('limit', '15');
  searchUrl.searchParams.set('lang', 'en');
  searchUrl.searchParams.set(
    'bbox',
    [
      DEFAULT_LOCATION_BOUNDS.west,
      DEFAULT_LOCATION_BOUNDS.south,
      DEFAULT_LOCATION_BOUNDS.east,
      DEFAULT_LOCATION_BOUNDS.north,
    ].join(',')
  );

  const response = await fetchWithTimeout(searchUrl);
  if (!response.ok) {
    throw new Error(`Location search failed (${response.status}).`);
  }

  const data = await response.json();
  if (!Array.isArray(data.features)) {
    throw new Error('Location search returned an invalid response.');
  }

  return data.features.flatMap((feature) => {
    const properties = feature?.properties;
    const coordinates = feature?.geometry?.coordinates;
    if (
      !properties ||
      (properties.countrycode && properties.countrycode.toUpperCase() !== 'IN') ||
      !Array.isArray(coordinates) ||
      coordinates.length < 2
    ) {
      return [];
    }

    const lng = Number(coordinates[0]);
    const lat = Number(coordinates[1]);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      !isWithinDefaultLocation(lat, lng)
    ) {
      return [];
    }

    const displayName = [...new Set([
      properties.name,
      properties.street,
      properties.district,
      properties.city,
      properties.county,
      properties.state,
      properties.country,
    ].filter(Boolean))].join(', ');
    if (!displayName) return [];

    return [{
      display_name: displayName,
      place_id: `${properties.osm_type || 'place'}_${properties.osm_id || `${lat}_${lng}`}`,
      lat,
      lng,
      location: { lat, lng },
      address: properties,
      type: properties.type || properties.osm_value || 'unknown',
    }];
  });
};

const searchNominatim = async (query) => {
  const searchUrl = new URL('https://nominatim.openstreetmap.org/search');
  searchUrl.searchParams.set('format', 'jsonv2');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('countrycodes', 'in');
  searchUrl.searchParams.set('addressdetails', '1');
  searchUrl.searchParams.set('limit', '15');
  searchUrl.searchParams.set(
    'viewbox',
    [
      DEFAULT_LOCATION_BOUNDS.west,
      DEFAULT_LOCATION_BOUNDS.north,
      DEFAULT_LOCATION_BOUNDS.east,
      DEFAULT_LOCATION_BOUNDS.south,
    ].join(',')
  );
  searchUrl.searchParams.set('bounded', '1');

  const response = await fetchWithTimeout(searchUrl);
  if (!response.ok) {
    throw new Error(`Location search failed (${response.status}).`);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('Location search returned an invalid response.');
  }

  return data.flatMap((item) => {
    const lat = Number(item?.lat);
    const lng = Number(item?.lon);
    if (
      !item?.display_name ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      !isWithinDefaultLocation(lat, lng)
    ) {
      return [];
    }
    return [{
      display_name: item.display_name,
      place_id: `nominatim_${item.place_id || `${lat}_${lng}`}`,
      lat,
      lng,
      location: { lat, lng },
      address: item.address || {},
      type: item.type || 'unknown',
    }];
  });
};

// Search all matching locations within the campus region using the full local OSM index + live Nominatim fallback
export const searchLocation = async (query) => {
  if (!query || typeof query !== 'string' || query.trim().length < 3) {
    return [];
  }

  const trimmedQuery = query.trim();
  const localMatches = searchLocalDataset(trimmedQuery);

  // Return instant matches from the 1,354-place in-region OSM index without hitting external geocoders
  if (localMatches.length > 0) {
    return deduplicatePlaces(localMatches);
  }

  try {
    const nominatimResults = await searchNominatim(trimmedQuery);
    if (nominatimResults.length > 0) {
      return deduplicatePlaces(nominatimResults);
    }
  } catch (error) {
    console.warn('Nominatim location search unavailable:', error?.message || error);
  }

  try {
    const photonResults = await searchPhoton(trimmedQuery);
    if (photonResults.length > 0) {
      return deduplicatePlaces(photonResults);
    }
  } catch (error) {
    console.warn('Photon location search unavailable:', error?.message || error);
  }

  return [];
};

// Format address from OpenStreetMap Nominatim response
export const formatAddress = (place) => {
  if (!place) {
    console.error('Invalid place object provided to formatAddress');
    return null;
  }
  
  // Make sure we have the required properties
  const lat = parseFloat(place.lat);
  const lng = parseFloat(place.lon || place.lng);
  
  if (isNaN(lat) || isNaN(lng)) {
    console.error('Invalid coordinates in place object', place);
    return null;
  }
  
  try {
    return {
      location: {
        lat: lat,
        lng: lng
      },
      formattedAddress: place.display_name || 'Unknown location',
      placeId: place.place_id || `place_${Math.random().toString(36).substring(2, 9)}`,
      mainText: place.display_name ? place.display_name.split(',')[0] : 'Unknown location',
      secondaryText: place.display_name ? place.display_name.split(',').slice(1).join(',').trim() : DEFAULT_LOCATION.name,
      // Include the original properties to ensure compatibility
      ...place
    };
  } catch (error) {
    console.error('Error formatting address:', error, place);
    return null;
  }
};

// Check if coordinates are within the default location bounds
export const isWithinDefaultLocation = (lat, lng) => {
  return (
    lat >= DEFAULT_LOCATION_BOUNDS.south &&
    lat <= DEFAULT_LOCATION_BOUNDS.north &&
    lng >= DEFAULT_LOCATION_BOUNDS.west &&
    lng <= DEFAULT_LOCATION_BOUNDS.east
  );
}; 