import { useEffect, useState } from 'react';

// Watches the device position while `enabled`. Requires HTTPS (or localhost) and the user's permission.
export default function useGeolocation(enabled) {
  const [state, setState] = useState({ status: 'idle', position: null, error: null });

  useEffect(() => {
    if (!enabled) return undefined;
    if (!window.isSecureContext) {
      setState({ status: 'insecure', position: null, error: 'Location needs a secure (HTTPS) connection.' });
      return undefined;
    }
    if (!('geolocation' in navigator)) {
      setState({ status: 'unsupported', position: null, error: 'This browser has no location support.' });
      return undefined;
    }

    setState((s) => ({ ...s, status: 'searching', error: null }));
    const id = navigator.geolocation.watchPosition(
      (p) =>
        setState({
          status: 'active',
          position: { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, timestamp: p.timestamp },
          error: null,
        }),
      (err) =>
        setState((s) => ({
          ...s,
          status: err.code === 1 ? 'denied' : 'error',
          error: err.code === 1 ? 'Location permission was denied.' : err.message || 'Could not get your location.',
        })),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled]);

  return state;
}
