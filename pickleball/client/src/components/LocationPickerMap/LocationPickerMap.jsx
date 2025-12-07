import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import "leaflet/dist/leaflet.css";

import "./LocationPickerMap.scss";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [10.762622, 106.660172]; // Ho Chi Minh City

const MapUpdater = ({ coordinates }) => {
  const map = useMap();

  useEffect(() => {
    if (
      coordinates &&
      Array.isArray(coordinates) &&
      coordinates.length === 2
    ) {
      map.flyTo(coordinates, 16, { duration: 0.35 });
    }
  }, [coordinates, map]);

  return null;
};

const ClickHandler = ({ onChange }) => {
  useMapEvents({
    click(e) {
      onChange([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
};

function LocationPickerMap({ coordinates, onChange }) {
  const hasCoordinates =
    Array.isArray(coordinates) &&
    coordinates.length === 2 &&
    typeof coordinates[0] === "number" &&
    typeof coordinates[1] === "number";

  return (
    <div className="location-picker-map">
      <MapContainer
        center={hasCoordinates ? coordinates : DEFAULT_CENTER}
        zoom={hasCoordinates ? 16 : 12}
        scrollWheelZoom={false}
        className="location-picker-map__canvas"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapUpdater coordinates={hasCoordinates ? coordinates : null} />
        <ClickHandler onChange={onChange} />
        {hasCoordinates && (
          <Marker
            position={coordinates}
            draggable
            eventHandlers={{
              dragend: (event) => {
                const { lat, lng } = event.target.getLatLng();
                onChange([lat, lng]);
              },
            }}
          />
        )}
      </MapContainer>
      <p className="location-picker-map__hint">
        Click on the map to drop a pin or drag the pin to fine-tune the location.
      </p>
    </div>
  );
}

export default LocationPickerMap;

