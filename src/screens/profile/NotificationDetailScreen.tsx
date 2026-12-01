import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { notificationService } from '../../services/notificationService';
import { PushNotificationRecord } from '../../types/apiTypes';
import { PushNotificationModal } from '../../components/PushNotificationModal';
import { colors } from '../../theme/colors';

type FilterCategory = 'Semua' | 'E-Ticket' | 'Promo' | 'Perjalanan';

const getCategoryVisual = (category?: string): { icon: any; bg: string; fg: string } => {
  const cat = (category || '').toLowerCase();
  if (cat.includes('tiket') || cat.includes('ticket') || cat.includes('pembayaran')) {
    return { icon: 'ticket-outline', bg: '#e6f3d8', fg: '#3d5a27' };
  }
  if (cat.includes('promo') || cat.includes('diskon')) {
    return { icon: 'pricetag-outline', bg: '#fef3c7', fg: '#b45309' };
  }
  if (cat.includes('rencana') || cat.includes('jalan') || cat.includes('destinasi')) {
    return { icon: 'map-outline', bg: '#dbeafe', fg: '#1d4ed8' };
  }
  return { icon: 'notifications-outline', bg: '#eef2e6', fg: '#4e603c' };
};

export const NotificationDetailScreen: React.FC = () => {
  const {
    goBack,
    navigate,
    selectedNotification,
    setSelectedNotification,
    notificationHistory,
    markNotificationRead,
    markAllNotificationsRead,
    unreadNotificationCount,
    isPushRegistered,
    expoPushToken,
  } = useApp();

  const [activeFilter, setActiveFilter] = useState<FilterCategory>('Semua');
  const [isPushSettingsOpen, setIsPushSettingsOpen] = useState(false);

  const activeNotif: PushNotificationRecord | null =
    selectedNotification || notificationHistory[0] || null;

  const filteredList = notificationHistory.filter((item) => {
    if (activeFilter === 'Semua') return true;
    const cat = (item.data.category || '').toLowerCase();
    if (activeFilter === 'E-Ticket') {
      return cat.includes('tiket') || cat.includes('ticket') || cat.includes('pembayaran');
    }
    if (activeFilter === 'Promo') {
      return cat.includes('promo') || cat.includes('diskon');
    }
    return !cat.includes('promo') && !cat.includes('tiket') && !cat.includes('ticket');
  });

  const handleOpenTargetFeature = (notif: PushNotificationRecord) => {
    markNotificationRead(notif.id);
    const target = notificationService.resolveNavigationTarget(notif.data);
    if (target.screen === 'NotificationDetail') {
      navigate('MainTabs', 'home');
      return;
    }
    navigate(target.screen, target.tab);
  };

  const activeVisual = activeNotif ? getCategoryVisual(activeNotif.data.category) : null;
  const activeTarget = activeNotif
    ? notificationService.resolveNavigationTarget(activeNotif.data)
    : null;

  return (
    <LinearGradient
      colors={['#faf9d5', '#b9cb9c', '#7f9c5d']}
      style={styles.container}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <View style={styles.topBanner}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={goBack}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={26} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.bannerTextWrap}>
            <Text style={styles.bannerTitle}>Notifikasi</Text>
            <Text style={styles.bannerSubtitle}>
              {unreadNotificationCount > 0
                ? `${unreadNotificationCount} pemberitahuan belum dibaca`
                : 'Semua pemberitahuan sudah dibaca'}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsPushSettingsOpen(true)}
            style={styles.settingsCircle}
          >
            <Ionicons name="options-outline" size={20} color="#586d42" />
          </TouchableOpacity>
        </View>

        {/* Active / Selected Notification Highlight Card */}
        {activeNotif && activeVisual && activeTarget && (
          <View style={styles.detailCard}>
            <View style={styles.detailHeaderRow}>
              <View style={styles.detailHeaderLeft}>
                <View style={[styles.catIconBox, { backgroundColor: activeVisual.bg }]}>
                  <Ionicons name={activeVisual.icon} size={18} color={activeVisual.fg} />
                </View>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>
                    {activeNotif.data.category || 'Pengumuman'}
                  </Text>
                </View>
              </View>
              <Text style={styles.timeText}>{activeNotif.receivedAt}</Text>
            </View>

            <Text style={styles.notifTitle}>{activeNotif.title}</Text>
            <Text style={styles.notifBody}>{activeNotif.body}</Text>

            {(activeNotif.data.bookingId || activeNotif.data.promoName) && (
              <View style={styles.metaPillRow}>
                {activeNotif.data.bookingId && (
                  <View style={styles.metaPill}>
                    <Ionicons name="qr-code-outline" size={13} color="#4e603c" />
                    <Text style={styles.metaPillText}>
                      Booking ID: {activeNotif.data.bookingId}
                    </Text>
                  </View>
                )}
                {activeNotif.data.promoName && (
                  <View style={styles.metaPill}>
                    <Ionicons name="sparkles-outline" size={13} color="#b45309" />
                    <Text style={styles.metaPillText}>{activeNotif.data.promoName}</Text>
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleOpenTargetFeature(activeNotif)}
              style={styles.ctaButton}
            >
              <Text style={styles.ctaButtonText}>
                {activeNotif.data.actionLabel ||
                  (activeTarget.screen === 'NotificationDetail'
                    ? 'Kembali ke Beranda'
                    : `Buka ${activeTarget.label}`)}
              </Text>
              <Ionicons name="arrow-forward" size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>
        )}

        {/* Filter Chips & Mark All Read */}
        <View style={styles.filterHeaderRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {(['Semua', 'E-Ticket', 'Promo', 'Perjalanan'] as FilterCategory[]).map(
              (cat) => {
                const isSelected = activeFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setActiveFilter(cat)}
                    style={[styles.filterChip, isSelected && styles.filterChipActive]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        isSelected && styles.filterChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              }
            )}
          </ScrollView>

          {unreadNotificationCount > 0 && (
            <TouchableOpacity onPress={markAllNotificationsRead} style={styles.markReadBtn}>
              <Text style={styles.markReadText}>Tandai dibaca</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Inbox List */}
        {filteredList.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="notifications-off-outline" size={30} color="#7d995e" />
            <Text style={styles.emptyText}>
              Belum ada notifikasi di kategori ini.
            </Text>
          </View>
        ) : (
          filteredList.map((item) => {
            const isActive = activeNotif?.id === item.id;
            const visual = getCategoryVisual(item.data.category);
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.8}
                onPress={() => {
                  markNotificationRead(item.id);
                  setSelectedNotification(item);
                }}
                style={[styles.historyItem, isActive && styles.historyItemActive]}
              >
                <View style={[styles.historyIconBox, { backgroundColor: visual.bg }]}>
                  <Ionicons name={visual.icon} size={18} color={visual.fg} />
                </View>

                <View style={styles.historyContent}>
                  <View style={styles.historyTopRow}>
                    <View style={styles.historyTitleWrap}>
                      {!item.read && <View style={styles.unreadDot} />}
                      <Text style={styles.historyTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </View>
                    <Text style={styles.historyTime}>{item.receivedAt}</Text>
                  </View>

                  <Text style={styles.historyBody} numberOfLines={2}>
                    {item.body}
                  </Text>

                  <Text style={styles.historyCategory}>
                    {item.data.category || 'Umum'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {/* Subtle Push Device Status & Quick Send */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setIsPushSettingsOpen(true)}
          style={styles.pushStatusCard}
        >
          <View style={styles.pushStatusLeft}>
            <Ionicons
              name={isPushRegistered ? 'checkmark-circle' : 'alert-circle-outline'}
              size={20}
              color={isPushRegistered ? '#3d6b24' : '#b7791f'}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.pushStatusTitle}>
                Pengaturan & Uji Push Notification
              </Text>
              <Text style={styles.pushStatusSub} numberOfLines={1}>
                {expoPushToken
                  ? `Perangkat aktif • ${expoPushToken}`
                  : 'Ketuk untuk daftarkan perangkat atau kirim notifikasi'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#4e603c" />
        </TouchableOpacity>

        <View style={{ height: 50 }} />
      </ScrollView>

      <PushNotificationModal
        visible={isPushSettingsOpen}
        onClose={() => setIsPushSettingsOpen(false)}
      />
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 46,
  },
  topBanner: {
    backgroundColor: '#566e43',
    borderRadius: 24,
    paddingVertical: 15,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#e6f3d8',
    marginTop: 2,
  },
  settingsCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#fbfce8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailCard: {
    backgroundColor: '#fbfce8',
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryBadge: {
    backgroundColor: '#e6f3d8',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#c6e0aa',
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3d4d29',
  },
  timeText: {
    fontSize: 12,
    color: '#657754',
    fontWeight: '500',
  },
  notifTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: 6,
  },
  notifBody: {
    fontSize: 14,
    lineHeight: 20,
    color: '#3f4f2f',
    marginBottom: 14,
  },
  metaPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#eff5e5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d7e2c5',
  },
  metaPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3d4d29',
  },
  ctaButton: {
    backgroundColor: '#586d42',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  filterHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  filterChip: {
    backgroundColor: 'rgba(255,255,255,0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#566e43',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4e603c',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  markReadBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  markReadText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2f451e',
  },
  emptyBox: {
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  emptyText: {
    fontSize: 13,
    color: '#5a6b48',
    textAlign: 'center',
  },
  historyItem: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderColor: '#e2ead4',
  },
  historyItemActive: {
    borderColor: '#586d42',
    borderWidth: 2,
    backgroundColor: '#fbfce8',
  },
  historyIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  historyContent: {
    flex: 1,
  },
  historyTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  historyTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginRight: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e53e3e',
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  historyTime: {
    fontSize: 11,
    color: '#718096',
  },
  historyBody: {
    fontSize: 12.5,
    color: '#4a5568',
    lineHeight: 17,
    marginBottom: 4,
  },
  historyCategory: {
    fontSize: 11,
    color: '#586d42',
    fontWeight: '600',
  },
  pushStatusCard: {
    marginTop: 6,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#d7e2c5',
  },
  pushStatusLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginRight: 8,
  },
  pushStatusTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#283818',
  },
  pushStatusSub: {
    fontSize: 11,
    color: '#5a6b48',
    marginTop: 2,
  },
});
