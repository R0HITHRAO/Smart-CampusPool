import { useCallback, useEffect, useRef, useState } from 'react';
import { searchLocation } from '../utils/maps';

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Debounced location autocomplete hook backed by `searchLocation`.
 */
export const useLocationSearch = (onError) => {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const requestIdRef = useRef(0);
  const timerRef = useRef(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    requestIdRef.current += 1;
    setLoading(false);
  }, []);

  const search = useCallback((value) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const requestId = ++requestIdRef.current;

    if (!value || typeof value !== 'string' || value.trim().length < 3) {
      setOptions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    timerRef.current = setTimeout(async () => {
      timerRef.current = null;
      try {
        onErrorRef.current?.('');
        const results = await searchLocation(value);
        if (requestId === requestIdRef.current) {
          setOptions(Array.isArray(results) ? results : []);
        }
      } catch (err) {
        console.error('Error searching location:', err);
        if (requestId === requestIdRef.current) {
          setOptions([]);
          onErrorRef.current?.(
            `Location suggestions could not be loaded: ${err.message || 'Please try again.'}`
          );
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }, SEARCH_DEBOUNCE_MS);
  }, []);

  useEffect(() => cancel, [cancel]);

  return { options, loading, search, cancel };
};
