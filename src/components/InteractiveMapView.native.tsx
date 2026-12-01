/**
 * ============================================================================
 * [INTERACTIVE MAP VIEW - NATIVE (ANDROID / iOS)]
 * Menggunakan react-native-maps untuk peta interaktif asli dengan marker,
 * polyline rute dari GPS pengguna, dan animasi kamera.
 * ============================================================================
 */
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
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

const getPinColor = (category: MapDestination['category'], isSelected: boolean) => {
  if (isSelected) return '#2d4719';
  switch (category) {
    case 'Transportasi':
      return '#1d4ed8';
    case 'Kuliner':
      return '#d97706';
    case 'Wisata':
    default:
      return '#586d42';
  }
};

export const InteractiveMapView: React.FC<InteractiveMapViewProps> = ({
  userLocation,
  destinations,
  selectedDestination,
  onSelectDestination,
  focusTrigger,
  compact = false,
}) => {
  const mapRef = useRef<MapView | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;
    if (selectedDestination) {
      mapRef.current.animateToRegion(
        {
          latitude: selectedDestination.latitude,
          longitude: selectedDestination.longitude,
          latitudeDelta: compact ? 0.14 : 0.08,
          longitudeDelta: compact ? 0.14 : 0.08,
        },
        450
      );
    } else {
      mapRef.current.animateToRegion(
        {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.14,
          longitudeDelta: 0.14,
        },
        450
      );
    }
  }, [selectedDestination?.id, focusTrigger, compact]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: selectedDestination?.latitude ?? userLocation.latitude,
          longitude: selectedDestination?.longitude ?? userLocation.longitude,
          latitudeDelta: 0.12,
          longitudeDelta: 0.12,
        }}
        showsUserLocation={userLocation.isRealGps}
        showsMyLocationButton={false}
        showsCompass={!compact}
        scrollEnabled={!compact}
        zoomEnabled={!compact}
        pitchEnabled={!compact}
        rotateEnabled={!compact}
      >
        {/* Marker Lokasi Pengguna (jika fallback atau untuk visibilitas jelas) */}
        <Marker
          coordinate={{
            latitude: userLocation.latitude,
            longitude: userLocation.longitude,
          }}
          title="Lokasi Anda"
          description={userLocation.addressLabel}
        >
          <View style={styles.userDotOuter}>
            <View style={styles.userDotInner} />
          </View>
        </Marker>

        {/* Marker Destinasi */}
        {destinations.map((dest) => {
          const isSelected = selectedDestination?.id === dest.id;
          const bgColor = getPinColor(dest.category, isSelected);
          return (
            <Marker
              key={dest.id}
              coordinate={{
                latitude: dest.latitude,
                longitude: dest.longitude,
              }}
              title={dest.name}
              description={`${dest.category} • ★ ${dest.rating}`}
              onPress={() => onSelectDestination(dest)}
            >
              <View style={[styles.markerWrap, isSelected && styles.markerWrapSelected]}>
                <View style={[styles.markerBubble, { backgroundColor: bgColor }]}>
                  <Ionicons
                    name={
                      dest.category === 'Transportasi'
                        ? 'train'
                        : dest.category === 'Kuliner'
                        ? 'restaurant'
                        : 'location'
                    }
                    size={isSelected ? 16 : 13}
                    color="#ffffff"
                  />
                  {isSelected && (
                    <Text style={styles.markerLabel} numberOfLines={1}>
                      {dest.name}
                    </Text>
                  )}
                </View>
                <View style={[styles.markerPointer, { borderTopColor: bgColor }]} />
              </View>
            </Marker>
          );
        })}

        {/* Garis Rute dari Lokasi Pengguna ke Destinasi Terpilih */}
        {selectedDestination && (
          <Polyline
            coordinates={[
              { latitude: userLocation.latitude, longitude: userLocation.longitude },
              {
                latitude: selectedDestination.latitude,
                longitude: selectedDestination.longitude,
              },
            ]}
            strokeColor="#3b5228"
            strokeWidth={3.5}
            lineDashPattern={[8, 6]}
          />
        )}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  userDotOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2563eb',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  markerWrap: {
    alignItems: 'center',
  },
  markerWrapSelected: {
    transform: [{ scale: 1.08 }],
  },
  markerBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  markerLabel: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    maxWidth: 115,
  },
  markerPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
});
