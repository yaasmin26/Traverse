/**
 * ============================================================================
 * [WEEK 11: IN-APP NOTIFICATION BANNER]
 * Menampilkan toast banner saat notifikasi diterima di Foreground
 * Mengetuk banner akan menjalankan handler navigasi Task 03 secara langsung
 * ============================================================================
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PushNotificationRecord } from '../types/apiTypes';

interface InAppNotificationBannerProps {
  notification: PushNotificationRecord | null;
  onPress: (notification: PushNotificationRecord) => void;
  onDismiss: () => void;
}

export const InAppNotificationBanner: React.FC<InAppNotificationBannerProps> = ({
  notification,
  onPress,
  onDismiss,
}) => {
  if (!notification) return null;

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => onPress(notification)}
        style={styles.banner}
      >
        <View style={styles.iconBox}>
          <Ionicons name="notifications" size={20} color="#ffffff" />
        </View>
        <View style={styles.textBox}>
          <View style={styles.topRow}>
            <Text style={styles.appLabel}>TRAVERSE • SEKARANG</Text>
            <Text style={styles.tapHint}>Ketuk untuk buka →</Text>
          </View>
          <Text style={styles.title} numberOfLines={1}>
            {notification.title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>
            {notification.body}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={18} color="#cbd5e0" />
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 44,
    left: 14,
    right: 14,
    zIndex: 9999,
  },
  banner: {
    backgroundColor: '#223118',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#7f9c5d',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#586d42',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textBox: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  appLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#b9cb9c',
    letterSpacing: 0.4,
  },
  tapHint: {
    fontSize: 10,
    fontWeight: '700',
    color: '#faf8d6',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  body: {
    fontSize: 12,
    color: '#e2e8f0',
    marginTop: 1,
  },
  closeBtn: {
    padding: 4,
    marginLeft: 6,
  },
});
