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
import { useRouter, Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { COLORS, getThemedColors } from '@/constants/colors';
import { Plus, Edit, Trash2, Eye, Settings } from 'lucide-react-native';
import { loadArticlesFromStorage, deleteArticle } from '@/utils/localStorage';
import { refreshArticlesCache } from '@/utils/articles';

interface Article {
  id: string;
  title: string;
  authorName?: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AdminManagementScreen() {
  // Block access in production builds.
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const themedColors = getThemedColors();
  
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadArticles();
  }, []);

  const loadArticles = async () => {
    try {
      const loadedArticles = await loadArticlesFromStorage();
      setArticles(loadedArticles);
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
    await refreshArticlesCache();
    setRefreshing(false);
  };

  const createNewArticle = () => {
    router.push('/admin-editor');
  };

  const editArticle = (articleId: string) => {
    router.push(`/admin-editor?articleId=${articleId}`);
  };

  const viewArticle = (articleId: string) => {
    // Fallback to admin-editor for now since articles route isn't implemented
    router.push(`/admin-editor?articleId=${articleId}`);
  };

  const handleDeleteArticle = async (articleId: string, title: string) => {
    Alert.alert(
      'Delete Article',
      `Are you sure you want to delete "${title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteArticle(articleId);
              await refreshArticlesCache();
              await loadArticles(); // Reload the list
              Alert.alert('Success', 'Article deleted successfully');
            } catch (error) {
              console.error('Error deleting article:', error);
              Alert.alert('Error', 'Failed to delete article');
            }
          },
        },
      ]
    );
  };

  const togglePublishStatus = async (article: Article) => {
    try {
      // This would require updating the article in storage
      // For now, just show an alert
      Alert.alert(
        'Publish Status',
        `Article is currently ${article.published ? 'published' : 'draft'}. Use the editor to change this.`
      );
    } catch (error) {
      console.error('Error toggling publish status:', error);
      Alert.alert('Error', 'Failed to update publish status');
    }
  };

  const renderArticleItem = ({ item }: { item: Article }) => (
    <View style={[styles.articleItem, { backgroundColor: COLORS.cardBackground }]}>
      <View style={styles.articleInfo}>
        <Text style={[styles.articleTitle, { color: COLORS.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        
        {item.authorName && (
          <Text style={[styles.articleAuthor, { color: COLORS.textSecondary }]}>
            By {item.authorName}
          </Text>
        )}
        
        <Text style={[styles.articleDate, { color: COLORS.textSecondary }]}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
        
        <View style={styles.articleStatus}>
          <View style={[
            styles.statusBadge, 
            { 
              backgroundColor: item.published 
                ? themedColors.themeLight 
                : COLORS.border 
            }
          ]}>
            <Text style={[
              styles.statusText, 
              { 
                color: item.published 
                  ? themedColors.themeDark 
                  : COLORS.textSecondary 
              }
            ]}>
              {item.published ? 'Published' : 'Draft'}
            </Text>
          </View>
        </View>
      </View>
      
      <View style={styles.articleActions}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: themedColors.themeLight }]}
          onPress={() => viewArticle(item.id)}
        >
          <Eye size={16} color={themedColors.themeDark} />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: themedColors.themeLight }]}
          onPress={() => editArticle(item.id)}
        >
          <Edit size={16} color={themedColors.themeDark} />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: COLORS.error || '#ef4444' }]}
          onPress={() => handleDeleteArticle(item.id, item.title)}
        >
          <Trash2 size={16} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <>
      <Stack.Screen 
        options={{ 
          title: 'Article Management',
          headerRight: () => (
            <TouchableOpacity onPress={createNewArticle} style={styles.headerButton}>
              <Plus size={24} color={COLORS.primary} />
            </TouchableOpacity>
          ),
        }} 
      />
      
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: COLORS.text }]}>
            Manage Articles
          </Text>
          <Text style={[styles.subtitle, { color: COLORS.textSecondary }]}>
            {articles.length} article{articles.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: COLORS.textSecondary }]}>
              Loading articles...
            </Text>
          </View>
        ) : articles.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyTitle, { color: COLORS.text }]}>
              No Articles Yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: COLORS.textSecondary }]}>
              Create your first article to get started
            </Text>
            <TouchableOpacity
              style={[styles.createButton, { backgroundColor: COLORS.primary }]}
              onPress={createNewArticle}
            >
              <Plus size={20} color={COLORS.white} />
              <Text style={styles.createButtonText}>Create Article</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={articles}
            renderItem={renderArticleItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }
          />
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerButton: {
    padding: 8,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  listContainer: {
    padding: 20,
  },
  articleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  articleInfo: {
    flex: 1,
    marginRight: 16,
  },
  articleTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 20,
  },
  articleAuthor: {
    fontSize: 14,
    marginBottom: 2,
  },
  articleDate: {
    fontSize: 12,
    marginBottom: 8,
  },
  articleStatus: {
    flexDirection: 'row',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  articleActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  createButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
