/**
 * ============================================================================
 * [INTERACTIVE MAPS & REAL GPS LOCATION SERVICE]
 * Menggunakan expo-location untuk mengakses GPS perangkat, reverse geocoding,
 * perhitungan jarak Haversine, dan navigasi rute eksternal.
 * ============================================================================
 */
import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';
import { AppAssets } from '../assets';
import { MapDestination, UserLocationCoords } from '../types/apiTypes';

export const DEFAULT_USER_LOCATION: UserLocationCoords = {
  latitude: -7.9666,
  longitude: 112.6326,
  cityName: 'Kota Malang',
  addressLabel: 'Pusat Kota Malang, Jawa Timur',
  isRealGps: false,
};

export const TRAVERSE_MAP_DESTINATIONS: MapDestination[] = [
  {
    id: 'kayutangan',
    placeId: 'kayutangan',
    name: 'Kayutangan Heritage',
    subtitle: 'Klojen, Kota Malang',
    category: 'Wisata',
    latitude: -7.9826,
    longitude: 112.6308,
    rating: 4.8,
    priceLabel: 'Rp 250.000',
    openHours: '07.00 - 22.00 WIB',
    image: AppAssets.ticketPlaceKayutangan,
    description:
      'Kawasan wisata sejarah kolonial ikonik di pusat Kota Malang dengan kafe, galeri, dan spot foto malam.',
  },
  {
    id: 'stasiun-mlg',
    name: 'Stasiun Malang (MLG)',
    subtitle: 'Jl. Trunojoyo, Klojen',
    category: 'Transportasi',
    latitude: -7.9775,
    longitude: 112.637,
    rating: 4.9,
    priceLabel: 'Rp 150.000',
    openHours: '04.00 - 23.30 WIB',
    image: AppAssets.homeDestMalang,
    description:
      'Stasiun utama kereta lokal & jarak jauh KAI (Malang - Surabaya - Banyuwangi Panoramic Class).',
  },
  {
    id: 'umm',
    placeId: 'umm',
    name: 'Danau UMM',
    subtitle: 'Tlogomas, Lowokwaru, Malang',
    category: 'Wisata',
    latitude: -7.9212,
    longitude: 112.5969,
    rating: 4.7,
    priceLabel: 'Rp 5.800.000',
    openHours: '06.00 - 18.00 WIB',
    image: AppAssets.ticketPlaceUmm,
    description:
      'Kawasan danau asri di Kampus III Universitas Muhammadiyah Malang dengan pemandangan sejuk dan taman hijau.',
  },
  {
    id: 'ub',
    placeId: 'ub',
    name: 'Universitas Brawijaya',
    subtitle: 'Ketawanggede, Lowokwaru',
    category: 'Wisata',
    latitude: -7.9525,
    longitude: 112.6139,
    rating: 4.7,
    priceLabel: 'Rp 3.500.000',
    openHours: '06.00 - 21.00 WIB',
    image: AppAssets.ticketPlaceUb,
    description:
      'Area kampus hijau strategis dengan akses kuliner mahasiswa dan jalur transportasi kota Malang.',
  },
  {
    id: 'alun-batu',
    name: 'Alun-Alun Kota Batu',
    subtitle: 'Sisir, Kota Batu',
    category: 'Kuliner',
    latitude: -7.8712,
    longitude: 112.5269,
    rating: 4.8,
    priceLabel: 'Rp 25.000',
    openHours: '24 Jam',
    image: AppAssets.planDau,
    description:
      'Pusat kuliner malam (Pos Ketan Legenda, jajanan lokal) dan bianglala ikonik di dataran tinggi Batu.',
  },
  {
    id: 'bromo',
    placeId: 'bromo',
    name: 'Gunung Bromo',
    subtitle: 'Taman Nasional Bromo Tengger Semeru',
    category: 'Wisata',
    latitude: -7.9425,
    longitude: 112.953,
    rating: 4.9,
    priceLabel: 'Rp 450.000',
    openHours: '24 Jam (Sunrise 04.30)',
    image: AppAssets.ticketPlaceBromo,
    description:
      'Destinasi sunrise terbaik di Jawa Timur dengan lautan pasir, kawah Bromo, dan tur Jeep Penanjakan.',
  },
  {
    id: 'balekambang',
    name: 'Pantai Balekambang',
    subtitle: 'Bantur, Malang Selatan',
    category: 'Wisata',
    latitude: -8.4036,
    longitude: 112.5392,
    rating: 4.6,
    priceLabel: 'Rp 20.000',
    openHours: '06.00 - 19.00 WIB',
    image: AppAssets.planGondanglegi,
    description:
      'Pantai pasir putih dengan Pura Amerta Jati di atas pulau karang dan kuliner ikan bakar segar.',
  },
  {
    id: 'surabaya',
    name: 'Stasiun Surabaya Gubeng',
    subtitle: 'Gubeng, Kota Surabaya',
    category: 'Transportasi',
    latitude: -7.2654,
    longitude: 112.752,
    rating: 4.8,
    priceLabel: 'Rp 150.000',
    openHours: '24 Jam',
    image: AppAssets.homeDestSurabaya,
    description:
      'Hub kereta api utama Jawa Timur yang menghubungkan Malang, Yogyakarta, dan kota besar lainnya.',
  },
];

