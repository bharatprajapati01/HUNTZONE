import { MapContainer, TileLayer } from 'react-leaflet';

// OpenStreetMap tiles. Attribution is required by the OSM tile policy.
export default function MapBase({ className = '', children, ...props }) {
  return (
    <MapContainer className={`h-full w-full ${className}`} zoomControl={false} attributionControl preferCanvas {...props}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      {children}
    </MapContainer>
  );
}
