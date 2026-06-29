// ============================================================================
// IMAGE SERVICE - Local-First Articles System
// ============================================================================
//
// This file handles image picking and local storage for articles.
//
// ============================================================================

import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

export const ImageService = {
  // Pick image from gallery
  pickImage: async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true,
        aspect: [16, 9],
      });

      if (result.assets && result.assets[0]) {
        return result.assets[0].uri;
      }
      return null;
    } catch (error) {
      console.error('Error picking image:', error);
      return null;
    }
  },

  // Save image to local storage
  saveImageLocally: async (imageUri: string, filename: string) => {
    try {
      const documentDir = FileSystem.documentDirectory;
      const imagesDir = `${documentDir}images/`;
      const destination = `${imagesDir}${filename}`;
      
      // Create images directory if it doesn't exist
      const dirInfo = await FileSystem.getInfoAsync(imagesDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(imagesDir, { intermediates: true });
      }
      
      // Copy image to local storage
      await FileSystem.copyAsync({
        from: imageUri,
        to: destination,
      });
      
      return destination;
    } catch (error) {
      console.error('Error saving image locally:', error);
      return imageUri; // Return original URI if local save fails
    }
  },

  // Get local image URI
  getLocalImageUri: (filename: string) => {
    return `${FileSystem.documentDirectory}images/${filename}`;
  },

  // Add image to article
  addImageToArticle: async (imageUri: string | null) => {
    const filename = `image_${Date.now()}.jpg`;
    if (!imageUri) return null;
    const localUri = await ImageService.saveImageLocally(String(imageUri), filename);
    
    return {
      type: 'image' as const,
      url: localUri || imageUri,
      altText: 'Article image'
    };
  },

  // Delete local image
  deleteLocalImage: async (imageUri: string) => {
    try {
      const docDir = FileSystem.documentDirectory ?? '';
      if (imageUri.startsWith(docDir)) {
        await FileSystem.deleteAsync(imageUri);
      }
    } catch (error) {
      console.error('Error deleting local image:', error);
    }
  },

  // Get image info
  getImageInfo: async (imageUri: string) => {
    try {
      const info = await FileSystem.getInfoAsync(imageUri);
      return info;
    } catch (error) {
      console.error('Error getting image info:', error);
      return null;
    }
  },

  // Clean up unused images
  cleanupUnusedImages: async (usedImageUris: string[]) => {
    try {
      const imagesDir = `${FileSystem.documentDirectory}images/`;
      const dirInfo = await FileSystem.getInfoAsync(imagesDir);
      
      if (!dirInfo.exists) return;

      const files = await FileSystem.readDirectoryAsync(imagesDir);
      
      for (const file of files) {
        const fileUri = `${imagesDir}${file}`;
        if (!usedImageUris.includes(fileUri)) {
          await FileSystem.deleteAsync(fileUri);
        }
      }
    } catch (error) {
      console.error('Error cleaning up unused images:', error);
    }
  },
};