class LocationService {
  private cachedUserLocation: UserLocationCoords | null = null;

  public getCachedLocation(): UserLocationCoords {
    return this.cachedUserLocation || DEFAULT_USER_LOCATION;
  }

  /**
   * Meminta izin GPS dan mengambil koordinat pengguna secara real-time
   */
  public async getCurrentUserLocation(): Promise<UserLocationCoords> {
    try {
      if (Platform.OS === 'web') {
        if (typeof navigator !== 'undefined' && navigator.geolocation) {
          const coords = await new Promise<{ latitude: number; longitude: number } | null>(
            (resolve) => {
              navigator.geolocation.getCurrentPosition(
                (pos) =>
                  resolve({
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                  }),
                () => resolve(null),
                { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
              );
            }
          );

          if (coords) {
            const loc: UserLocationCoords = {
              latitude: coords.latitude,
              longitude: coords.longitude,
              cityName: 'Lokasi Terdeteksi',
              addressLabel: `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`,
              isRealGps: true,
            };
            this.cachedUserLocation = loc;
            return loc;
          }
        }
        this.cachedUserLocation = DEFAULT_USER_LOCATION;
        return DEFAULT_USER_LOCATION;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        this.cachedUserLocation = DEFAULT_USER_LOCATION;
        return DEFAULT_USER_LOCATION;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = position.coords;
      let cityName = 'Lokasi Anda';
      let addressLabel = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (places && places.length > 0) {
          const p = places[0];
          const district = p.district || p.subregion || p.street || '';
          const city = p.city || p.region || 'Indonesia';
          cityName = city;
          addressLabel = district ? `${district}, ${city}` : city;
        }
      } catch {}

      const result: UserLocationCoords = {
        latitude,
        longitude,
        cityName,
        addressLabel,
        isRealGps: true,
      };
      this.cachedUserLocation = result;
      return result;
    } catch {
      this.cachedUserLocation = DEFAULT_USER_LOCATION;
      return DEFAULT_USER_LOCATION;
    }
  }

  /**
   * Menghitung jarak garis lurus (Haversine) dalam km
   */
  public calculateDistanceKm(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  /**
   * Estimasi waktu tempuh realistis berdasarkan jarak
   */
  public estimateTravelTime(distanceKm: number): string {
    const avgSpeedKmh = distanceKm > 35 ? 55 : 32;
    const totalMinutes = Math.max(4, Math.round((distanceKm / avgSpeedKmh) * 60));
    if (totalMinutes < 60) {
      return `${totalMinutes} mnt`;
    }
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return mins > 0 ? `${hours} jam ${mins} mnt` : `${hours} jam`;
  }

  /**
   * Membuka navigasi rute langsung di Google Maps / Apple Maps
   */
  public async openExternalMapsRoute(
    latitude: number,
    longitude: number,
    label: string
  ): Promise<void> {
    const encodedLabel = encodeURIComponent(label);
    const url =
      Platform.OS === 'ios'
        ? `http://maps.apple.com/?daddr=${latitude},${longitude}&q=${encodedLabel}`
        : `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;

    try {
      await Linking.openURL(url);
    } catch {}
  }
}

export const locationService = new LocationService();
