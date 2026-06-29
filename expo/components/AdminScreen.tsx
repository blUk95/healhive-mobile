import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StorageService } from '../utils/storage';
import { AdminUtils } from '../utils/admin';
import { Article } from '../utils/articles';
import { COLORS, getThemedColors } from '@/constants/colors';
import { Plus, Edit, Trash2, Eye, EyeOff, Settings, ArrowLeft } from 'lucide-react-native';

interface AdminScreenProps {
  onEditArticle?: (article: Article) => void;
  onViewArticle?: (article: Article) => void;
  onBack?: () => void;
}

export const AdminScreen: React.FC<AdminScreenProps> = ({ 
  onEditArticle, 
  onViewArticle, 
  onBack 
}) => {
  const themedColors = getThemedColors();
  const [articles, setArticles] = useState<Article[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    checkAdminAccess();
    loadArticles();
  }, []);

  const checkAdminAccess = async () => {
    const adminStatus = await AdminUtils.getAdminStatus();
    setIsAdmin(adminStatus);
    
    if (!adminStatus) {
      Alert.alert(
        'Access Denied',
        'Only administrators can access this page.',
        [{ text: 'OK', onPress: onBack }]
      );
    }
  };

  const loadArticles = async () => {
    try {
      const loadedArticles = await StorageService.loadArticles();
      setArticles(loadedArticles.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    } catch (error) {
      console.error('Error loading articles:', error);
      Alert.alert('Error', 'Failed to load articles');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadArticles();
    setRefreshing(false);
  };

  const createNewArticle = () => {
    onEditArticle?.({
      id: '',
      title: '',
      authorName: '',
      content: [],
      published: false,
      createdAt: '',
      updatedAt: '',
    });
  };

  const editArticle = (article: Article) => {
    onEditArticle?.(article);
  };

  const viewArticle = (article: Article) => {
    onViewArticle?.(article);
  };

  const togglePublishStatus = async (article: Article) => {
    try {
      await StorageService.updateArticle(article.id, {
        published: !article.published
      });
      await loadArticles();
      Alert.alert(
        'Success', 
        `Article ${article.published ? 'unpublished' : 'published'} successfully`
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to update article status');
    }
  };

  const deleteArticle = async (article: Article) => {
    Alert.alert(
      'Delete Article',
      `Are you sure you want to delete "${article.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await StorageService.deleteArticle(article.id);
              await loadArticles();
              Alert.alert('Success', 'Article deleted successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete article');
            }
          },
        },
      ]
    );
  };

  const setupAdmin = async () => {
    const success = await AdminUtils.setupAdmin();
    if (success) {
      setIsAdmin(true);
      Alert.alert('Success', 'Admin access granted');
    } else {
      Alert.alert('Error', 'Failed to set up admin access');
    }
  };

  if (!isAdmin) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
        <View style={styles.accessDenied}>
          <Settings size={64} color={COLORS.textSecondary} />
          <Text style={[styles.accessDeniedText, { color: COLORS.text }]}>
            Admin Access Required
          </Text>
          <Text style={[styles.accessDeniedSubtext, { color: COLORS.textSecondary }]}>
            Only administrators can access this page.
          </Text>
          <TouchableOpacity 
            style={[styles.setupAdminButton, { backgroundColor: COLORS.primary }]}
            onPress={setupAdmin}
          >
            <Text style={[styles.setupAdminButtonText, { color: COLORS.white }]}>
              Set Up Admin Access
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: COLORS.border }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={onBack}
          >
            <ArrowLeft size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: COLORS.text }]}>Article Management</Text>
        </View>
        <TouchableOpacity 
          style={[styles.createButton, { backgroundColor: COLORS.primary }]}
          onPress={createNewArticle}
        >
          <Plus size={20} color={COLORS.white} />
          <Text style={[styles.createButtonText, { color: COLORS.white }]}>New</Text>
        </TouchableOpacity>
      </View>
      
      {/* Articles List */}
      <FlatList
        data={articles}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        renderItem={({ item }) => (
          <View style={[styles.articleItem, { backgroundColor: COLORS.cardBackground }]}>
            <View style={styles.articleInfo}>
              <View style={styles.articleHeader}>
                <Text style={[styles.articleTitle, { color: COLORS.text }]} numberOfLines={2}>
                  {item.title}
                </Text>
                <View style={[
                  styles.statusBadge, 
                  { backgroundColor: item.published ? COLORS.success : COLORS.warning }
                ]}>
                  <Text style={[styles.statusText, { color: COLORS.white }]}>
                    {item.published ? 'Published' : 'Draft'}
                  </Text>
                </View>
              </View>
              
              <Text style={[styles.articleAuthor, { color: COLORS.textSecondary }]}>
                By {item.authorName || 'Unknown'}
              </Text>
              
              <Text style={[styles.articleDate, { color: COLORS.textSecondary }]}>
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
              
              {item.blurb && (
                <Text style={[styles.articleBlurb, { color: COLORS.textSecondary }]} numberOfLines={2}>
                  {item.blurb}
                </Text>
              )}
            </View>
            
            <View style={styles.articleActions}>
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: COLORS.info }]}
                onPress={() => viewArticle(item)}
              >
                <Eye size={16} color={COLORS.white} />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: COLORS.primary }]}
                onPress={() => editArticle(item)}
              >
                <Edit size={16} color={COLORS.white} />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: COLORS.warning }]}
                onPress={() => togglePublishStatus(item)}
              >
                {item.published ? <EyeOff size={16} color={COLORS.white} /> : <Eye size={16} color={COLORS.white} />}
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: COLORS.error }]}
                onPress={() => deleteArticle(item)}
              >
                <Trash2 size={16} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </View>
        )}
        contentContainerStyle={styles.articlesList}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyStateText, { color: COLORS.textSecondary }]}>
              {isLoading ? 'Loading articles...' : 'No articles found.'}
            </Text>
            {!isLoading && (
              <TouchableOpacity 
                style={[styles.createFirstButton, { backgroundColor: COLORS.primary }]}
                onPress={createNewArticle}
              >
                <Text style={[styles.createFirstButtonText, { color: COLORS.white }]}>
                  Create Your First Article
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    padding: 4,
    marginRight: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  createButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  articlesList: {
    padding: 16,
  },
  articleItem: {
    borderRadius: 12,
    marginBottom: 16,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  articleInfo: {
    flex: 1,
  },
  articleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  articleTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  articleAuthor: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  articleDate: {
    fontSize: 12,
    marginBottom: 8,
  },
  articleBlurb: {
    fontSize: 14,
    lineHeight: 20,
  },
  articleActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 6,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  createFirstButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createFirstButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  accessDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  accessDeniedText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  accessDeniedSubtext: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  setupAdminButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  setupAdminButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
