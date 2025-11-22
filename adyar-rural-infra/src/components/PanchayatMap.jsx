import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet icons
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });

export default function PanchayatMap() {
  const center = [12.86862, 74.92929]; // Adyar center
  const [schools, setSchools] = useState([]);
  const [roads, setRoads] = useState([]);

  useEffect(() => {
    fetch("/data/adyar-infra.json")
      .then(res => res.json())
      .then(data => {
        const schoolMarkers = [];
        const roadLines = [];

        data.elements.forEach(el => {
          if ((el.type === "node" || el.type === "way") && el.tags?.amenity === "school") {
            let lat, lon;
            if (el.type === "node") {
              lat = el.lat; lon = el.lon;
            } else if (el.type === "way" && el.center) {
              lat = el.center.lat; lon = el.center.lon;
            }
            if (lat && lon) {
              schoolMarkers.push({ id: el.id, name: el.tags.name || "School", lat, lon });
            }
          }

          if (el.type === "way" && el.tags?.highway) {
            const coords = el.nodes.map(nodeID => {
              const node = data.elements.find(e => e.id === nodeID && e.type === "node");
              return node ? [node.lat, node.lon] : null;
            }).filter(Boolean);

            if (coords.length > 1) {
              roadLines.push({
                id: el.id,
                name: el.tags.name || "Road",
                type: el.tags.highway,
                surface: el.tags.surface || "unknown",
                coords
              });
            }
          }
        });

        setSchools(schoolMarkers);
        setRoads(roadLines);
      });
  }, []);

  return (
    <MapContainer center={center} zoom={15} style={{ height: "100vh", width: "100%" }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
      />

      {schools.map(s => (
        <Marker key={s.id} position={[s.lat, s.lon]}>
          <Popup><strong>{s.name}</strong></Popup>
        </Marker>
      ))}

      {roads.map(r => (
        <Polyline
          key={r.id}
          positions={r.coords}
          color={r.surface === "asphalt" ? "green" : "red"}
        >
          <Popup>
            <strong>{r.name}</strong><br/>
            Type: {r.type}<br/>
            Surface: {r.surface}
          </Popup>
        </Polyline>
      ))}

    </MapContainer>
  );
}
