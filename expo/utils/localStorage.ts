// ============================================================================
// LOCAL STORAGE - Local-First Articles System
// ============================================================================
//
// This file handles local storage of articles using AsyncStorage.
// Replaces the JSON file approach with a true local-first system.
//
// ============================================================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { Article } from './articles';
import { validateArticle } from './validation';

const ARTICLES_STORAGE_KEY = '@articles_data';
const ADMIN_PASSWORD_KEY = '@admin_password';

// Sync articles from JSON file to AsyncStorage
export const syncArticlesFromJson = async (): Promise<void> => {
  try {
    console.log('Starting sync from JSON file...');
    
    // Read the JSON file directly from the file system
    const jsonPath = FileSystem.documentDirectory + 'articles.json';
    
    // First, try to copy the bundled JSON file to the document directory
    try {
      const bundledPath = FileSystem.bundleDirectory + 'data/articles.json';
      await FileSystem.copyAsync({
        from: bundledPath,
        to: jsonPath
      });
      console.log('Copied bundled articles.json to document directory');
    } catch (copyError) {
      console.log('Could not copy bundled file, trying alternative approach...');
    }
    
    // Try to read the file
    let articlesData;
    try {
      const jsonContent = await FileSystem.readAsStringAsync(jsonPath);
      articlesData = JSON.parse(jsonContent);
      console.log('Successfully read articles.json from file system');
    } catch (readError) {
      console.log('Could not read from file system, using fallback data...');
      // Fallback to hardcoded data if file reading fails
      articlesData = {
        "articles": [
          {
            "id": "1",
            "title": "Understanding Your Recovery Journey",
            "authorName": "Dr. Recovery Expert",
            "heroImageUrl": "https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=800",
            "blurb": "A comprehensive guide to understanding what to expect during your recovery process.",
            "tags": ["recovery", "education", "beginner"],
            "published": true,
            "createdAt": "2024-01-15T10:00:00Z",
            "updatedAt": "2024-01-15T10:00:00Z",
            "content": [
              {
                "type": "heading",
                "text": "Welcome to Your Recovery Journey",
                "level": 1
              },
              {
                "type": "paragraph",
                "text": "Recovery after surgery is a unique journey for each person. Understanding what to expect can help you feel more prepared and confident as you heal."
              }
            ]
          },
          {
            "id": "2",
            "title": "Managing Pain During Recovery",
            "authorName": "Dr. Recovery Expert",
            "heroImageUrl": "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=800",
            "blurb": "Effective strategies for managing pain and discomfort during your recovery period.",
            "tags": ["pain-management", "recovery", "tips"],
            "published": true,
            "createdAt": "2024-01-16T10:00:00Z",
            "updatedAt": "2024-01-16T10:00:00Z",
            "content": [
              {
                "type": "heading",
                "text": "Understanding Pain After Surgery",
                "level": 1
              },
              {
                "type": "paragraph",
                "text": "Pain is a natural part of the healing process, but there are many ways to manage it effectively and safely."
              }
            ]
          },
          {
            "id": "1755335903498",
            "title": "Surgery Day: What to Expect...",
            "authorName": "ewfefe",
            "authorBio": "dfef",
            "blurb": "ewfefwef",
            "tags": [],
            "published": true,
            "createdAt": "2025-08-16T09:18:23.498Z",
            "updatedAt": "2025-08-17T07:00:05.684Z",
            "content": [
              {
                "type": "heading",
                "text": "test2333",
                "level": 2
              },
              {
                "type": "rich-text",
                "text": "efetttee"
              }
            ]
          }
        ]
      };
    }
    
    const articles = articlesData.articles || [];
    console.log(`Found ${articles.length} articles in JSON file`);
    
    // Validate and save to AsyncStorage
    const validArticles: Article[] = [];
    for (const article of articles) {
      console.log('Validating article:', article.title);
      const validation = validateArticle(article);
      if (validation.success) {
        validArticles.push(validation.data);
        console.log('Article validated successfully:', article.title);
      } else {
        console.warn('Invalid article found in JSON:', validation.error, article);
      }
    }
    
    console.log(`Saving ${validArticles.length} valid articles to AsyncStorage`);
    await saveArticlesToStorage(validArticles);
    console.log(`Successfully synced ${validArticles.length} articles from JSON file`);
  } catch (error) {
    console.error('Error syncing articles from JSON:', error);
    throw error;
  }
};

