/**
 * ============================================================================
 * [PUSH NOTIFICATION SETTINGS & SERVER DISPATCHER MODAL]
 * Mengelola registrasi token perangkat, pengiriman notifikasi, dan uji navigasi
 * ============================================================================
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  NotificationAppState,
  NotificationTargetScreen,
} from '../types/apiTypes';

interface PushNotificationModalProps {
  visible: boolean;
  onClose: () => void;
}

interface PresetTemplate {
  id: string;
  label: string;
  title: string;
  body: string;
  screen: NotificationTargetScreen;
  category: string;
  actionLabel: string;
}

const PRESET_TEMPLATES: PresetTemplate[] = [
  {
    id: 'ticket',
    label: 'E-Ticket KAI',
    title: 'E-Ticket KAI MLG → BWI Siap',
    body: 'Tiket keberangkatan Panoramic Class Anda telah terbit. Ketuk untuk melihat e-ticket.',
    screen: 'Ticket',
    category: 'E-Ticket',
    actionLabel: 'Lihat Tiket Saya',
  },
  {
    id: 'promo',
    label: 'Promo Bromo',
    title: 'Promo Wisata Bromo 30%!',
    body: 'Nikmati diskon 30% paket perjalanan Bromo khusus pengguna Traverse minggu ini.',
    screen: 'Promotion',
    category: 'Promo',
    actionLabel: 'Lihat Promo',
  },
  {
    id: 'announcement',
    label: 'Info Jadwal',
    title: 'Pembaruan Jadwal Keberangkatan',
    body: 'Jadwal kereta pagi rute Malang - Banyuwangi tersedia dengan kuota tambahan.',
    screen: 'NotificationDetail',
    category: 'Info Perjalanan',
    actionLabel: 'Baca Detail',
  },
  {
    id: 'plan',
    label: 'Pengingat Trip',
    title: 'Pengingat Rencana Perjalanan',
    body: 'Perjalananmu ke Malang semakin dekat! Cek kembali daftar destinasi liburanmu.',
    screen: 'TravelPlan',
    category: 'Rencana Perjalanan',
    actionLabel: 'Buka Rencana Perjalanan',
  },
  {
    id: 'places',
    label: 'Kayutangan',
    title: 'Tiket Wisata Kayutangan Tersedia',
    body: 'Pesan tiket masuk Kayutangan Heritage untuk akhir pekan ini sebelum kehabisan.',
    screen: 'TicketPlaces',
    category: 'Destinasi',
    actionLabel: 'Pesan Tiket',
  },
  {
    id: 'nearby_map',
    label: 'Lokasi Terdekat',
    title: 'Destinasi Populer di Sekitarmu',
    body: 'Kayutangan Heritage & Stasiun Malang berada dekat posisimu. Lihat rute di peta sekarang.',
    screen: 'ExploreMap',
    category: 'Info Perjalanan',
    actionLabel: 'Buka Peta Eksplorasi',
  },
];

const TARGET_SCREENS: { key: NotificationTargetScreen; label: string }[] = [
  { key: 'Ticket', label: 'Tiket Saya' },
  { key: 'Promotion', label: 'Promo' },
  { key: 'TravelPlan', label: 'Travel Plan' },
  { key: 'ExploreMap', label: 'Peta Eksplorasi' },
  { key: 'TicketPlaces', label: 'Pilih Destinasi' },
  { key: 'TravelRecap', label: 'Travel Recap' },
  { key: 'NotificationDetail', label: 'Detail Pesan' },
];

export const PushNotificationModal: React.FC<PushNotificationModalProps> = ({
  visible,
  onClose,
}) => {
  const {
    expoPushToken,
    isPushRegistered,
    isDemoPushToken,
    pushPermissionStatus,
    pushBackendUrl,
    setPushBackendUrl,
    notificationHistory,
    registerPushNotifications,
    sendTestPushNotification,
    handleNotificationResponsePayload,
    navigate,
  } = useApp();

  const [title, setTitle] = useState(PRESET_TEMPLATES[0].title);
  const [body, setBody] = useState(PRESET_TEMPLATES[0].body);
  const [targetScreen, setTargetScreen] = useState<NotificationTargetScreen>(
    PRESET_TEMPLATES[0].screen
  );
  const [category, setCategory] = useState(PRESET_TEMPLATES[0].category);
  const [actionLabel, setActionLabel] = useState(PRESET_TEMPLATES[0].actionLabel);
  const [delaySeconds, setDelaySeconds] = useState<number>(0);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [lastResultMsg, setLastResultMsg] = useState<string>('');

  const applyPreset = (preset: PresetTemplate) => {
    setTitle(preset.title);
    setBody(preset.body);
    setTargetScreen(preset.screen);
    setCategory(preset.category);
    setActionLabel(preset.actionLabel);
  };

  const handleRegister = async () => {
    setIsRegistering(true);
    try {
      const res = await registerPushNotifications(pushBackendUrl);
      setLastResultMsg(res.message);
      Alert.alert(
        res.success ? 'Perangkat Terdaftar' : 'Izin Diperlukan',
        `${res.message}\n\nPush Token:\n${res.token || '-'}`
      );
    } finally {
      setIsRegistering(false);
    }
  };

  const handleSendNotification = async () => {
    setIsSending(true);
    try {
      const res = await sendTestPushNotification({
        title,
        body,
        delaySeconds,
        backendUrl: pushBackendUrl,
        data: {
          screen: targetScreen,
          category,
          actionLabel,
        },
      });
      setLastResultMsg(`[${res.sentAt}] ${res.message}`);
      if (!res.success) {
        Alert.alert('Gagal Mengirim', res.message);
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenWithAppState = (state: NotificationAppState) => {
    onClose();
    handleNotificationResponsePayload(
      {
        screen: targetScreen,
        category,
        actionLabel,
      },
      state,
      title,
      body
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.title}>Pengaturan Push Notification</Text>
              <Text style={styles.subtitle}>
                Registrasi perangkat, kirim pemberitahuan, & navigasi otomatis
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#4e603c" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {/* 1. Status Perangkat & Push Token */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Status Perangkat</Text>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: isPushRegistered ? '#2ecc71' : '#e67e22' },
                  ]}
                />
                <Text style={styles.statusText}>
                  {isPushRegistered
                    ? isDemoPushToken
                      ? 'Aktif (Notifikasi Lokal Perangkat)'
                      : 'Aktif (Expo Push Provider)'
                    : 'Belum Terdaftar'}
                </Text>
              </View>
              <Text style={styles.metaText}>
                Izin Perangkat: <Text style={{ fontWeight: '700' }}>{pushPermissionStatus}</Text>
              </Text>
              <View style={styles.tokenBox}>
                <Text style={styles.tokenText} numberOfLines={2}>
                  {expoPushToken || 'Belum ada push token terdaftar'}
                </Text>
              </View>

              <Text style={styles.inputLabel}>Server Endpoint (Opsional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: http://localhost:4000"
                placeholderTextColor="#94a3b8"
                value={pushBackendUrl}
                onChangeText={setPushBackendUrl}
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={handleRegister}
                disabled={isRegistering}
                activeOpacity={0.8}
              >
                {isRegistering ? (
                  <ActivityIndicator size="small" color="#586d42" />
                ) : (
                  <>
                    <Ionicons name="refresh-outline" size={16} color="#586d42" />
                    <Text style={styles.secondaryBtnText}>
                      Perbarui Izin & Daftarkan Perangkat
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* 2. Kirim Notifikasi */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Kirim Pemberitahuan</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.presetScroll}
              >
                {PRESET_TEMPLATES.map((preset) => (
                  <TouchableOpacity
                    key={preset.id}
                    onPress={() => applyPreset(preset)}
                    style={styles.presetChip}
                  >
                    <Text style={styles.presetChipText}>{preset.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.inputLabel}>Judul</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Judul notifikasi..."
                placeholderTextColor="#94a3b8"
              />

              <Text style={styles.inputLabel}>Isi Pesan</Text>
              <TextInput
                style={[styles.input, { height: 58, textAlignVertical: 'top' }]}
                value={body}
                onChangeText={setBody}
                multiline
                placeholder="Isi pesan notifikasi..."
                placeholderTextColor="#94a3b8"
              />

              <Text style={styles.inputLabel}>Halaman Tujuan Saat Diketuk</Text>
              <View style={styles.chipGrid}>
                {TARGET_SCREENS.map((item) => {
                  const active = targetScreen === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => setTargetScreen(item.key)}
                      style={[styles.targetChip, active && styles.targetChipActive]}
                    >
                      <Text
                        style={[
                          styles.targetChipText,
                          active && styles.targetChipTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Waktu Pengiriman</Text>
              <View style={styles.delayRow}>
                {[
                  { sec: 0, text: 'Kirim Langsung' },
                  { sec: 3, text: 'Tunda 3 Detik (Background)' },
                ].map((opt) => {
                  const active = delaySeconds === opt.sec;
                  return (
                    <TouchableOpacity
                      key={opt.sec}
                      onPress={() => setDelaySeconds(opt.sec)}
                      style={[styles.delayChip, active && styles.delayChipActive]}
                    >
                      <Text
                        style={[
                          styles.delayChipText,
                          active && styles.delayChipTextActive,
                        ]}
                      >
                        {opt.text}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleSendNotification}
                disabled={isSending}
                activeOpacity={0.85}
              >
                {isSending ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="paper-plane" size={16} color="#ffffff" />
                    <Text style={styles.primaryBtnText}>Kirim Notifikasi</Text>
                  </>
                )}
              </TouchableOpacity>

              {lastResultMsg ? (
                <View style={styles.resultBox}>
                  <Text style={styles.resultText}>{lastResultMsg}</Text>
                </View>
              ) : null}
            </View>

            {/* 3. Navigasi & Riwayat */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Uji Buka Halaman Tujuan</Text>
              <Text style={styles.descText}>
                Simulasikan perilaku saat pengguna menekan notifikasi pada kondisi aplikasi berbeda:
              </Text>

              <View style={styles.stateBtnRow}>
                {(
                  [
                    { key: 'foreground', label: 'Foreground' },
                    { key: 'background', label: 'Background' },
                    { key: 'killed', label: 'Cold Start' },
                  ] as { key: NotificationAppState; label: string }[]
                ).map((st) => (
                  <TouchableOpacity
                    key={st.key}
                    style={styles.stateBtn}
                    onPress={() => handleOpenWithAppState(st.key)}
                  >
                    <Text style={styles.stateBtnText}>{st.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={styles.inboxBtn}
                onPress={() => {
                  onClose();
                  navigate('NotificationDetail');
                }}
              >
                <Ionicons name="notifications-outline" size={16} color="#3d4d29" />
                <Text style={styles.inboxBtnText}>
                  Buka Pusat Notifikasi ({notificationHistory.length})
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    maxHeight: '88%',
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#edf2e4',
    paddingBottom: 10,
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#283818',
  },
  subtitle: {
    fontSize: 11,
    color: '#657754',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  scroll: {
    paddingBottom: 8,
  },
  sectionBox: {
    backgroundColor: '#f9fbf6',
    borderRadius: 14,
    padding: 13,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5ecd9',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3d4d29',
    marginBottom: 6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2d3748',
  },
  metaText: {
    fontSize: 11,
    color: '#657754',
    marginBottom: 6,
  },
  descText: {
    fontSize: 11.5,
    color: '#657754',
    lineHeight: 16,
    marginBottom: 8,
  },
  tokenBox: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 9,
    borderWidth: 1,
    borderColor: '#d7e2c5',
    marginBottom: 8,
  },
  tokenText: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#283818',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4e603c',
    marginBottom: 4,
    marginTop: 4,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d7e2c5',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#1e293b',
    marginBottom: 6,
  },
  presetScroll: {
    marginBottom: 8,
  },
  presetChip: {
    backgroundColor: '#e6f3d8',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#c6e0aa',
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3d4d29',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  targetChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  targetChipActive: {
    backgroundColor: '#586d42',
    borderColor: '#586d42',
  },
  targetChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  targetChipTextActive: {
    color: '#ffffff',
  },
  delayRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  delayChip: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: 'center',
  },
  delayChipActive: {
    backgroundColor: '#3d4d29',
    borderColor: '#3d4d29',
  },
  delayChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  delayChipTextActive: {
    color: '#ffffff',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#586d42',
    borderRadius: 10,
    paddingVertical: 11,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#586d42',
    borderRadius: 9,
    paddingVertical: 9,
    marginTop: 2,
  },
  secondaryBtnText: {
    color: '#586d42',
    fontSize: 12,
    fontWeight: '700',
  },
  resultBox: {
    marginTop: 8,
    backgroundColor: '#e6f3d8',
    borderRadius: 8,
    padding: 8,
  },
  resultText: {
    fontSize: 11,
    color: '#283818',
    fontWeight: '600',
  },
  stateBtnRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  stateBtn: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#7f9c5d',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  stateBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3d4d29',
  },
  inboxBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#edf5e1',
    borderRadius: 9,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#c6e0aa',
  },
  inboxBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3d4d29',
  },
});
