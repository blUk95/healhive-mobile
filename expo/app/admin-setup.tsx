import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Redirect } from 'expo-router';
import { AdminUtils } from '@/utils/admin';
import { TestUtils } from '@/utils/test';
import { COLORS } from '@/constants/colors';
import { ArrowLeft, Settings, TestTube, Database, Trash2, RefreshCw } from 'lucide-react-native';

export default function AdminSetupScreen() {
  // Block access in production builds (synchronous, prevents render flicker
  // before the previous useEffect-based router.replace fired).
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    const adminStatus = await AdminUtils.getAdminStatus();
    setIsAdmin(adminStatus);
  };

  const handleSetupAdmin = async () => {
    setIsLoading(true);
    try {
      const success = await AdminUtils.setupAdmin();
      if (success) {
        setIsAdmin(true);
        Alert.alert('Success', 'Admin access granted! You can now access the admin panel from the Articles tab.');
      } else {
        Alert.alert('Error', 'Failed to set up admin access');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to set up admin access');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveAdmin = async () => {
    Alert.alert(
      'Remove Admin Access',
      'Are you sure you want to remove admin access?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            try {
              await AdminUtils.removeAdmin();
              setIsAdmin(false);
              Alert.alert('Success', 'Admin access removed');
            } catch (error) {
              Alert.alert('Error', 'Failed to remove admin access');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleTestSystem = async () => {
    setIsLoading(true);
    try {
      const success = await TestUtils.testSystem();
      if (success) {
        Alert.alert('Success', 'All system tests passed!');
      } else {
        Alert.alert('Error', 'Some tests failed. Check the console for details.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to run system tests');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSampleArticles = async () => {
    setIsLoading(true);
    try {
      const success = await TestUtils.createSampleArticles();
      if (success) {
        Alert.alert('Success', 'Sample articles created! Check the Articles tab.');
      } else {
        Alert.alert('Error', 'Failed to create sample articles');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to create sample articles');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAllArticles = async () => {
    Alert.alert(
      'Clear All Articles',
      'Are you sure you want to delete all articles? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            try {
              const success = await TestUtils.clearAllArticles();
              if (success) {
                Alert.alert('Success', 'All articles cleared');
              } else {
                Alert.alert('Error', 'Failed to clear articles');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to clear articles');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleGetStats = async () => {
    setIsLoading(true);
    try {
      const stats = await TestUtils.getSystemStats();
      if (stats) {
        Alert.alert(
          'System Stats',
          `Total Articles: ${stats.totalArticles}\n` +
          `Published: ${stats.publishedArticles}\n` +
          `Drafts: ${stats.draftArticles}\n` +
          `Admin Access: ${stats.isAdmin ? 'Yes' : 'No'}`
        );
      } else {
        Alert.alert('Error', 'Failed to get system stats');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to get system stats');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: COLORS.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: COLORS.text }]}>Admin Setup</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Admin Status */}
        <View style={[styles.section, { backgroundColor: COLORS.cardBackground }]}>
          <View style={styles.sectionHeader}>
            <Settings size={24} color={COLORS.primary} />
            <Text style={[styles.sectionTitle, { color: COLORS.text }]}>Admin Access</Text>
          </View>
          
          <Text style={[styles.statusText, { color: COLORS.textSecondary }]}>
            Current Status: {isAdmin ? 'Enabled' : 'Disabled'}
          </Text>
          
          {!isAdmin ? (
            <TouchableOpacity 
              style={[styles.button, { backgroundColor: COLORS.primary }]}
              onPress={handleSetupAdmin}
              disabled={isLoading}
            >
              <Text style={[styles.buttonText, { color: COLORS.white }]}>
                {isLoading ? 'Setting up...' : 'Enable Admin Access'}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[styles.button, { backgroundColor: COLORS.error }]}
              onPress={handleRemoveAdmin}
              disabled={isLoading}
            >
              <Text style={[styles.buttonText, { color: COLORS.white }]}>
                {isLoading ? 'Removing...' : 'Remove Admin Access'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Testing Tools */}
        <View style={[styles.section, { backgroundColor: COLORS.cardBackground }]}>
          <View style={styles.sectionHeader}>
            <TestTube size={24} color={COLORS.primary} />
            <Text style={[styles.sectionTitle, { color: COLORS.text }]}>Testing Tools</Text>
          </View>
          
          <TouchableOpacity 
            style={[styles.button, { backgroundColor: COLORS.info }]}
            onPress={handleTestSystem}
            disabled={isLoading}
          >
            <Text style={[styles.buttonText, { color: COLORS.white }]}>
              {isLoading ? 'Testing...' : 'Test System'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, { backgroundColor: COLORS.success }]}
            onPress={handleCreateSampleArticles}
            disabled={isLoading}
          >
            <Text style={[styles.buttonText, { color: COLORS.white }]}>
              {isLoading ? 'Creating...' : 'Create Sample Articles'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, { backgroundColor: COLORS.warning }]}
            onPress={handleGetStats}
            disabled={isLoading}
          >
            <Text style={[styles.buttonText, { color: COLORS.white }]}>
              {isLoading ? 'Loading...' : 'Get System Stats'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Data Management */}
        <View style={[styles.section, { backgroundColor: COLORS.cardBackground }]}>
          <View style={styles.sectionHeader}>
            <Database size={24} color={COLORS.primary} />
            <Text style={[styles.sectionTitle, { color: COLORS.text }]}>Data Management</Text>
          </View>
          
          <TouchableOpacity 
            style={[styles.button, { backgroundColor: COLORS.error }]}
            onPress={handleClearAllArticles}
            disabled={isLoading}
          >
            <Text style={[styles.buttonText, { color: COLORS.white }]}>
              {isLoading ? 'Clearing...' : 'Clear All Articles'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Instructions */}
        <View style={[styles.section, { backgroundColor: COLORS.cardBackground }]}>
          <Text style={[styles.instructionsTitle, { color: COLORS.text }]}>How to Use</Text>
          <Text style={[styles.instructionsText, { color: COLORS.textSecondary }]}>
            1. Enable admin access to manage articles{'\n'}
            2. Use the admin panel in the Articles tab{'\n'}
            3. Create, edit, and publish articles{'\n'}
            4. Test the system with sample data{'\n'}
            5. Monitor system stats and performance
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  headerRight: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    borderRadius: 12,
    marginBottom: 16,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  statusText: {
    fontSize: 14,
    marginBottom: 16,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  instructionsText: {
    fontSize: 14,
    lineHeight: 20,
  },
});
