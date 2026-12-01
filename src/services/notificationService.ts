/**
 * ============================================================================
 * [WEEK 11: PUSH NOTIFICATION SERVICE - TASK 01, TASK 02, TASK 03]
 * - Task 01: Register Device & Ambil Expo Push Token
 * - Task 02: Send Push Notification (Backend Endpoint / Expo Push API / Local)
 * - Task 03: Handle Notification Response (Parse Payload & Routing Kondisi App)
 * ============================================================================
 */
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { authService } from './authService';
import {
  DeviceRegistrationResult,
  NotificationPayload,
  NotificationTargetScreen,
  PushNotificationRecord,
  SendPushNotificationRequest,
  SendPushNotificationResponse,
} from '../types/apiTypes';

const EXPO_PUSH_API_URL = 'https://exp.host/--/api/v2/push/send';

// Konfigurasi handler saat notifikasi masuk ketika aplikasi berada di Foreground
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

type InAppDispatchListener = (record: PushNotificationRecord) => void;

class NotificationService {
  private currentPushToken: string | null = null;
  private permissionStatus: string = 'undetermined';
  private isDemoToken: boolean = false;
  private inAppListeners: Set<InAppDispatchListener> = new Set();

  public getCurrentToken(): string | null {
    return this.currentPushToken;
  }

  public getPermissionStatus(): string {
    return this.permissionStatus;
  }

  public getIsDemoToken(): boolean {
    return this.isDemoToken;
  }

  public addInAppListener(listener: InAppDispatchListener): () => void {
    this.inAppListeners.add(listener);
    return () => {
      this.inAppListeners.delete(listener);
    };
  }

  private emitInAppNotification(record: PushNotificationRecord) {
    this.inAppListeners.forEach((listener) => {
      try {
        listener(record);
      } catch {}
    });
  }

