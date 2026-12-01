/**
 * ============================================================================
 * [INTERACTIVE MAP VIEW - WEB & TYPE BASE]
 * Menggunakan OpenStreetMap + Leaflet interaktif di browser dengan marker,
 * polyline rute GPS -> destinasi, zoom/pan, dan komunikasi klik dua arah.
 * ============================================================================
 */
import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MapDestination, UserLocationCoords } from '../types/apiTypes';

export interface InteractiveMapViewProps {
  userLocation: UserLocationCoords;
  destinations: MapDestination[];
  selectedDestination: MapDestination | null;
  onSelectDestination: (dest: MapDestination) => void;
  focusTrigger: number;
  compact?: boolean;
}

export const InteractiveMapView: React.FC<InteractiveMapViewProps> = ({
  userLocation,
  destinations,
  selectedDestination,
  onSelectDestination,
  focusTrigger,
  compact = false,
}) => {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handler = (event: MessageEvent) => {
      if (event?.data?.type === 'TRAVERSE_SELECT_DEST') {
        const found = destinations.find((d) => d.id === event.data.id);
        if (found) {
          onSelectDestination(found);
        }
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [destinations, onSelectDestination]);

  const mapHtml = useMemo(() => {
    const centerLat = selectedDestination?.latitude ?? userLocation.latitude;
    const centerLng = selectedDestination?.longitude ?? userLocation.longitude;
    const zoom = compact ? 12 : selectedDestination ? 13 : 12;

    const destPayload = JSON.stringify(
      destinations.map((d) => ({
        id: d.id,
        name: d.name,
        category: d.category,
        lat: d.latitude,
        lng: d.longitude,
        rating: d.rating,
        selected: selectedDestination?.id === d.id,
      }))
    );

    const userJson = JSON.stringify({
      lat: userLocation.latitude,
      lng: userLocation.longitude,
      label: userLocation.addressLabel,
    });

    const selectedJson = selectedDestination
      ? JSON.stringify({
          lat: selectedDestination.latitude,
          lng: selectedDestination.longitude,
        })
      : 'null';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #e8efe0; font-family: system-ui, -apple-system, sans-serif; }
    .pin { background: #586d42; color: #fff; padding: 4px 8px; border-radius: 12px; font-size: 11px; font-weight: 700; border: 2px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.3); white-space: nowrap; }
    .pin.selected { background: #2d4719; transform: scale(1.1); }
    .pin.transport { background: #1d4ed8; }
    .pin.kuliner { background: #d97706; }
    .user-dot { width: 14px; height: 14px; border-radius: 50%; background: #2563eb; border: 3px solid #fff; box-shadow: 0 0 0 6px rgba(37,99,235,0.25); }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function() {
      if (typeof L === 'undefined') {
        document.getElementById('map').innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#3d4d29;font-size:13px;padding:16px;text-align:center;">Peta OpenStreetMap membutuhkan koneksi internet.</div>';
        return;
      }
      var map = L.map('map', { zoomControl: ${!compact} }).setView([${centerLat}, ${centerLng}], ${zoom});
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      var user = ${userJson};
      var userIcon = L.divIcon({ className: '', html: '<div class="user-dot"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });
      L.marker([user.lat, user.lng], { icon: userIcon }).addTo(map).bindPopup('<b>Lokasi Anda</b><br/>' + user.label);

      var dests = ${destPayload};
      dests.forEach(function(d) {
        var cls = 'pin ' + (d.selected ? 'selected ' : '') + (d.category === 'Transportasi' ? 'transport' : d.category === 'Kuliner' ? 'kuliner' : '');
        var icon = L.divIcon({
          className: '',
          html: '<div class="' + cls + '">' + d.name + '</div>',
          iconAnchor: [40, 14]
        });
        var marker = L.marker([d.lat, d.lng], { icon: icon }).addTo(map);
        marker.on('click', function() {
          window.parent.postMessage({ type: 'TRAVERSE_SELECT_DEST', id: d.id }, '*');
        });
      });

      var sel = ${selectedJson};
      if (sel) {
        L.polyline([[user.lat, user.lng], [sel.lat, sel.lng]], {
          color: '#3b5228',
          weight: 4,
          dashArray: '8, 6'
        }).addTo(map);
      }
    })();
  </script>
</body>
</html>`;
  }, [
    userLocation.latitude,
    userLocation.longitude,
    userLocation.addressLabel,
    destinations,
    selectedDestination?.id,
    focusTrigger,
    compact,
  ]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <iframe
          title="Traverse Interactive Map"
          srcDoc={mapHtml}
          style={{ width: '100%', height: '100%', border: 'none' } as any}
        />
      </View>
    );
  }

  return (
    <View style={styles.fallbackBox}>
      <Ionicons name="map-outline" size={32} color="#586d42" />
      <Text style={styles.fallbackText}>Memuat peta interaktif...</Text>
      <View style={styles.fallbackChips}>
        {destinations.slice(0, 4).map((d) => (
          <TouchableOpacity
            key={d.id}
            onPress={() => onSelectDestination(d)}
            style={styles.fallbackChip}
          >
            <Text style={styles.fallbackChipText}>{d.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#e8efe0',
  },
  fallbackBox: {
    flex: 1,
    backgroundColor: '#e8efe0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  fallbackText: {
    marginTop: 8,
    fontSize: 13,
    color: '#4e603c',
    fontWeight: '600',
  },
  fallbackChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    justifyContent: 'center',
  },
  fallbackChip: {
    backgroundColor: '#586d42',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  fallbackChipText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
});
