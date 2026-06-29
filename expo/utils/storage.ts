// ============================================================================
// STORAGE SERVICE - Local-First Articles System
// ============================================================================
//
// This file provides a unified storage interface for articles using both
// AsyncStorage and SQLite options for the local-first system.
//
// ============================================================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SQLite from 'expo-sqlite';
import { Article } from './articles';
import { validateArticle } from './validation';

const ARTICLES_KEY = '@articles_data';
const ADMIN_KEY = '@admin_status';

// SQLite database instance
let db: SQLite.SQLiteDatabase | null = null;

// Initialize SQLite database
const initSQLite = () => {
  if (!db) {
    // Support SDK 53 new API while maintaining compat
    // Try classic API, fall back to new sync API
    // @ts-ignore
    db = (SQLite as any).openDatabase ? (SQLite as any).openDatabase('articles.db') : (SQLite as any).openDatabaseSync('articles.db');
    // @ts-expect-error transaction typings differ between APIs
    db.transaction((tx: any) => {
      tx.executeSql(`
        CREATE TABLE IF NOT EXISTS articles (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          authorName TEXT,
          heroImageUrl TEXT,
          blurb TEXT,
          content TEXT NOT NULL,
          tags TEXT,
          published INTEGER DEFAULT 0,
          createdAt TEXT NOT NULL,
          updatedAt TEXT NOT NULL
        );
      `);
    });
  }
  return db;
};

// AsyncStorage Implementation
export const AsyncStorageService = {
  // Articles
  saveArticles: async (articles: Article[]) => {
    try {
      await AsyncStorage.setItem(ARTICLES_KEY, JSON.stringify(articles));
      return true;
    } catch (error) {
      console.error('Error saving articles:', error);
      return false;
    }
  },

  loadArticles: async (): Promise<Article[]> => {
    try {
      const data = await AsyncStorage.getItem(ARTICLES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading articles:', error);
      return [];
    }
  },

  addArticle: async (article: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>) => {
    const articles = await AsyncStorageService.loadArticles();
    
    const newArticle: Article = {
      ...article,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    articles.push(newArticle);
    await AsyncStorageService.saveArticles(articles);
    return newArticle;
  },

  updateArticle: async (id: string, updates: Partial<Article>) => {
    const articles = await AsyncStorageService.loadArticles();
    const index = articles.findIndex(a => a.id === id);
    
    if (index !== -1) {
      articles[index] = {
        ...articles[index],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      
      await AsyncStorageService.saveArticles(articles);
      return articles[index];
    }
    
    throw new Error('Article not found');
  },

  deleteArticle: async (id: string) => {
    const articles = await AsyncStorageService.loadArticles();
    const filteredArticles = articles.filter(a => a.id !== id);
    await AsyncStorageService.saveArticles(filteredArticles);
    return true;
  },

  // Admin access
  setAdminStatus: async (isAdmin: boolean) => {
    await AsyncStorage.setItem(ADMIN_KEY, JSON.stringify(isAdmin));
  },

  getAdminStatus: async (): Promise<boolean> => {
    const status = await AsyncStorage.getItem(ADMIN_KEY);
    return status ? JSON.parse(status) : false;
  },
};

// SQLite Implementation
export const SQLiteService = {
  init: () => {
    return initSQLite();
  },

  saveArticle: (article: Article) => {
    return new Promise((resolve, reject) => {
      const database = initSQLite();
      // @ts-expect-error transaction typings differ between APIs
      database.transaction((tx: any) => {
        tx.executeSql(
          `INSERT OR REPLACE INTO articles 
           (id, title, authorName, heroImageUrl, blurb, content, tags, published, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            article.id,
            article.title,
            article.authorName || null,
            article.heroImageUrl || null,
            article.blurb || null,
            JSON.stringify(article.content),
            article.tags ? JSON.stringify(article.tags) : null,
            article.published ? 1 : 0,
            article.createdAt,
            article.updatedAt,
          ],
          (_: any, result: any) => resolve(result),
          (_: any, error: any) => reject(error)
        );
      });
    });
  },

  loadArticles: (): Promise<Article[]> => {
    return new Promise((resolve, reject) => {
      const database = initSQLite();
      // @ts-expect-error transaction typings differ between APIs
      database.transaction((tx: any) => {
        tx.executeSql(
          'SELECT * FROM articles ORDER BY createdAt DESC',
          [],
          (_: any, { rows: { _array } }: any) => {
            const articles = _array.map((row: any) => ({
              ...row,
              content: JSON.parse(row.content),
              tags: row.tags ? JSON.parse(row.tags) : undefined,
              published: Boolean(row.published),
            }));
            resolve(articles);
          },
          (_: any, error: any) => reject(error)
        );
      });
    });
  },

  addArticle: async (article: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newArticle: Article = {
      ...article,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    await SQLiteService.saveArticle(newArticle);
    return newArticle;
  },

  updateArticle: async (id: string, updates: Partial<Article>) => {
    const articles = await SQLiteService.loadArticles();
    const article = articles.find(a => a.id === id);
    
    if (!article) {
      throw new Error('Article not found');
    }
    
    const updatedArticle: Article = {
      ...article,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    await SQLiteService.saveArticle(updatedArticle);
    return updatedArticle;
  },

  deleteArticle: async (id: string) => {
    return new Promise((resolve, reject) => {
      const database = initSQLite();
      // @ts-expect-error transaction typings differ between APIs
      database.transaction((tx: any) => {
        tx.executeSql(
          'DELETE FROM articles WHERE id = ?',
          [id],
          (_: any, result: any) => resolve(result),
          (_: any, error: any) => reject(error)
        );
      });
    });
  },
};

// Unified Storage Service (defaults to AsyncStorage)
export const StorageService = AsyncStorageService;

// Export both services for flexibility
export { AsyncStorageService as AsyncStorage, SQLiteService as SQLite };