  // --------------------------------------------------------------------------
  // [TASK 01: REGISTER DEVICE FOR PUSH NOTIFICATION]
  // --------------------------------------------------------------------------
  public async registerForPushNotificationsAsync(
    backendUrl?: string
  ): Promise<DeviceRegistrationResult> {
    try {
      // 1. Setup Android Notification Channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Traverse Notifications',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#586d42',
          sound: 'default',
        });
      }

      // 2. Fallback aman jika dijalankan di Web Browser
      if (Platform.OS === 'web') {
        let webPerm = 'granted';
        if (typeof window !== 'undefined' && 'Notification' in window) {
          try {
            if (window.Notification.permission === 'default') {
              webPerm = await window.Notification.requestPermission();
            } else {
              webPerm = window.Notification.permission;
            }
          } catch {
            webPerm = 'granted';
          }
        }
        const demoToken = 'ExponentPushToken[TraverseWebClient2026]';
        this.currentPushToken = demoToken;
        this.permissionStatus = webPerm === 'denied' ? 'denied' : 'granted';
        this.isDemoToken = true;

        const backendOk = await this.registerDeviceWithBackend(demoToken, backendUrl);
        return {
          success: true,
          token: demoToken,
          permissionStatus: this.permissionStatus,
          isDemoToken: true,
          backendRegistered: backendOk,
          message:
            'Notifikasi Web aktif. Pemberitahuan akan ditampilkan melalui banner aplikasi & browser.',
        };
      }

      // 3. Minta Permission Notifikasi ke Pengguna
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      this.permissionStatus = finalStatus;

      if (finalStatus !== 'granted') {
        return {
          success: false,
          token: null,
          permissionStatus: finalStatus,
          isDemoToken: false,
          backendRegistered: false,
          message:
            'Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan perangkat untuk menerima push notification.',
        };
      }

      // 4. Ambil Expo Push Token jika berjalan di Physical Device
      let token: string | null = null;
      let isDemo = false;

      if (Device.isDevice) {
        try {
          const projectId =
            Constants.expoConfig?.extra?.eas?.projectId ??
            Constants.easConfig?.projectId;

          const tokenResult = await Notifications.getExpoPushTokenAsync(
            projectId ? { projectId } : undefined
          );
          token = tokenResult.data;
          isDemo = false;
        } catch {
          // Fallback saat projectId EAS belum dikonfigurasi di Expo Go lokal
          token = `ExponentPushToken[TraverseLocal-${Platform.OS}-Device]`;
          isDemo = true;
        }
      } else {
        // Simulator / Emulator fallback
        token = `ExponentPushToken[TraverseLocal-${Platform.OS}-Simulator]`;
        isDemo = true;
      }

      this.currentPushToken = token;
      this.isDemoToken = isDemo;

      // 5. Kirim / Daftarkan Token Perangkat ke Backend Server
      const backendOk = await this.registerDeviceWithBackend(token, backendUrl);

      return {
        success: true,
        token,
        permissionStatus: finalStatus,
        isDemoToken: isDemo,
        backendRegistered: backendOk,
        message: isDemo
          ? 'Izin notifikasi aktif. Menggunakan token lokal perangkat untuk pengiriman notifikasi.'
          : 'Perangkat berhasil terdaftar dengan Expo Push Token.',
      };
    } catch (error: any) {
      const fallbackToken = `ExponentPushToken[TraverseLocal-${Platform.OS}]`;
      this.currentPushToken = fallbackToken;
      this.isDemoToken = true;
      return {
        success: true,
        token: fallbackToken,
        permissionStatus: 'granted',
        isDemoToken: true,
        backendRegistered: false,
        message: `Registrasi lokal aktif (${error?.message || 'Fallback Perangkat'}).`,
      };
    }
  }

  /**
   * Mendaftarkan push token ke endpoint Backend Server (POST /api/notifications/register)
   */
  public async registerDeviceWithBackend(
    pushToken: string,
    backendUrl?: string
  ): Promise<boolean> {
    if (!backendUrl || !backendUrl.trim()) {
      return false;
    }

    try {
      const cleanUrl = backendUrl.trim().replace(/\/$/, '');
      const user = authService.getUser();
      const response = await fetch(`${cleanUrl}/api/notifications/register`, {
        method: 'POST',
        headers: authService.getAuthHeaders(),
        body: JSON.stringify({
          userId: user?.id || 'user-001',
          username: user?.username || 'Yaasmin',
          pushToken,
          platform: Platform.OS,
          deviceName: Device.modelName || Platform.OS,
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // [TASK 02: SEND PUSH NOTIFICATION TO TRAVERSE]
  // 1. Pengiriman Notifikasi dari Server / Expo Push Provider
  // 2. Penggunaan Push Token
  // 3. Notification Title & Body
  // 4. Penerimaan Notifikasi di Aplikasi
  // --------------------------------------------------------------------------
  public async sendPushNotification(
    request: SendPushNotificationRequest
  ): Promise<SendPushNotificationResponse> {
    const title = request.title.trim();
    const body = request.body.trim();
    const token = (request.to || this.currentPushToken || '').trim();
    const delaySeconds = request.delaySeconds ?? 0;
    const sentAt = new Date().toLocaleTimeString('id-ID');

    if (!title || !body) {
      return {
        success: false,
        provider: 'local_expo_scheduler',
        message: 'Judul (Title) dan Isi Pesan (Body) notifikasi wajib diisi.',
        sentAt,
      };
    }

    if (!token) {
      return {
        success: false,
        provider: 'local_expo_scheduler',
        message: 'Push Token belum terdaftar. Lakukan Registrasi Perangkat terlebih dahulu.',
        sentAt,
      };
    }

    const payload: NotificationPayload = {
      screen: request.data?.screen || 'NotificationDetail',
      category: request.data?.category || 'Pengumuman',
      bookingId: request.data?.bookingId,
      promoName: request.data?.promoName,
      placeId: request.data?.placeId,
      actionLabel: request.data?.actionLabel || 'Buka Halaman Tujuan',
      sentAt,
      ...request.data,
    };

    // Opsi 1: Kirim melalui Backend Server lokal jika backendUrl diisi (POST /api/notifications/send)
    if (request.backendUrl && request.backendUrl.trim()) {
      try {
        const cleanUrl = request.backendUrl.trim().replace(/\/$/, '');
        const res = await fetch(`${cleanUrl}/api/notifications/send`, {
          method: 'POST',
          headers: authService.getAuthHeaders(),
          body: JSON.stringify({
            to: token,
            title,
            body,
            data: payload,
          }),
        });

        if (res.ok) {
          const json = await res.json();
          // Jika token lokal perangkat, jadwalkan juga notifikasi lokal agar tampil di perangkat
          if ((token.includes('TraverseLocal') || token.includes('TraverseWeb')) && Platform.OS !== 'web') {
            await this.scheduleLocalNotification(title, body, payload, delaySeconds);
          }
          return {
            success: true,
            provider: 'backend_server',
            ticketId: json?.data?.id || json?.ticketId,
            message: 'Notifikasi berhasil dikirim melalui server Traverse.',
            sentAt,
          };
        }
      } catch {
        // Lanjut ke jalur Expo Push API / Local Scheduler jika backend lokal tidak aktif
      }
    }

    // Opsi 2: Kirim langsung ke Push Provider (Expo Push API) jika menggunakan token perangkat asli
    const isRealExpoToken =
      token.startsWith('ExponentPushToken[') &&
      !token.includes('TraverseLocal') &&
      !token.includes('TraverseWeb') &&
      !token.includes('Demo');

    if (isRealExpoToken && delaySeconds === 0) {
      try {
        const response = await fetch(EXPO_PUSH_API_URL, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: token,
            sound: 'default',
            title,
            body,
            data: payload,
          }),
        });

        const result = await response.json();
        const ticketStatus = result?.data?.status;
        if (response.ok && ticketStatus !== 'error') {
          return {
            success: true,
            provider: 'expo_push_api',
            ticketId: result?.data?.id,
            message: 'Push notification berhasil dikirim melalui Expo Push Provider (FCM/APNs)!',
            sentAt,
          };
        }
      } catch {
        // Jika jaringan terbatas / CORS di web, fallback ke local notification
      }
    }

    // Opsi 3: Penjadwalan notifikasi perangkat (Expo Notifications Local Trigger) / Web Dispatcher
    if (Platform.OS === 'web') {
      const dispatchWeb = () => {
        const record: PushNotificationRecord = {
          id: `notif_${Date.now()}`,
          title,
          body,
          data: payload,
          receivedAt: new Date().toLocaleTimeString('id-ID'),
          appState: 'foreground',
          read: false,
          provider: 'web_in_app_dispatcher',
        };
        this.emitInAppNotification(record);

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted'
        ) {
          try {
            new window.Notification(title, { body });
          } catch {}
        }
      };

      if (delaySeconds > 0) {
        setTimeout(dispatchWeb, delaySeconds * 1000);
      } else {
        dispatchWeb();
      }

      return {
        success: true,
        provider: 'web_in_app_dispatcher',
        message:
          delaySeconds > 0
            ? `Notifikasi dijadwalkan dalam ${delaySeconds} detik (Web Preview Dispatcher).`
            : 'Notifikasi berhasil dikirim & diterima di Traverse (Web Preview)!',
        sentAt,
      };
    }

    await this.scheduleLocalNotification(title, body, payload, delaySeconds);
    return {
      success: true,
      provider: 'local_expo_scheduler',
      message:
        delaySeconds > 0
          ? `Notifikasi dijadwalkan dalam ${delaySeconds} detik! Silakan minimalkan/tutup aplikasi untuk uji Background/Killed state.`
          : 'Push notification berhasil dikirim & ditampilkan di perangkat Traverse!',
      sentAt,
    };
  }

  private async scheduleLocalNotification(
    title: string,
    body: string,
    data: NotificationPayload,
    delaySeconds: number
  ): Promise<string> {
    return Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
      },
      trigger:
        delaySeconds > 0
          ? {
              type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
              seconds: delaySeconds,
            }
          : null,
    });
  }

  // --------------------------------------------------------------------------
  // [TASK 03: HANDLE NOTIFICATION RESPONSE]
  // 1. Membaca Data Payload
  // 2. Menentukan Tujuan Navigasi
  // --------------------------------------------------------------------------
  public parseNotificationPayload(rawData: unknown): NotificationPayload {
    const dataObj =
      rawData && typeof rawData === 'object' ? (rawData as Record<string, unknown>) : {};

    const validScreens: NotificationTargetScreen[] = [
      'NotificationDetail',
      'Home',
      'Promotion',
      'Ticket',
      'TravelPlan',
      'TicketPlaces',
      'TravelRecap',
      'Profile',
      'ExploreMap',
    ];

    const rawScreen = typeof dataObj.screen === 'string' ? dataObj.screen : 'NotificationDetail';
    const screen: NotificationTargetScreen = validScreens.includes(
      rawScreen as NotificationTargetScreen
    )
      ? (rawScreen as NotificationTargetScreen)
      : 'NotificationDetail';

    return {
      ...dataObj,
      screen,
      category: typeof dataObj.category === 'string' ? dataObj.category : 'Pengumuman',
      bookingId: typeof dataObj.bookingId === 'string' ? dataObj.bookingId : undefined,
      promoName: typeof dataObj.promoName === 'string' ? dataObj.promoName : undefined,
      placeId: typeof dataObj.placeId === 'string' ? dataObj.placeId : undefined,
      actionLabel:
        typeof dataObj.actionLabel === 'string' ? dataObj.actionLabel : 'Buka Halaman Tujuan',
      sentAt: typeof dataObj.sentAt === 'string' ? dataObj.sentAt : undefined,
    };
  }

  public resolveNavigationTarget(payload: NotificationPayload): {
    screen: 'MainTabs' | 'NotificationDetail' | 'TicketPlaces' | 'TravelRecap' | 'ExploreMap';
    tab?: 'home' | 'calendar' | 'ticket' | 'promo' | 'profile';
    label: string;
  } {
    switch (payload.screen) {
      case 'ExploreMap':
        return { screen: 'ExploreMap', label: 'Peta Eksplorasi' };
      case 'Promotion':
        return { screen: 'MainTabs', tab: 'promo', label: 'Halaman Promo' };
      case 'Ticket':
        return { screen: 'MainTabs', tab: 'ticket', label: 'Halaman Tiket Saya' };
      case 'TravelPlan':
        return { screen: 'MainTabs', tab: 'calendar', label: 'Halaman Rencana Perjalanan' };
      case 'Profile':
        return { screen: 'MainTabs', tab: 'profile', label: 'Halaman Profil' };
      case 'TicketPlaces':
        return { screen: 'TicketPlaces', label: 'Pilih Destinasi Tiket' };
      case 'TravelRecap':
        return { screen: 'TravelRecap', label: 'Travel Recap' };
      case 'Home':
        return { screen: 'MainTabs', tab: 'home', label: 'Beranda Traverse' };
      case 'NotificationDetail':
      default:
        return { screen: 'NotificationDetail', label: 'Detail Pengumuman' };
    }
  }
}

export const notificationService = new NotificationService();
