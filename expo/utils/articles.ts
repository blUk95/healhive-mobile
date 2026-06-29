import { validateArticle, validateArticleContent } from './validation';
import { StorageService } from './storage';

// Cache for articles to avoid repeated storage reads
let articlesCache: Article[] | null = null;

// Types for content blocks
export type TContentBlock =
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "rich_text";
      text: any; // JSON string from rich text editor
    }
  | {
      type: "list";
      items: { text: string }[];
      style: "ordered" | "unordered";
    }
  | {
      type: "image";
      url: string;
      altText?: string;
    }
  | {
      type: "code";
      language: string;
      code: string;
    }
  | {
      type: "quote";
      text: string;
      author: string;
    }
  | {
      type: "heading";
      text: string;
      level: number;
    };

export interface Article {
  id: string;
  title: string;
  authorName?: string;
  authorBio?: string;
  authorImageUrl?: string;
  heroImageUrl?: string;
  imageUrl?: string; // Legacy field name for backward compatibility
  blurb?: string;
  tags?: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
  content: TContentBlock[];
}

// Load all published articles with validation
export const getPublishedArticles = async (): Promise<Article[]> => {
  try {
    console.log('Loading published articles...');
    if (!articlesCache) {
      console.log('Articles cache is empty, loading from storage...');
      // Use the localStorage function instead of StorageService
      const { loadArticlesFromStorage } = await import('./localStorage');
      articlesCache = await loadArticlesFromStorage();
      console.log(`Loaded ${articlesCache.length} articles from storage`);
    }
    
    const publishedArticles = articlesCache.filter(article => article.published);
    console.log(`Found ${publishedArticles.length} published articles out of ${articlesCache.length} total`);
    console.log('Published articles:', publishedArticles.map(a => ({ id: a.id, title: a.title, published: a.published })));
    return publishedArticles;
  } catch (error) {
    console.error('Error loading published articles:', error);
    return [];
  }
};

// Force refresh articles from storage
export const refreshArticlesCache = async (): Promise<void> => {
  console.log('Force refreshing articles cache...');
  articlesCache = null;
  await getPublishedArticles();
  console.log('Articles cache refreshed');
};

// Clear articles cache completely
export const clearArticlesCache = (): void => {
  console.log('Clearing articles cache...');
  articlesCache = null;
};

// Initialize articles cache
export const initializeArticlesCache = async (): Promise<void> => {
  try {
    console.log('Initializing articles cache...');
    const { loadArticlesFromStorage } = await import('./localStorage');
    articlesCache = await loadArticlesFromStorage();
    console.log(`Initialized cache with ${articlesCache.length} articles`);
  } catch (error) {
    console.error('Error initializing articles cache:', error);
  }
};

// Synchronous version for backward compatibility
export const getPublishedArticlesSync = (): Article[] => {
  if (!articlesCache) {
    console.warn('Articles not loaded yet, returning empty array');
    return [];
  }
  const publishedArticles = articlesCache.filter(article => article.published);
  console.log(`getPublishedArticlesSync: ${publishedArticles.length} published articles out of ${articlesCache.length} total`);
  console.log('Published articles in sync:', publishedArticles.map(a => ({ id: a.id, title: a.title, published: a.published })));
  return publishedArticles;
};

// Get all articles (including unpublished) for admin users
export const getAllArticlesSync = (): Article[] => {
  if (!articlesCache) {
    console.warn('Articles not loaded yet, returning empty array');
    return [];
  }
  console.log(`getAllArticlesSync: ${articlesCache.length} total articles`);
  return articlesCache;
};

// Get article by ID with validation
export const getArticleById = async (id: string): Promise<Article | undefined> => {
  try {
    if (!articlesCache) {
      articlesCache = await StorageService.loadArticles();
    }
    
    const article = articlesCache.find(article => article.id === id);
    if (!article) return undefined;
    
    const validation = validateArticle(article);
    if (validation.success) {
      return validation.data;
    } else {
      console.warn('Invalid article found:', validation.error);
      return undefined;
    }
  } catch (error) {
    console.error('Error getting article by ID:', error);
    return undefined;
  }
};

