/**
 * ============================================================================
 * [SPRINT 11 - TASK 01: FLOATING MINI PERFORMANCE OVERLAY]
 * Tampil hanya jika diaktifkan dari halaman Monitor Performa untuk memantau
 * FPS, CPU, dan RAM secara langsung saat berpindah antar halaman.
 * ============================================================================
 */
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { performanceService } from '../services/performanceService';
import { PerformanceSample } from '../types/apiTypes';
import { useApp } from '../context/AppContext';

export const PerformanceOverlayPill: React.FC = () => {
  const { showPerfOverlay, navigate, currentScreen } = useApp();
  const [sample, setSample] = useState<PerformanceSample>(
    performanceService.getLatestSample()
  );

  useEffect(() => {
    if (!showPerfOverlay) return;
    const unsub = performanceService.subscribe(setSample);
    return () => unsub();
  }, [showPerfOverlay]);

  if (!showPerfOverlay) return null;

  const dotColor =
    sample.fps >= 50 ? '#4ade80' : sample.fps >= 35 ? '#fbbf24' : '#f87171';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => {
        if (currentScreen !== 'PerformanceMonitor') {
          navigate('PerformanceMonitor');
        }
      }}
      style={styles.pill}
    >
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={styles.text}>
        {sample.fps} FPS • {sample.cpuPercent}% CPU • {sample.ramMb} MB
      </Text>
      <Ionicons name="speedometer-outline" size={13} color="#d9f99d" />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(24, 34, 17, 0.9)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#7f9c5d',
    zIndex: 9998,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 8,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  text: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#ffffff',
    fontFamily: 'monospace',
  },
});
