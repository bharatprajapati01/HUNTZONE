import { MapContainer, TileLayer } from 'react-leaflet';

// Dark basemap (CARTO dark matter, built on OpenStreetMap data). Attribution is required by both providers.
export default function MapBase({ className = '', children, ...props }) {
  return (
    <MapContainer className={`h-full w-full ${className}`} zoomControl={false} attributionControl preferCanvas {...props}>
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        subdomains="abcd"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        maxZoom={19}
      />
      {children}
    </MapContainer>
  );
}
