/**
 * ============================================================================
 * [SPRINT 11 - TASK 01: MONITOR PERFORMANCE & BASELINE]
 * Halaman Diagnostik Performa Traverse untuk memantau FPS, CPU, RAM secara
 * real-time, melihat info perangkat, dan mencatat baseline performa.
 * ============================================================================
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { performanceService } from '../../services/performanceService';
import { PerformanceBaseline, PerformanceSample } from '../../types/apiTypes';
import { colors } from '../../theme/colors';

const getFpsStatus = (fps: number): { label: string; color: string; bg: string } => {
  if (fps >= 50) return { label: 'Lancar', color: '#15803d', bg: '#dcfce7' };
  if (fps >= 35) return { label: 'Sedang', color: '#b45309', bg: '#fef3c7' };
  return { label: 'Padat', color: '#b91c1c', bg: '#fee2e2' };
};

export const PerformanceMonitorScreen: React.FC = () => {
  const { goBack, currentScreen, showPerfOverlay, setShowPerfOverlay } = useApp();

  const hardwareInfo = useMemo(() => performanceService.getDeviceHardwareInfo(), []);

  const [sample, setSample] = useState<PerformanceSample>(
    performanceService.getLatestSample()
  );
  const [fpsHistory, setFpsHistory] = useState<number[]>([
    performanceService.getLatestSample().fps,
  ]);
  const [baseline, setBaseline] = useState<PerformanceBaseline | null>(null);
  const [baselineHistory, setBaselineHistory] = useState<PerformanceBaseline[]>([]);
  const [noteInput, setNoteInput] = useState<string>('Pengukuran awal Beranda');
  const [isBenchmarking, setIsBenchmarking] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const unsub = performanceService.subscribe((next) => {
      setSample(next);
      setFpsHistory((prev) => [...prev.slice(-17), next.fps]);
    });

    performanceService.loadBaseline().then(setBaseline);
    performanceService.loadBaselineHistory().then(setBaselineHistory);

    return () => unsub();
  }, []);

  const handleRecordBaseline = async () => {
    const recorded = await performanceService.saveBaseline(
      currentScreen,
      'Snapshot Baseline',
      noteInput
    );
    setBaseline(recorded);
    const updatedHistory = await performanceService.loadBaselineHistory();
    setBaselineHistory(updatedHistory);
    setFeedback(
      `Snapshot tersimpan: ${recorded.fps} FPS • CPU ${recorded.cpuPercent}% • RAM ${recorded.ramMb} MB`
    );
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleRunBenchmark = async () => {
    setIsBenchmarking(true);
    try {
      await performanceService.runUiBenchmark(1100);
    } finally {
      setIsBenchmarking(false);
    }
  };

  const handleClearBaselines = async () => {
    await performanceService.clearBaselines();
    setBaseline(null);
    setBaselineHistory([]);
    setFeedback('Riwayat snapshot berhasil dibersihkan.');
    setTimeout(() => setFeedback(null), 3000);
  };

  const fpsStatus = getFpsStatus(sample.fps);
  const fpsDelta = baseline ? sample.fps - baseline.fps : 0;
  const cpuDelta = baseline ? sample.cpuPercent - baseline.cpuPercent : 0;
  const ramDelta = baseline
    ? Math.round((sample.ramMb - baseline.ramMb) * 10) / 10
    : 0;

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
        {/* Header */}
        <View style={styles.topBanner}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={goBack}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={26} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.bannerTextWrap}>
            <Text style={styles.bannerTitle}>Diagnostik Performa</Text>
            <Text style={styles.bannerSubtitle}>
              Kesehatan perangkat, FPS, CPU, & penggunaan memori
            </Text>
          </View>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>AKTIF</Text>
          </View>
        </View>

        {/* Info Perangkat Nyata */}
        <View style={styles.deviceStrip}>
          <View style={styles.deviceItem}>
            <Ionicons name="phone-portrait-outline" size={15} color="#3d5a27" />
            <Text style={styles.deviceText} numberOfLines={1}>
              {hardwareInfo.deviceLabel} • {hardwareInfo.osLabel}
            </Text>
          </View>
          <Text style={styles.deviceMeta}>
            RAM Sistem: {hardwareInfo.totalRamLabel} • {hardwareInfo.cpuCoresLabel}
          </Text>
        </View>

        {/* Live Telemetry Cards */}
        <View style={styles.metricsGrid}>
          {/* FPS Card */}
          <View style={styles.metricCard}>
            <View style={styles.metricTop}>
              <Ionicons name="speedometer-outline" size={18} color="#3d5a27" />
              <View style={[styles.statusPill, { backgroundColor: fpsStatus.bg }]}>
                <Text style={[styles.statusPillText, { color: fpsStatus.color }]}>
                  {fpsStatus.label}
                </Text>
              </View>
            </View>
            <Text style={styles.metricValue}>{sample.fps}</Text>
            <Text style={styles.metricLabel}>FPS</Text>
            <Text style={styles.metricSub}>
              Frame {sample.avgFrameTimeMs} ms
            </Text>
          </View>

          {/* CPU Card */}
          <View style={styles.metricCard}>
            <View style={styles.metricTop}>
              <Ionicons name="hardware-chip-outline" size={18} color="#1d4ed8" />
              <Text style={styles.metricMetaTag}>JS Thread</Text>
            </View>
            <Text style={styles.metricValue}>{sample.cpuPercent}%</Text>
            <Text style={styles.metricLabel}>CPU</Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${sample.cpuPercent}%`,
                    backgroundColor:
                      sample.cpuPercent > 65
                        ? '#dc2626'
                        : sample.cpuPercent > 40
                        ? '#d97706'
                        : '#3b82f6',
                  },
                ]}
              />
            </View>
            <Text style={styles.metricSub}>Lag {sample.jsLagMs} ms</Text>
          </View>

          {/* RAM Card */}
          <View style={styles.metricCard}>
            <View style={styles.metricTop}>
              <Ionicons name="server-outline" size={18} color="#7c3aed" />
              <Text style={styles.metricMetaTag}>
                {sample.ramSource === 'js_heap' ? 'Heap' : 'App RAM'}
              </Text>
            </View>
            <Text style={styles.metricValue}>{sample.ramMb}</Text>
            <Text style={styles.metricLabel}>MB Memori</Text>
            <Text style={styles.metricSub}>
              Batas {sample.ramTotalMb} MB
            </Text>
          </View>
        </View>

        {/* Live FPS Bar History */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Stabilitas Frame Rate</Text>
            <Text style={styles.timeStampText}>Terakhir: {sample.timestamp}</Text>
          </View>

          <View style={styles.chartBox}>
            {fpsHistory.map((val, idx) => {
              const barColor =
                val >= 50 ? '#3d6b24' : val >= 35 ? '#d97706' : '#dc2626';
              const heightPct = Math.max(12, Math.min(100, Math.round((val / 60) * 100)));
              return (
                <View key={idx} style={styles.chartBarCol}>
                  <View
                    style={[
                      styles.chartBar,
                      { height: `${heightPct}%`, backgroundColor: barColor },
                    ]}
                  />
                </View>
              );
            })}
          </View>
          <View style={styles.chartLegendRow}>
            <Text style={styles.chartLegendText}>Target optimal: 55–60 FPS</Text>
            <Text style={styles.chartLegendText}>
              Frame drop: {sample.droppedFrames}
            </Text>
          </View>
        </View>

        {/* Pencatatan Baseline */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Snapshot & Baseline Performa</Text>
          <Text style={styles.cardDesc}>
            Catat kondisi FPS, CPU, dan memori saat ini sebagai data acuan untuk memantau perubahan performa aplikasi.
          </Text>

          <Text style={styles.inputLabel}>Label / Catatan Pengukuran</Text>
          <TextInput
            style={styles.input}
            value={noteInput}
            onChangeText={setNoteInput}
            placeholder="Contoh: Kondisi awal Beranda"
            placeholderTextColor="#94a3b8"
          />

          <View style={styles.btnRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleRecordBaseline}
              style={styles.primaryBtn}
            >
              <Ionicons name="bookmark-outline" size={17} color="#ffffff" />
              <Text style={styles.primaryBtnText}>Simpan Baseline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleRunBenchmark}
              disabled={isBenchmarking}
              style={styles.secondaryBtn}
            >
              {isBenchmarking ? (
                <ActivityIndicator size="small" color="#586d42" />
              ) : (
                <>
                  <Ionicons name="pulse-outline" size={17} color="#586d42" />
                  <Text style={styles.secondaryBtnText}>Cek Respons UI</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {feedback && (
            <View style={styles.feedbackBox}>
              <Text style={styles.feedbackText}>{feedback}</Text>
            </View>
          )}

          <View style={styles.overlayToggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.overlayTitle}>Tampilkan Monitor Ringkas</Text>
              <Text style={styles.overlaySub}>
                Pantau FPS, CPU, dan RAM secara langsung saat berpindah halaman
              </Text>
            </View>
            <Switch
              value={showPerfOverlay}
              onValueChange={setShowPerfOverlay}
              trackColor={{ false: '#cbd5e1', true: '#7f9c5d' }}
              thumbColor={showPerfOverlay ? '#3b5228' : '#f8fafc'}
            />
          </View>
        </View>

        {/* Perbandingan Baseline vs Kondisi Real-Time */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Perbandingan Performa</Text>
            {baseline && (
              <Text style={styles.timeStampText}>Acuan {baseline.recordedAt}</Text>
            )}
          </View>

          {!baseline ? (
            <View style={styles.emptyBox}>
              <Ionicons name="analytics-outline" size={28} color="#7d995e" />
              <Text style={styles.emptyText}>
                Belum ada snapshot baseline tersimpan. Tekan "Simpan Baseline" untuk mencatat kondisi acuan.
              </Text>
            </View>
          ) : (
            <View style={styles.compareRow}>
              <View style={styles.compareCol}>
                <Text style={styles.compareHeader}>SNAPSHOT ACUAN</Text>
                <Text style={styles.compareBig}>{baseline.fps} FPS</Text>
                <Text style={styles.compareSub}>
                  CPU {baseline.cpuPercent}% • RAM {baseline.ramMb} MB
                </Text>
                {baseline.note && (
                  <Text style={styles.compareNote} numberOfLines={2}>
                    {baseline.note}
                  </Text>
                )}
              </View>

              <View style={styles.compareArrow}>
                <Ionicons name="arrow-forward" size={18} color="#586d42" />
              </View>

              <View style={[styles.compareCol, styles.compareColLive]}>
                <Text style={styles.compareHeader}>KONDISI REAL-TIME</Text>
                <Text style={[styles.compareBig, { color: '#15803d' }]}>
                  {sample.fps} FPS
                </Text>
                <Text style={styles.compareSub}>
                  CPU {sample.cpuPercent}% • RAM {sample.ramMb} MB
                </Text>
                <Text style={styles.deltaText}>
                  {fpsDelta >= 0 ? `+${fpsDelta}` : fpsDelta} FPS •{' '}
                  {cpuDelta >= 0 ? `+${cpuDelta}` : cpuDelta}% CPU •{' '}
                  {ramDelta >= 0 ? `+${ramDelta}` : ramDelta} MB
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Riwayat Snapshot */}
        {baselineHistory.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>
                Riwayat Snapshot ({baselineHistory.length})
              </Text>
              <TouchableOpacity onPress={handleClearBaselines}>
                <Text style={styles.clearText}>Hapus</Text>
              </TouchableOpacity>
            </View>

            {baselineHistory.map((item) => (
              <View key={item.id} style={styles.historyRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyTitle}>
                    {item.fps} FPS • CPU {item.cpuPercent}% • RAM {item.ramMb} MB
                  </Text>
                  <Text style={styles.historySub}>
                    {item.recordedAt}
                    {item.note ? ` • ${item.note}` : ''}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 50 }} />
      </ScrollView>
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
    marginBottom: 12,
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
    fontSize: 11.5,
    color: '#e6f3d8',
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#223118',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#4ade80',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
  deviceStrip: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#dce6ca',
  },
  deviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deviceText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primaryDark,
    flex: 1,
  },
  deviceMeta: {
    fontSize: 11,
    color: '#5a6b48',
    marginTop: 3,
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#fbfce8',
    borderRadius: 18,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  metricTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusPillText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  metricMetaTag: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#5a6b48',
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4e603c',
    marginBottom: 4,
  },
  metricSub: {
    fontSize: 10,
    color: '#657754',
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  card: {
    backgroundColor: '#fbfce8',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  timeStampText: {
    fontSize: 11,
    color: '#657754',
    fontWeight: '600',
  },
  cardDesc: {
    fontSize: 12,
    color: '#5a6b48',
    lineHeight: 17,
    marginTop: 4,
    marginBottom: 10,
  },
  chartBox: {
    height: 76,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#dce6ca',
  },
  chartBarCol: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  chartBar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 6,
  },
  chartLegendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  chartLegendText: {
    fontSize: 11,
    color: '#5a6b48',
    fontWeight: '600',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4e603c',
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d7e2c5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.primaryDark,
    marginBottom: 10,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#586d42',
    borderRadius: 12,
    paddingVertical: 11,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#586d42',
    borderRadius: 12,
    paddingVertical: 11,
  },
  secondaryBtnText: {
    color: '#586d42',
    fontSize: 12.5,
    fontWeight: '700',
  },
  feedbackBox: {
    marginTop: 10,
    backgroundColor: '#e6f3d8',
    borderRadius: 10,
    padding: 9,
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#283818',
    textAlign: 'center',
  },
  overlayToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5ecd9',
  },
  overlayTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  overlaySub: {
    fontSize: 11,
    color: '#5a6b48',
    marginTop: 2,
  },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#dce6ca',
  },
  emptyText: {
    fontSize: 12,
    color: '#5a6b48',
    textAlign: 'center',
    lineHeight: 17,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compareCol: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#dce6ca',
  },
  compareColLive: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  compareArrow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#5a6b48',
    marginBottom: 4,
  },
  compareBig: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  compareSub: {
    fontSize: 11,
    color: '#4e603c',
    fontWeight: '600',
    marginTop: 3,
  },
  compareNote: {
    fontSize: 10.5,
    color: '#64748b',
    marginTop: 4,
    fontStyle: 'italic',
  },
  deltaText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#15803d',
    marginTop: 4,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#d32f2f',
  },
  historyRow: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2ead4',
    marginBottom: 8,
  },
  historyTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  historySub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
});
