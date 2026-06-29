import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams, Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { COLORS, getThemedColors } from '@/constants/colors';
import { ArrowLeft, Save, Trash2, Plus } from 'lucide-react-native';
import { addArticle, updateArticle, deleteArticle } from '@/utils/localStorage';
import { getArticleById } from '@/utils/articles';
import { refreshArticlesCache } from '@/utils/articles';

interface EditorBlock {
  id: string;
  type: 'paragraph' | 'heading';
  content: string;
  level?: number;
}

export default function AdminEditorScreen() {
  // Block access in production builds.
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const themedColors = getThemedColors();
  const { articleId } = useLocalSearchParams<{ articleId?: string }>();
  
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [blocks, setBlocks] = useState<EditorBlock[]>([
    { id: '1', type: 'paragraph', content: '' }
  ]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (articleId) {
      loadArticle();
    }
  }, [articleId]);

  const loadArticle = async () => {
    if (!articleId) return;
    
    try {
      const article = await getArticleById(articleId);
      if (article) {
        setTitle(article.title);
        setAuthorName(article.authorName || '');
        
        // Convert content blocks to editor blocks
        const editorBlocks: EditorBlock[] = article.content.map((block, index) => {
          if (block.type === 'paragraph') {
            return { id: (index + 1).toString(), type: 'paragraph', content: block.text };
          } else if (block.type === 'heading') {
            return { id: (index + 1).toString(), type: 'heading', content: block.text, level: block.level };
          }
          return { id: (index + 1).toString(), type: 'paragraph', content: '' };
        });
        
        setBlocks(editorBlocks.length > 0 ? editorBlocks : [{ id: '1', type: 'paragraph', content: '' }]);
      }
    } catch (error) {
      console.error('Error loading article:', error);
      Alert.alert('Error', 'Failed to load article');
    }
  };

  const addBlock = (type: 'paragraph' | 'heading') => {
    const newBlock: EditorBlock = {
      id: Date.now().toString(),
      type,
      content: '',
      level: type === 'heading' ? 2 : undefined,
    };
    setBlocks([...blocks, newBlock]);
  };

  const updateBlock = (id: string, updates: Partial<EditorBlock>) => {
    setBlocks(blocks.map(block => 
      block.id === id ? { ...block, ...updates } : block
    ));
  };

  const removeBlock = (id: string) => {
    if (blocks.length > 1) {
      setBlocks(blocks.filter(block => block.id !== id));
    } else {
      Alert.alert('Cannot Remove', 'Article must have at least one content block');
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }

    const hasContent = blocks.some(block => block.content.trim());
    if (!hasContent) {
      Alert.alert('Error', 'Please add some content');
      return;
    }

    setIsLoading(true);
    
    try {
      // Convert editor blocks to content blocks
      const content = blocks
        .filter(block => block.content.trim())
        .map(block => {
          if (block.type === 'paragraph') {
            return { type: 'paragraph' as const, text: block.content.trim() };
          } else if (block.type === 'heading') {
            return { type: 'heading' as const, text: block.content.trim(), level: block.level || 2 };
          }
          return { type: 'paragraph' as const, text: block.content.trim() };
        });

      const articleData = {
        title: title.trim(),
        authorName: authorName.trim() || undefined,
        content,
        published: false,
      };

      if (articleId) {
        await updateArticle(articleId, articleData);
        Alert.alert('Success', 'Article updated successfully');
      } else {
        await addArticle(articleData);
        Alert.alert('Success', 'Article created successfully');
      }

      // Refresh the articles cache
      await refreshArticlesCache();
      
      router.back();
    } catch (error) {
      console.error('Error saving article:', error);
      Alert.alert('Error', 'Failed to save article');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!articleId) return;

    Alert.alert(
      'Delete Article',
      'Are you sure you want to delete this article?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteArticle(articleId);
              await refreshArticlesCache();
              Alert.alert('Success', 'Article deleted successfully');
              router.back();
            } catch (error) {
              console.error('Error deleting article:', error);
              Alert.alert('Error', 'Failed to delete article');
            }
          },
        },
      ]
    );
  };

  const renderBlock = (block: EditorBlock) => {
    return (
      <View key={block.id} style={styles.blockContainer}>
        <View style={styles.blockHeader}>
          <Text style={styles.blockType}>
            {block.type === 'heading' ? 'Heading' : 'Paragraph'}
          </Text>
          {block.type === 'heading' && (
            <Text style={styles.levelText}>Level {block.level}</Text>
          )}
          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => removeBlock(block.id)}
          >
            <Trash2 size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
        
        <TextInput
          value={block.content}
          onChangeText={(text) => updateBlock(block.id, { content: text })}
          style={[
            styles.blockInput,
            block.type === 'heading' && styles.headingInput,
            { 
              backgroundColor: COLORS.cardBackground,
              color: COLORS.text,
              borderColor: COLORS.border
            }
          ]}
          placeholder={block.type === 'heading' ? 'Enter heading...' : 'Enter text...'}
          placeholderTextColor={COLORS.textSecondary}
          multiline
          numberOfLines={block.type === 'heading' ? 2 : 6}
          textAlignVertical="top"
        />
      </View>
    );
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView 
        style={[styles.container, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.title}>
            {articleId ? 'Edit Article' : 'Create Article'}
          </Text>
          <TouchableOpacity
            onPress={handleSave}
            style={[styles.saveButton, isLoading && styles.saveButtonDisabled]}
            disabled={isLoading}
          >
            <Save size={24} color={isLoading ? COLORS.textSecondary : COLORS.white} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            style={[styles.titleInput, { 
              backgroundColor: COLORS.cardBackground,
              color: COLORS.text,
              borderColor: COLORS.border
            }]}
            placeholder="Article Title"
            placeholderTextColor={COLORS.textSecondary}
            maxLength={100}
          />
          
          <TextInput
            value={authorName}
            onChangeText={setAuthorName}
            style={[styles.authorInput, { 
              backgroundColor: COLORS.cardBackground,
              color: COLORS.text,
              borderColor: COLORS.border
            }]}
            placeholder="Author Name (optional)"
            placeholderTextColor={COLORS.textSecondary}
            maxLength={50}
          />

          <View style={styles.blocksContainer}>
            <View style={styles.blocksHeader}>
              <Text style={styles.blocksTitle}>Content</Text>
              <View style={styles.addButtons}>
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: themedColors.themeLight }]}
                  onPress={() => addBlock('paragraph')}
                >
                  <Plus size={16} color={themedColors.themeDark} />
                  <Text style={[styles.addButtonText, { color: themedColors.themeDark }]}>
                    Paragraph
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: themedColors.themeLight }]}
                  onPress={() => addBlock('heading')}
                >
                  <Plus size={16} color={themedColors.themeDark} />
                  <Text style={[styles.addButtonText, { color: themedColors.themeDark }]}>
                    Heading
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            
            {blocks.map(renderBlock)}
          </View>

          {articleId && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDelete}
            >
              <Trash2 size={20} color={COLORS.white} />
              <Text style={styles.deleteButtonText}>Delete Article</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    padding: 8,
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: COLORS.border,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  titleInput: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 16,
  },
  authorInput: {
    fontSize: 16,
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 24,
  },
  blocksContainer: {
    marginBottom: 24,
  },
  blocksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  blocksTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  addButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  blockContainer: {
    marginBottom: 16,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  blockType: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginRight: 8,
  },
  levelText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginRight: 'auto',
  },
  removeButton: {
    padding: 4,
  },
  blockInput: {
    fontSize: 16,
    lineHeight: 24,
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 100,
  },
  headingInput: {
    fontSize: 18,
    fontWeight: '600',
    minHeight: 60,
  },
  deleteButton: {
    backgroundColor: COLORS.error || '#ef4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  deleteButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
