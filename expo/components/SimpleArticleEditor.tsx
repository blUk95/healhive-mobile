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
import { SafeAreaView } from 'react-native-safe-area-context';
import { StorageService } from '../utils/storage';
import { validateArticle } from '../utils/validation';
import { ImageService } from '../utils/images';
import { Article } from '../utils/articles';
import { COLORS, getThemedColors } from '@/constants/colors';
import { ArrowLeft, Image as ImageIcon, Save } from 'lucide-react-native';

interface SimpleArticleEditorProps {
  onSave?: (article: Article) => void;
  onCancel?: () => void;
  initialArticle?: Article | null;
}

export const SimpleArticleEditor: React.FC<SimpleArticleEditorProps> = ({ 
  onSave, 
  onCancel, 
  initialArticle 
}) => {
  const themedColors = getThemedColors();
  const [title, setTitle] = useState(initialArticle?.title || '');
  const [content, setContent] = useState(
    initialArticle?.content?.[0]?.type === 'paragraph' 
      ? initialArticle.content[0].text 
      : ''
  );
  const [authorName, setAuthorName] = useState(initialArticle?.authorName || '');
  const [blurb, setBlurb] = useState(initialArticle?.blurb || '');
  const [imageUrl, setImageUrl] = useState(initialArticle?.imageUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(!!initialArticle);
  
  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Error', 'Title and content are required');
      return;
    }

    setIsSaving(true);
    
    try {
      const articleData = {
        title: title.trim(),
        content: [
          {
            type: 'paragraph' as const,
            text: content.trim()
          }
        ],
        authorName: authorName.trim() || undefined,
        blurb: blurb.trim() || undefined,
        imageUrl: imageUrl.trim() || undefined,
        published: false,
      };

      // Validate article
      const validation = validateArticle(articleData);
      if (!validation.success) {
        Alert.alert('Validation Error', validation.error.message);
        return;
      }

      let savedArticle: Article;
      
      if (isEditing && initialArticle) {
        // Update existing article
        savedArticle = await StorageService.updateArticle(initialArticle.id, articleData);
      } else {
        // Create new article
        savedArticle = await StorageService.addArticle(articleData);
      }
      
      Alert.alert('Success', `Article ${isEditing ? 'updated' : 'saved'} successfully`);
      onSave?.(savedArticle);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save article');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePickImage = async () => {
    try {
      const imageUri = await ImageService.pickImage();
      if (imageUri) {
        setImageUrl(imageUri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: COLORS.border }]}>
          <TouchableOpacity onPress={onCancel} style={styles.backButton}>
            <ArrowLeft size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: COLORS.text }]}>
            {isEditing ? 'Edit Article' : 'New Article'}
          </Text>
          <TouchableOpacity 
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            <Save size={20} color={isSaving ? COLORS.textSecondary : COLORS.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Title Input */}
          <View style={[styles.inputContainer, { backgroundColor: COLORS.cardBackground }]}>
            <TextInput
              value={title}
              onChangeText={setTitle}
              style={[styles.titleInput, { color: COLORS.text }]}
              placeholder="Article Title"
              placeholderTextColor={COLORS.textSecondary}
              maxLength={100}
            />
          </View>
          
          {/* Author Input */}
          <View style={[styles.inputContainer, { backgroundColor: COLORS.cardBackground }]}>
            <TextInput
              value={authorName}
              onChangeText={setAuthorName}
              style={[styles.authorInput, { color: COLORS.text }]}
              placeholder="Author Name (optional)"
              placeholderTextColor={COLORS.textSecondary}
              maxLength={50}
            />
          </View>

          {/* Blurb Input */}
          <View style={[styles.inputContainer, { backgroundColor: COLORS.cardBackground }]}>
            <TextInput
              value={blurb}
              onChangeText={setBlurb}
              style={[styles.blurbInput, { color: COLORS.text }]}
              placeholder="Brief description (optional)"
              placeholderTextColor={COLORS.textSecondary}
              maxLength={200}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Image Section */}
          <View style={[styles.inputContainer, { backgroundColor: COLORS.cardBackground }]}>
            <View style={styles.imageSection}>
              <Text style={[styles.sectionLabel, { color: COLORS.text }]}>Cover Image</Text>
              <TouchableOpacity 
                style={[styles.imageButton, { borderColor: COLORS.border }]}
                onPress={handlePickImage}
              >
                <ImageIcon size={20} color={COLORS.textSecondary} />
                <Text style={[styles.imageButtonText, { color: COLORS.textSecondary }]}>
                  {imageUrl ? 'Change Image' : 'Add Image'}
                </Text>
              </TouchableOpacity>
            </View>
            {imageUrl && (
              <Text style={[styles.imageUrl, { color: COLORS.textSecondary }]} numberOfLines={1}>
                {imageUrl}
              </Text>
            )}
          </View>
          
          {/* Content Input */}
          <View style={[styles.inputContainer, { backgroundColor: COLORS.cardBackground }]}>
            <Text style={[styles.sectionLabel, { color: COLORS.text }]}>Content</Text>
            <TextInput
              value={content}
              onChangeText={setContent}
              style={[styles.contentInput, { color: COLORS.text }]}
              placeholder="Write your article here..."
              placeholderTextColor={COLORS.textSecondary}
              multiline
              numberOfLines={15}
              textAlignVertical="top"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardAvoidingView: {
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  saveButton: {
    padding: 4,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  inputContainer: {
    borderRadius: 12,
    marginBottom: 16,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  titleInput: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 0,
  },
  authorInput: {
    fontSize: 16,
    padding: 0,
  },
  blurbInput: {
    fontSize: 16,
    lineHeight: 24,
    padding: 0,
    textAlignVertical: 'top',
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  imageSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  imageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
    gap: 8,
  },
  imageButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  imageUrl: {
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
  },
  contentInput: {
    fontSize: 16,
    lineHeight: 24,
    padding: 0,
    textAlignVertical: 'top',
    minHeight: 200,
  },
});
