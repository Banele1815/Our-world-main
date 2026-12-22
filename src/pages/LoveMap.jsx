import React, { useEffect, useState } from 'react';
import { ArrowRight, MapPin, Plus } from 'lucide-react';
import L from 'leaflet';
import { dateLabel } from '../lib/utils.js';
import { Header, SectionTitle, EmptyState } from '../components/ui.jsx';

export function LoveMap({ list, formRecord }) {
  const mapRef = React.useRef(null),
    mapInstance = React.useRef(null),
    [selected, setSelected] = useState(null);
  const withCoords = list.filter(
    (x) =>
      x.data?.lat !== '' &&
      x.data?.lat !== undefined &&
      x.data?.lng !== '' &&
      x.data?.lng !== undefined &&
      Number.isFinite(Number(x.data.lat)) &&
      Number.isFinite(Number(x.data.lng)),
  );
  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;
    const map = L.map(mapRef.current, { scrollWheelZoom: false }).setView([20, 0], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    mapInstance.current = map;
    const timer = setTimeout(() => map.invalidateSize(), 150);
    return () => {
      clearTimeout(timer);
      map.remove();
      mapInstance.current = null;
    };
  }, []);
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker) map.removeLayer(layer);
    });
    const pts = [];
    for (const r of withCoords) {
      const lat = Number(r.data.lat),
        lng = Number(r.data.lng);
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
      const marker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: 'love-pin',
          html: '♡',
          iconSize: [30, 36],
          iconAnchor: [15, 32],
        }),
      }).addTo(map);
      const content = document.createElement('div');
      const heading = document.createElement('b');
      heading.textContent = r.title;
      const note = document.createElement('div');
      note.textContent = (r.data.location || '') + (r.data.date ? ' · ' + r.data.date : '');
      content.append(heading, note);
      marker.bindPopup(content).on('click', () => setSelected(r));
      pts.push([lat, lng]);
    }
    if (pts.length === 1) map.setView(pts[0], 11);
    else if (pts.length > 1) map.fitBounds(pts, { padding: [30, 30] });
  }, [list]);
  const form = () =>
    formRecord('location', 'Add a place to your love map', [
      { name: 'title', label: 'What do you call this place?', required: true },
      { name: 'location', label: 'Place or address', required: true },
      { name: 'date', label: 'When were you there?', type: 'date' },
      { name: 'body', label: 'Why is it special?', type: 'textarea' },
      { name: 'lat', label: 'Latitude (optional)', type: 'number' },
      { name: 'lng', label: 'Longitude (optional)', type: 'number' },
    ]);
  return (
    <>
      <Header
        eyebrow="PLACES THAT FEEL LIKE US"
        title="Our love map."
        subtitle="A little atlas of places that hold a piece of your story."
        right={
          <button className="primary-btn" onClick={form}>
            <Plus size={15} /> Add a place
          </button>
        }
      />
      <div className="map-panel">
        <div className="map-real" ref={mapRef} />
      </div>
      {selected && (
        <div className="activity-row">
          <span className="activity-heart">
            <MapPin size={15} />
          </span>
          <span>
            <b>{selected.title}</b>
            <small>
              {selected.data?.location} · {selected.data?.date ? dateLabel(selected.data.date) : ''}
              <br />
              {selected.body}
            </small>
          </span>
          <button onClick={() => setSelected(null)}>Close</button>
        </div>
      )}
      <SectionTitle>Places you’ve kept</SectionTitle>
      {list.length ? (
        list.map((r) => (
          <button
            className="activity-row map-location"
            key={r.id}
            onClick={() => {
              setSelected(r);
              const lat = Number(r.data?.lat),
                lng = Number(r.data?.lng);
              if (Number.isFinite(lat) && Number.isFinite(lng))
                mapInstance.current?.setView([lat, lng], 13);
            }}
          >
            <span className="activity-heart">
              <MapPin size={15} />
            </span>
            <span>
              <b>{r.title}</b>
              <small>
                {r.data?.location} · {r.data?.date ? dateLabel(r.data.date) : ''}
                <br />
                {r.body}
              </small>
            </span>
            <ArrowRight size={15} />
          </button>
        ))
      ) : (
        <EmptyState
          icon={<MapPin />}
          text="Save your first favourite place to begin your map."
          action={form}
        />
      )}
      <p className="map-credit">
        Map tiles © OpenStreetMap contributors. Coordinates are optional; add latitude and longitude
        to place a pin.
      </p>
    </>
  );
}
