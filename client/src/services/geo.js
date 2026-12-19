const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;

// Great-circle distance in metres. Display only: the server is authoritative for game rules.
export function distanceMeters(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const gpsQuality = (accuracy) => (accuracy == null ? 'none' : accuracy <= 30 ? 'good' : 'weak');
