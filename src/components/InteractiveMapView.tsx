/**
 * ============================================================================
 * [INTERACTIVE MAP VIEW - WEB & TYPE BASE]
 * Menggunakan OpenStreetMap + Leaflet interaktif di browser dengan marker,
 * polyline rute GPS -> destinasi, zoom/pan, dan update postMessage tanpa reload.
 * ============================================================================
 */
import React, { useEffect, useMemo, useRef } from 'react';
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
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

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

  // Kirim pembaruan pilihan/fokus ke iframe Leaflet yang sudah termuat tanpa reload
  useEffect(() => {
    if (Platform.OS !== 'web' || !iframeRef.current?.contentWindow) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'TRAVERSE_UPDATE_STATE',
          user: {
            lat: userLocation.latitude,
            lng: userLocation.longitude,
            label: userLocation.addressLabel,
          },
          destinations: destinations.map((d) => ({
            id: d.id,
            name: d.name,
            category: d.category,
            lat: d.latitude,
            lng: d.longitude,
          })),
          selectedId: selectedDestination?.id || null,
          focusTrigger,
        },
        '*'
      );
    } catch {}
  }, [
    userLocation.latitude,
    userLocation.longitude,
    userLocation.addressLabel,
    destinations,
    selectedDestination?.id,
    focusTrigger,
  ]);

  const initialMapHtml = useMemo(() => {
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
      }))
    );

    const userJson = JSON.stringify({
      lat: userLocation.latitude,
      lng: userLocation.longitude,
      label: userLocation.addressLabel,
    });

    const initialSelectedId = JSON.stringify(selectedDestination?.id || null);

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #e8efe0; font-family: system-ui, -apple-system, sans-serif; }
    .pin { background: #586d42; color: #fff; padding: 4px 8px; border-radius: 12px; font-size: 11px; font-weight: 700; border: 2px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.3); white-space: nowrap; cursor: pointer; pointer-events: auto; }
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
      var map = L.map('map', { zoomControl: ${!compact}, dragging: ${!compact}, scrollWheelZoom: ${!compact} }).setView([${centerLat}, ${centerLng}], ${zoom});
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      var layerGroup = L.layerGroup().addTo(map);
      var currentUser = ${userJson};
      var currentDests = ${destPayload};
      var currentSelectedId = ${initialSelectedId};

      function renderLayers(panToSelected) {
        layerGroup.clearLayers();
        var userIcon = L.divIcon({ className: '', html: '<div class="user-dot"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });
        L.marker([currentUser.lat, currentUser.lng], { icon: userIcon }).addTo(layerGroup).bindPopup('<b>Lokasi Anda</b><br/>' + currentUser.label);

        var selectedDest = null;
        currentDests.forEach(function(d) {
          var isSel = d.id === currentSelectedId;
          if (isSel) selectedDest = d;
          var cls = 'pin ' + (isSel ? 'selected ' : '') + (d.category === 'Transportasi' ? 'transport' : d.category === 'Kuliner' ? 'kuliner' : '');
          var icon = L.divIcon({
            className: '',
            html: '<div class="' + cls + '">' + d.name + '</div>',
            iconAnchor: [40, 14]
          });
          var marker = L.marker([d.lat, d.lng], { icon: icon }).addTo(layerGroup);
          marker.on('click', function() {
            currentSelectedId = d.id;
            renderLayers(true);
            window.parent.postMessage({ type: 'TRAVERSE_SELECT_DEST', id: d.id }, '*');
          });
        });

        if (selectedDest) {
          L.polyline([[currentUser.lat, currentUser.lng], [selectedDest.lat, selectedDest.lng]], {
            color: '#3b5228',
            weight: 4,
            dashArray: '8, 6'
          }).addTo(layerGroup);
          if (panToSelected && !${compact}) {
            map.panTo([selectedDest.lat, selectedDest.lng], { animate: true });
          }
        } else if (panToSelected && !${compact}) {
          map.panTo([currentUser.lat, currentUser.lng], { animate: true });
        }
      }

      renderLayers(false);

      window.addEventListener('message', function(ev) {
        if (ev && ev.data && ev.data.type === 'TRAVERSE_UPDATE_STATE') {
          currentUser = ev.data.user || currentUser;
          currentDests = ev.data.destinations || currentDests;
          currentSelectedId = ev.data.selectedId;
          renderLayers(true);
        }
      });
    })();
  </script>
</body>
</html>`;
  }, [compact]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <iframe
          ref={iframeRef}
          title="Traverse Interactive Map"
          srcDoc={initialMapHtml}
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
