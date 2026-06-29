import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Redirect } from 'expo-router';
import { X, Play, Wifi, WifiOff, CheckCircle, XCircle, Clock, Zap, TestTube } from 'lucide-react-native';
import { COLORS } from '@/constants/colors';
import { TRACKS } from '@/constants/backgroundAudio';
import { meditationStreaming } from '@/utils/meditationStreamingService';
import { logger } from '@/utils/logger';
import { runAcceptanceTests, runSmokeTest, type TestResult } from '@/utils/audioAcceptanceTests';

interface ConnectivityResult {
  trackId: string;
  title: string;
  status: 'pending' | 'success' | 'error' | 'testing';
  statusCode?: number;
  eTag?: string;
  contentLength?: number;
  responseTime?: number;
  url?: string;
}

export default function ConnectivityTestScreen() {
  // Developer-only test harness. Block in production builds.
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  const [results, setResults] = useState<ConnectivityResult[]>(
    TRACKS.map(track => ({
      trackId: track.id,
      title: track.title,
      status: 'pending'
    }))
  );
  const [isTestingAll, setIsTestingAll] = useState(false);
  const [testStartTime, setTestStartTime] = useState<number | null>(null);
  
  // Acceptance tests state
  const [acceptanceResults, setAcceptanceResults] = useState<TestResult[] | null>(null);
  const [isRunningAcceptance, setIsRunningAcceptance] = useState(false);
  const [acceptanceSummary, setAcceptanceSummary] = useState<string | null>(null);

  const runSingleTest = async (trackId: string) => {
    setResults(prev => prev.map(r => 
      r.trackId === trackId 
        ? { ...r, status: 'testing' }
        : r
    ));

    const startTime = Date.now();
    
    try {
      const result = await meditationStreaming.testConnectivity(trackId);
      const responseTime = Date.now() - startTime;
      
      setResults(prev => prev.map(r => 
        r.trackId === trackId 
          ? { 
              ...r, 
              status: result.success ? 'success' : 'error',
              statusCode: result.statusCode,
              eTag: result.eTag,
              contentLength: result.contentLength,
              responseTime,
              url: result.url
            }
          : r
      ));
    } catch (error) {
      const responseTime = Date.now() - startTime;
      setResults(prev => prev.map(r => 
        r.trackId === trackId 
          ? { ...r, status: 'error', responseTime }
          : r
      ));
      logger.error(`Connectivity test failed for ${trackId}:`, error as any);
    }
  };

  const runAllTests = async () => {
    setIsTestingAll(true);
    setTestStartTime(Date.now());
    
    // Reset all to pending
    setResults(prev => prev.map(r => ({ ...r, status: 'pending' as const })));
    
    logger.info('🧪 Starting connectivity test for all tracks...');
    
    // Test all tracks in parallel
    const promises = TRACKS.map(track => runSingleTest(track.id));
    
    try {
      await Promise.all(promises);
      const totalTime = Date.now() - (testStartTime || Date.now());
      logger.info(`✅ Connectivity test completed in ${totalTime}ms`);
    } catch (error) {
      logger.error('❌ Some connectivity tests failed:', error as any);
    } finally {
      setIsTestingAll(false);
    }
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  const formatTime = (ms?: number) => {
    if (!ms) return '—';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const getStatusIcon = (status: ConnectivityResult['status']) => {
    switch (status) {
      case 'success': return <CheckCircle size={20} color="#10B981" />;
      case 'error': return <XCircle size={20} color="#EF4444" />;
      case 'testing': return <Clock size={20} color="#F59E0B" />;
      default: return <WifiOff size={20} color="#6B7280" />;
    }
  };

  const getStatusColor = (status: ConnectivityResult['status']) => {
    switch (status) {
      case 'success': return '#10B981';
      case 'error': return '#EF4444';
      case 'testing': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const showDetails = (result: ConnectivityResult) => {
    const details = [
      `Track: ${result.title}`,
      `Status: ${result.status}`,
      result.statusCode ? `HTTP: ${result.statusCode}` : null,
      result.responseTime ? `Time: ${formatTime(result.responseTime)}` : null,
      result.contentLength ? `Size: ${formatBytes(result.contentLength)}` : null,
      result.eTag ? `ETag: ${result.eTag.substring(0, 12)}...` : null,
      result.url ? `URL: ${result.url}` : null,
      `Device: ${Platform.OS} ${Platform.Version}`
    ].filter(Boolean).join('\n');

    Alert.alert(`${result.title} Details`, details);
  };

  const runFullAcceptanceTests = async () => {
    setIsRunningAcceptance(true);
    setAcceptanceResults(null);
    setAcceptanceSummary(null);
    
    logger.info('🧪 Starting full acceptance test suite...');
    
    try {
      const suite = await runAcceptanceTests();
      setAcceptanceResults(suite.results);
      setAcceptanceSummary(suite.summary);
      
      logger.info(`✅ Acceptance tests completed: ${suite.summary}`);
      
      if (suite.failed === 0) {
        Alert.alert('✅ All Tests Passed!', suite.summary);
      } else {
        Alert.alert('⚠️ Some Tests Failed', suite.summary);
      }
    } catch (error) {
      logger.error('❌ Acceptance test suite failed:', error as any);
      Alert.alert('Error', 'Failed to run acceptance tests');
    } finally {
      setIsRunningAcceptance(false);
    }
  };

  const runQuickSmokeTest = async () => {
    setIsRunningAcceptance(true);
    setAcceptanceResults(null);
    setAcceptanceSummary(null);
    
    logger.info('⚡ Starting quick smoke test...');
    
    try {
      const suite = await runSmokeTest();
      setAcceptanceResults(suite.results);
      setAcceptanceSummary(suite.summary + ' (smoke test)');
      
      logger.info(`✅ Smoke test completed: ${suite.summary}`);
      
      if (suite.failed === 0) {
        Alert.alert('✅ Smoke Test Passed!', suite.summary);
      }
    } catch (error) {
      logger.error('❌ Smoke test failed:', error as any);
      Alert.alert('Error', 'Failed to run smoke test');
    } finally {
      setIsRunningAcceptance(false);
    }
  };

  const showTestDetails = (test: TestResult) => {
    const details = [
      `Status: ${test.passed ? '✅ PASSED' : '❌ FAILED'}`,
      `Message: ${test.message}`,
      test.details ? `\nDetails:\n${JSON.stringify(test.details, null, 2)}` : null,
    ].filter(Boolean).join('\n');

    Alert.alert(test.testName, details);
  };

  const successCount = results.filter(r => r.status === 'success').length;
  const errorCount = results.filter(r => r.status === 'error').length;
  const testingCount = results.filter(r => r.status === 'testing').length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <X size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.title}>Connectivity Test</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Acceptance Tests Section */}
      <View style={styles.summaryCard}>
        <Text style={styles.sectionTitle}>🧪 Acceptance Tests</Text>
        <Text style={styles.sectionSubtitle}>
          Comprehensive validation of streaming audio system
        </Text>
        
        <View style={styles.acceptanceButtonRow}>
          <TouchableOpacity
            style={[styles.acceptanceButton, isRunningAcceptance && styles.acceptanceButtonDisabled]}
            onPress={runFullAcceptanceTests}
            disabled={isRunningAcceptance}
            activeOpacity={0.8}
          >
            <TestTube size={18} color={COLORS.white} />
            <Text style={styles.acceptanceButtonText}>
              {isRunningAcceptance ? 'Running...' : 'Full Suite'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.acceptanceButtonSecondary, isRunningAcceptance && styles.acceptanceButtonDisabled]}
            onPress={runQuickSmokeTest}
            disabled={isRunningAcceptance}
            activeOpacity={0.8}
          >
            <Zap size={18} color={COLORS.primary} />
            <Text style={styles.acceptanceButtonSecondaryText}>
              Quick Test
            </Text>
          </TouchableOpacity>
        </View>

        {acceptanceSummary && (
          <View style={styles.acceptanceSummary}>
            <Text style={styles.acceptanceSummaryText}>{acceptanceSummary}</Text>
          </View>
        )}
      </View>

      {/* Acceptance Test Results */}
      {acceptanceResults && acceptanceResults.length > 0 && (
        <View style={styles.summaryCard}>
          <Text style={styles.sectionTitle}>Test Results</Text>
          <ScrollView style={styles.acceptanceResultsList} nestedScrollEnabled>
            {acceptanceResults.map((test, index) => (
              <TouchableOpacity
                key={index}
                style={styles.acceptanceResultCard}
                onPress={() => showTestDetails(test)}
                activeOpacity={0.7}
              >
                <View style={styles.acceptanceResultHeader}>
                  <Text style={styles.acceptanceResultIcon}>
                    {test.passed ? '✅' : '❌'}
                  </Text>
                  <Text style={styles.acceptanceResultName}>{test.testName}</Text>
                </View>
                <Text style={styles.acceptanceResultMessage}>{test.message}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Track Connectivity Tests */}
      <View style={styles.summaryCard}>
        <Text style={styles.sectionTitle}>📡 Track Connectivity</Text>
        <Text style={styles.sectionSubtitle}>
          Individual track availability tests
        </Text>
        
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{successCount}</Text>
            <Text style={styles.summaryLabel}>✅ Pass</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{errorCount}</Text>
            <Text style={styles.summaryLabel}>❌ Fail</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{testingCount}</Text>
            <Text style={styles.summaryLabel}>🔄 Testing</Text>
          </View>
        </View>
        
        <TouchableOpacity
          style={[styles.testAllButton, isTestingAll && styles.testAllButtonDisabled]}
          onPress={runAllTests}
          disabled={isTestingAll}
          activeOpacity={0.8}
        >
          <Wifi size={20} color={COLORS.white} />
          <Text style={styles.testAllButtonText}>
            {isTestingAll ? 'Testing All Tracks...' : 'Test All Tracks'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Results List */}
      <ScrollView style={styles.resultsList} showsVerticalScrollIndicator={false}>
        {results.map((result) => (
          <View key={result.trackId} style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View style={styles.resultInfo}>
                <Text style={styles.resultTitle}>{result.title}</Text>
                <Text style={styles.resultTrackId}>{result.trackId}</Text>
              </View>
              
              <View style={styles.resultActions}>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(result.status) }]}>
                  {getStatusIcon(result.status)}
                  <Text style={styles.statusText}>
                    {result.status.toUpperCase()}
                  </Text>
                </View>
                
                <TouchableOpacity
                  style={styles.testButton}
                  onPress={() => runSingleTest(result.trackId)}
                  disabled={result.status === 'testing'}
                  activeOpacity={0.7}
                >
                  <Play size={16} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Details */}
            {(result.statusCode || result.responseTime) && (
              <TouchableOpacity 
                style={styles.resultDetails}
                onPress={() => showDetails(result)}
                activeOpacity={0.7}
              >
                <Text style={styles.detailText}>
                  {result.statusCode && `${result.statusCode} • `}
                  {result.responseTime && `${formatTime(result.responseTime)} • `}
                  {result.contentLength && formatBytes(result.contentLength)}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Info Footer */}
      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          Tests HTTP HEAD requests to {Platform.select({ ios: 'iOS', android: 'Android' })} • 
          Environment: {__DEV__ ? 'Development' : 'Production'}
        </Text>
        <Text style={styles.baseUrl}>
          {process.env.EXPO_PUBLIC_AUDIO_BASE_URL || 'https://audio.healhiveapp.com'}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 10,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  summaryCard: {
    backgroundColor: COLORS.cardBackground,
    margin: 20,
    marginBottom: 12,
    padding: 20,
    borderRadius: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  acceptanceButtonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  acceptanceButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 10,
  },
  acceptanceButtonSecondary: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 10,
  },
  acceptanceButtonDisabled: {
    opacity: 0.5,
  },
  acceptanceButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
  acceptanceButtonSecondaryText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  acceptanceSummary: {
    marginTop: 16,
    padding: 12,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  acceptanceSummaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  acceptanceResultsList: {
    maxHeight: 300,
  },
  acceptanceResultCard: {
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  acceptanceResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  acceptanceResultIcon: {
    fontSize: 16,
  },
  acceptanceResultName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  acceptanceResultMessage: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 24,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  testAllButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
  },
  testAllButtonDisabled: {
    opacity: 0.6,
  },
  testAllButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  resultsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  resultCard: {
    backgroundColor: COLORS.cardBackground,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultInfo: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  resultTrackId: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  resultActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '600',
  },
  testButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.background,
  },
  resultDetails: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  infoCard: {
    backgroundColor: COLORS.cardBackground,
    margin: 20,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  infoText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
  },
  baseUrl: {
    fontSize: 10,
    color: COLORS.primary,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
});