// Synchronous version for backward compatibility
export const getArticleByIdSync = (id: string): Article | undefined => {
  if (!articlesCache) {
    console.warn('Articles not loaded yet, returning undefined');
    return undefined;
  }
  
  const article = articlesCache.find(article => article.id === id);
  if (!article) return undefined;
  
  const validation = validateArticle(article);
  if (validation.success) {
    return validation.data;
  } else {
    console.warn('Invalid article found:', validation.error);
    return undefined;
  }
};

// Get articles by tag with validation
export const getArticlesByTag = async (tag: string): Promise<Article[]> => {
  try {
    if (!articlesCache) {
      articlesCache = await StorageService.loadArticles();
    }
    
    return articlesCache.filter(article => 
      article.published && article.tags?.includes(tag)
    );
  } catch (error) {
    console.error('Error getting articles by tag:', error);
    return [];
  }
};

// Synchronous version for backward compatibility
export const getArticlesByTagSync = (tag: string): Article[] => {
  if (!articlesCache) {
    console.warn('Articles not loaded yet, returning empty array');
    return [];
  }
  
  return articlesCache.filter(article => 
    article.published && article.tags?.includes(tag)
  );
};

// Get all unique tags
export const getAllTags = async (): Promise<string[]> => {
  try {
    if (!articlesCache) {
      articlesCache = await StorageService.loadArticles();
    }
    
    const tags = new Set<string>();
    articlesCache.forEach(article => {
      if (article.published && article.tags) {
        article.tags.forEach(tag => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  } catch (error) {
    console.error('Error getting all tags:', error);
    return [];
  }
};

// Synchronous version for backward compatibility
export const getAllTagsSync = (): string[] => {
  if (!articlesCache) {
    console.warn('Articles not loaded yet, returning empty array');
    return [];
  }
  
  const tags = new Set<string>();
  articlesCache.forEach(article => {
    if (article.published && article.tags) {
      article.tags.forEach(tag => tags.add(tag));
    }
  });
  return Array.from(tags).sort();
};

// Search articles by title or content with validation
export const searchArticles = async (query: string): Promise<Article[]> => {
  try {
    if (!articlesCache) {
      articlesCache = await StorageService.loadArticles();
    }
    
    const lowercaseQuery = query.toLowerCase();
    return articlesCache.filter(article => {
      if (!article.published) return false;
      
      // Search in title
      if (article.title.toLowerCase().includes(lowercaseQuery)) return true;
      
      // Search in blurb
      if (article.blurb?.toLowerCase().includes(lowercaseQuery)) return true;
      
      // Search in content
      return article.content.some(block => {
        if (block.type === 'paragraph' || block.type === 'heading') {
          return block.text.toLowerCase().includes(lowercaseQuery);
        }
        if (block.type === 'list') {
          return block.items.some(item => 
            item.text.toLowerCase().includes(lowercaseQuery)
          );
        }
        return false;
      });
    });
  } catch (error) {
    console.error('Error searching articles:', error);
    return [];
  }
};

// Synchronous version for backward compatibility
export const searchArticlesSync = (query: string): Article[] => {
  if (!articlesCache) {
    console.warn('Articles not loaded yet, returning empty array');
    return [];
  }
  
  const lowercaseQuery = query.toLowerCase();
  return articlesCache.filter(article => {
    if (!article.published) return false;
    
    // Search in title
    if (article.title.toLowerCase().includes(lowercaseQuery)) return true;
    
    // Search in blurb
    if (article.title.toLowerCase().includes(lowercaseQuery)) return true;
    
    // Search in content
    return article.content.some(block => {
      if (block.type === 'paragraph' || block.type === 'heading') {
        return block.text.toLowerCase().includes(lowercaseQuery);
      }
      if (block.type === 'list') {
        return block.items.some(item => 
          item.text.toLowerCase().includes(lowercaseQuery)
        );
      }
      return false;
    });
  });
};