// Load all articles from local storage
export const loadArticlesFromStorage = async (): Promise<Article[]> => {
  try {
    console.log('Loading articles from storage...');
    const articlesJson = await AsyncStorage.getItem(ARTICLES_STORAGE_KEY);
    console.log('Articles JSON from storage:', articlesJson ? 'Found' : 'Not found');
    
    if (!articlesJson) {
      console.log('No articles in storage, syncing from JSON file...');
      // Try to sync from JSON file first
      await syncArticlesFromJson();
      
      // Then try to load again
      const articlesJsonAfterSync = await AsyncStorage.getItem(ARTICLES_STORAGE_KEY);
      console.log('Articles JSON after sync:', articlesJsonAfterSync ? 'Found' : 'Not found');
      
      if (articlesJsonAfterSync) {
        const articles = JSON.parse(articlesJsonAfterSync);
        console.log(`Loaded ${articles.length} articles after sync`);
        return articles;
      }
      
      // If still no articles, initialize with sample data
      console.log('Still no articles, using sample data...');
      const sampleArticles = await getSampleArticles();
      await saveArticlesToStorage(sampleArticles);
      return sampleArticles;
    }
    
    let articles = JSON.parse(articlesJson);
    console.log(`Loaded ${articles.length} articles from storage`);
    
    // Migrate legacy imageUrl to heroImageUrl
    articles = articles.map((article: any) => {
      if (article.imageUrl && !article.heroImageUrl) {
        return { ...article, heroImageUrl: article.imageUrl };
      }
      return article;
    });
    
    const validArticles: Article[] = [];
    
    // Validate each article
    for (const article of articles) {
      const validation = validateArticle(article);
      if (validation.success) {
        validArticles.push(validation.data);
      } else {
        console.warn('Invalid article found in storage:', validation.error);
      }
    }
    
    console.log(`Returning ${validArticles.length} valid articles`);
    return validArticles;
  } catch (error) {
    console.error('Error loading articles from storage:', error);
    return [];
  }
};

// Save articles to local storage
export const saveArticlesToStorage = async (articles: Article[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(ARTICLES_STORAGE_KEY, JSON.stringify(articles));
  } catch (error) {
    console.error('Error saving articles to storage:', error);
  }
};

// Add a new article
export const addArticle = async (article: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>): Promise<Article | null> => {
  try {
    const articles = await loadArticlesFromStorage();
    
    const newArticle: Article = {
      ...article,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    // Validate the new article
    const validation = validateArticle(newArticle);
    if (!validation.success) {
      console.error('Invalid article:', validation.error);
      return null;
    }
    
    articles.push(newArticle);
    await saveArticlesToStorage(articles);
    
    return newArticle;
  } catch (error) {
    console.error('Error adding article:', error);
    return null;
  }
};

// Update an existing article
export const updateArticle = async (id: string, updates: Partial<Article>): Promise<Article | null> => {
  try {
    const articles = await loadArticlesFromStorage();
    const index = articles.findIndex(article => article.id === id);
    
    if (index === -1) {
      console.error('Article not found:', id);
      return null;
    }
    
    const updatedArticle: Article = {
      ...articles[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    // Validate the updated article
    const validation = validateArticle(updatedArticle);
    if (!validation.success) {
      console.error('Invalid article update:', validation.error);
      return null;
    }
    
    articles[index] = updatedArticle;
    await saveArticlesToStorage(articles);
    
    return updatedArticle;
  } catch (error) {
    console.error('Error updating article:', error);
    return null;
  }
};

// Delete an article
export const deleteArticle = async (id: string): Promise<boolean> => {
  try {
    const articles = await loadArticlesFromStorage();
    const filteredArticles = articles.filter(article => article.id !== id);
    
    if (filteredArticles.length === articles.length) {
      console.error('Article not found for deletion:', id);
      return false;
    }
    
    await saveArticlesToStorage(filteredArticles);
    return true;
  } catch (error) {
    console.error('Error deleting article:', error);
    return false;
  }
};

// Get sample articles for initial setup
const getSampleArticles = async (): Promise<Article[]> => {
  // Import the current sample data
  const sampleData = require('../data/articles.json');
  return sampleData.articles || [];
};

// Admin authentication
export const setAdminPassword = async (password: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(ADMIN_PASSWORD_KEY, password);
  } catch (error) {
    console.error('Error setting admin password:', error);
  }
};

export const checkAdminPassword = async (password: string): Promise<boolean> => {
  try {
    const storedPassword = await AsyncStorage.getItem(ADMIN_PASSWORD_KEY);
    return storedPassword === password;
  } catch (error) {
    console.error('Error checking admin password:', error);
    return false;
  }
};

export const isAdminPasswordSet = async (): Promise<boolean> => {
  try {
    const password = await AsyncStorage.getItem(ADMIN_PASSWORD_KEY);
    return password !== null;
  } catch (error) {
    console.error('Error checking if admin password is set:', error);
    return false;
  }
};
