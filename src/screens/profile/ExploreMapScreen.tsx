import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { InteractiveMapView } from '../../components/InteractiveMapView';
import {
  DEFAULT_USER_LOCATION,
  locationService,
  TRAVERSE_MAP_DESTINATIONS,
} from '../../services/locationService';
import { MapCategory, MapDestination, UserLocationCoords } from '../../types/apiTypes';
import { colors } from '../../theme/colors';

const CATEGORIES: MapCategory[] = ['Semua', 'Wisata', 'Transportasi', 'Kuliner'];

export const ExploreMapScreen: React.FC = () => {
  const {
    goBack,
    navigate,
    setSelectedPlaceId,
    selectedMapDestinationId,
    setSelectedMapDestinationId,
    sendTestPushNotification,
  } = useApp();

  const [userLocation, setUserLocation] = useState<UserLocationCoords>(
    locationService.getCachedLocation() || DEFAULT_USER_LOCATION
  );
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<MapCategory>('Semua');
  const [focusTrigger, setFocusTrigger] = useState<number>(0);

  const initialDest =
    TRAVERSE_MAP_DESTINATIONS.find((d) => d.id === selectedMapDestinationId) ||
    TRAVERSE_MAP_DESTINATIONS[0];

  const [selectedDest, setSelectedDest] = useState<MapDestination | null>(initialDest);

  const refreshGpsLocation = async (centerMap = false) => {
    setIsLocating(true);
    try {
      const loc = await locationService.getCurrentUserLocation();
      setUserLocation(loc);
      if (centerMap) {
        setSelectedDest(null);
        setFocusTrigger((n) => n + 1);
      }
    } finally {
      setIsLocating(false);
    }
  };

  useEffect(() => {
    refreshGpsLocation(false);
  }, []);

  useEffect(() => {
    if (selectedMapDestinationId) {
      const found = TRAVERSE_MAP_DESTINATIONS.find((d) => d.id === selectedMapDestinationId);
      if (found) {
        setSelectedDest(found);
        setFocusTrigger((n) => n + 1);
      }
    }
  }, [selectedMapDestinationId]);

  const filteredDestinations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TRAVERSE_MAP_DESTINATIONS.filter((dest) => {
      const matchCat = activeCategory === 'Semua' || dest.category === activeCategory;
      const matchQuery =
        !q ||
        dest.name.toLowerCase().includes(q) ||
        dest.subtitle.toLowerCase().includes(q) ||
        dest.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [activeCategory, searchQuery]);

  const handleSelectDestination = (dest: MapDestination) => {
    setSelectedDest(dest);
    setSelectedMapDestinationId(dest.id);
    setFocusTrigger((n) => n + 1);
  };

  const handleBookFromMap = (dest: MapDestination) => {
    if (dest.placeId) {
      setSelectedPlaceId(dest.placeId);
      navigate('TicketPlaces');
      return;
    }
    navigate('TicketBookingList');
  };

  const handleSendLocationReminder = async (dest: MapDestination) => {
    const distance = locationService.calculateDistanceKm(
      userLocation.latitude,
      userLocation.longitude,
      dest.latitude,
      dest.longitude
    );
    const res = await sendTestPushNotification({
      title: `Pengingat Destinasi: ${dest.name}`,
      body: `${dest.name} berjarak ${distance} km (${locationService.estimateTravelTime(distance)}) dari lokasimu. Jam buka: ${dest.openHours}.`,
      data: {
        screen: 'ExploreMap',
        category: 'Info Perjalanan',
        placeId: dest.id,
        actionLabel: `Lihat ${dest.name} di Peta`,
      },
    });
    if (res.success) {
      Alert.alert(
        'Pengingat Terkirim',
        `Notifikasi lokasi untuk ${dest.name} telah dikirim ke perangkat.`
      );
    }
  };

  const selectedDistance = selectedDest
    ? locationService.calculateDistanceKm(
        userLocation.latitude,
        userLocation.longitude,
        selectedDest.latitude,
        selectedDest.longitude
      )
    : 0;

  return (
    <View style={styles.container}>
      {/* Interactive Cross-Platform Map */}
      <InteractiveMapView
        userLocation={userLocation}
        destinations={filteredDestinations}
        selectedDestination={selectedDest}
        onSelectDestination={handleSelectDestination}
        focusTrigger={focusTrigger}
      />

      {/* Top Overlay: Back + Search + Category Chips */}
      <View style={styles.topOverlay}>
        <View style={styles.searchRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={goBack}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={24} color={colors.primaryDark} />
          </TouchableOpacity>

          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color="#586d42" />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari destinasi, stasiun, kuliner..."
              placeholderTextColor="#7f8f6f"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#7f8f6f" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* GPS Location Status & Category Filter */}
        <View style={styles.gpsBar}>
          <View style={styles.gpsBadge}>
            <View
              style={[
                styles.gpsDot,
                { backgroundColor: userLocation.isRealGps ? '#16a34a' : '#d97706' },
              ]}
            />
            <Text style={styles.gpsText} numberOfLines={1}>
              {userLocation.isRealGps ? 'GPS Aktif: ' : 'Area: '}
              {userLocation.addressLabel}
            </Text>
          </View>
          <Text style={styles.resultCount}>
            {filteredDestinations.length} lokasi
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[styles.catChip, active && styles.catChipActive]}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Floating My-Location GPS FAB */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => refreshGpsLocation(true)}
        style={styles.gpsFab}
      >
        {isLocating ? (
          <ActivityIndicator size="small" color="#586d42" />
        ) : (
          <Ionicons name="locate" size={22} color="#586d42" />
        )}
      </TouchableOpacity>

      {/* Bottom Sheet: Destination Carousel & Selected Detail */}
      <View style={styles.bottomSheet}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickPillList}
        >
          {filteredDestinations.map((dest) => {
            const active = selectedDest?.id === dest.id;
            const dist = locationService.calculateDistanceKm(
              userLocation.latitude,
              userLocation.longitude,
              dest.latitude,
              dest.longitude
            );
            return (
              <TouchableOpacity
                key={dest.id}
                activeOpacity={0.85}
                onPress={() => handleSelectDestination(dest)}
                style={[styles.quickPill, active && styles.quickPillActive]}
              >
                <Text
                  style={[styles.quickPillText, active && styles.quickPillTextActive]}
                  numberOfLines={1}
                >
                  {dest.name} • {dist} km
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selectedDest ? (
          <View style={styles.detailCard}>
            <View style={styles.cardTopRow}>
              <Image
                source={selectedDest.image}
                style={styles.destThumb}
                resizeMode="cover"
              />
              <View style={styles.cardInfo}>
                <View style={styles.badgeRow}>
                  <View style={styles.catBadge}>
                    <Text style={styles.catBadgeText}>{selectedDest.category}</Text>
                  </View>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={13} color="#eab308" />
                    <Text style={styles.ratingText}>{selectedDest.rating}</Text>
                  </View>
                </View>

                <Text style={styles.destTitle} numberOfLines={1}>
                  {selectedDest.name}
                </Text>
                <Text style={styles.destSubtitle} numberOfLines={1}>
                  {selectedDest.subtitle}
                </Text>

                <View style={styles.metricsRow}>
                  <View style={styles.metricItem}>
                    <Ionicons name="navigate-outline" size={13} color="#4e603c" />
                    <Text style={styles.metricText}>{selectedDistance} km</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Ionicons name="time-outline" size={13} color="#4e603c" />
                    <Text style={styles.metricText}>
                      {locationService.estimateTravelTime(selectedDistance)}
                    </Text>
                  </View>
                  <Text style={styles.priceText}>{selectedDest.priceLabel}</Text>
                </View>
              </View>
            </View>

            <Text style={styles.destDesc} numberOfLines={2}>
              {selectedDest.description}
            </Text>

            <View style={styles.actionRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  locationService.openExternalMapsRoute(
                    selectedDest.latitude,
                    selectedDest.longitude,
                    selectedDest.name
                  )
                }
                style={styles.routeBtn}
              >
                <Ionicons name="navigate" size={16} color="#586d42" />
                <Text style={styles.routeBtnText}>Rute Maps</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleBookFromMap(selectedDest)}
                style={styles.bookBtn}
              >
                <Ionicons name="ticket-outline" size={16} color="#ffffff" />
                <Text style={styles.bookBtnText}>Pesan Tiket</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleSendLocationReminder(selectedDest)}
                style={styles.remindBtn}
              >
                <Ionicons name="notifications-outline" size={18} color="#586d42" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Ketuk salah satu pin di peta untuk melihat detail rute dan tiket.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e8efe0',
  },
  topOverlay: {
    position: 'absolute',
    top: 44,
    left: 14,
    right: 14,
    zIndex: 20,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 5,
  },
  searchBox: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 5,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: colors.primaryDark,
  },
  gpsBar: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  gpsBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginRight: 8,
  },
  gpsDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  gpsText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#2d3748',
  },
  resultCount: {
    fontSize: 11,
    fontWeight: '700',
    color: '#586d42',
  },
  categoryScroll: {
    paddingTop: 8,
    gap: 6,
  },
  catChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  catChipActive: {
    backgroundColor: '#586d42',
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4e603c',
  },
  catChipTextActive: {
    color: '#ffffff',
  },
  gpsFab: {
    position: 'absolute',
    right: 16,
    bottom: 248,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 6,
    zIndex: 20,
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingBottom: 22,
    zIndex: 20,
  },
  quickPillList: {
    paddingBottom: 8,
  },
  quickPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#d7e2c5',
  },
  quickPillActive: {
    backgroundColor: '#3b5228',
    borderColor: '#3b5228',
  },
  quickPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#3d4d29',
  },
  quickPillTextActive: {
    color: '#ffffff',
  },
  detailCard: {
    backgroundColor: '#fbfce8',
    borderRadius: 22,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#dce6ca',
  },
  cardTopRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  destThumb: {
    width: 78,
    height: 78,
    borderRadius: 16,
    backgroundColor: '#d7e2c5',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  catBadge: {
    backgroundColor: '#e6f3d8',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  catBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#3d4d29',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3d4d29',
  },
  destTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  destSubtitle: {
    fontSize: 12,
    color: '#5a6b48',
    marginBottom: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metricText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#3d4d29',
  },
  priceText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#586d42',
    marginLeft: 'auto',
  },
  destDesc: {
    fontSize: 12,
    color: '#4a5568',
    lineHeight: 17,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  routeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#586d42',
    borderRadius: 12,
    paddingVertical: 10,
  },
  routeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#586d42',
  },
  bookBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#586d42',
    borderRadius: 12,
    paddingVertical: 10,
  },
  bookBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  remindBtn: {
    width: 42,
    borderRadius: 12,
    backgroundColor: '#e6f3d8',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#c6e0aa',
  },
  emptyCard: {
    backgroundColor: '#fbfce8',
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: '#4e603c',
    fontWeight: '600',
  },
});
