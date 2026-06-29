// ============================================================================
// TEST UTILITIES - Local-First Articles System
// ============================================================================
//
// This file provides utilities for testing and debugging the articles system.
//
// ============================================================================

import { StorageService } from './storage';
import { AdminUtils } from './admin';
import { Article } from './articles';

export const TestUtils = {
  // Test the complete system
  testSystem: async () => {
    console.log('🧪 Testing articles system...');
    
    try {
      // Test admin setup
      await AdminUtils.setupAdmin();
      const isAdmin = await StorageService.getAdminStatus();
      console.log('✅ Admin status:', isAdmin);
      
      // Test article creation
      const testArticle = {
        title: 'Test Article',
        content: [
          { type: 'paragraph' as const, text: 'This is a test article.' },
          { type: 'heading' as const, text: 'Test Heading', level: 2 },
          { type: 'paragraph' as const, text: 'This is more test content.' },
        ],
        authorName: 'Test Author',
        blurb: 'A test article for system validation',
        published: false,
      };
      
      const savedArticle = await StorageService.addArticle(testArticle);
      console.log('✅ Article created:', savedArticle.id);
      
      // Test article loading
      const articles = await StorageService.loadArticles();
      console.log('✅ Articles loaded:', articles.length);
      
      // Test article update
      const updatedArticle = await StorageService.updateArticle(savedArticle.id, {
        title: 'Updated Test Article',
        published: true,
      });
      console.log('✅ Article updated:', updatedArticle.title);
      
      // Test article deletion
      await StorageService.deleteArticle(savedArticle.id);
      const remainingArticles = await StorageService.loadArticles();
      console.log('✅ Articles after deletion:', remainingArticles.length);
      
      console.log('🎉 All tests passed!');
      return true;
    } catch (error) {
      console.error('❌ Test failed:', error);
      return false;
    }
  },

  // Create sample articles
  createSampleArticles: async () => {
    console.log('📝 Creating sample articles...');
    
    const sampleArticles = [
      {
        title: 'Getting Started with React Native',
        content: [
          { type: 'paragraph' as const, text: 'React Native is a powerful framework for building mobile applications.' },
          { type: 'heading' as const, text: 'Why React Native?', level: 2 },
          { type: 'paragraph' as const, text: 'It allows you to build native mobile apps using JavaScript and React.' },
          { type: 'list' as const, items: [
            { text: 'Cross-platform development' },
            { text: 'Native performance' },
            { text: 'Large community' },
          ], style: 'unordered' as const },
        ],
        authorName: 'React Native Team',
        blurb: 'Learn the basics of React Native development',
        published: true,
      },
      {
        title: 'Local-First Development',
        content: [
          { type: 'paragraph' as const, text: 'Local-first development focuses on building apps that work offline.' },
          { type: 'heading' as const, text: 'Benefits', level: 2 },
          { type: 'list' as const, items: [
            { text: 'Works offline' },
            { text: 'Fast performance' },
            { text: 'No server dependencies' },
            { text: 'Better user experience' },
          ], style: 'unordered' as const },
          { type: 'quote' as const, text: 'The best app is the one that works when you need it.', author: 'Local-First Advocate' },
        ],
        authorName: 'Local-First Developer',
        blurb: 'Understanding the benefits of local-first architecture',
        published: true,
      },
      {
        title: 'Mobile App Performance Tips',
        content: [
          { type: 'paragraph' as const, text: 'Performance is crucial for mobile applications.' },
          { type: 'heading' as const, text: 'Key Strategies', level: 2 },
          { type: 'list' as const, items: [
            { text: 'Optimize images' },
            { text: 'Use lazy loading' },
            { text: 'Minimize network requests' },
            { text: 'Cache data locally' },
          ], style: 'ordered' as const },
          { type: 'paragraph' as const, text: 'These strategies will help you create fast, responsive mobile apps.' },
        ],
        authorName: 'Performance Expert',
        blurb: 'Essential tips for optimizing mobile app performance',
        published: false,
      },
    ];

    try {
      for (const article of sampleArticles) {
        await StorageService.addArticle(article);
      }
      
      console.log('✅ Sample articles created!');
      return true;
    } catch (error) {
      console.error('❌ Failed to create sample articles:', error);
      return false;
    }
  },

  // Clear all articles
  clearAllArticles: async () => {
    console.log('🗑️ Clearing all articles...');
    
    try {
      const articles = await StorageService.loadArticles();
      for (const article of articles) {
        await StorageService.deleteArticle(article.id);
      }
      
      console.log('✅ All articles cleared!');
      return true;
    } catch (error) {
      console.error('❌ Failed to clear articles:', error);
      return false;
    }
  },

  // Get system stats
  getSystemStats: async () => {
    console.log('📊 Getting system stats...');
    
    try {
      const articles = await StorageService.loadArticles();
      const isAdmin = await StorageService.getAdminStatus();
      
      const stats = {
        totalArticles: articles.length,
        publishedArticles: articles.filter(a => a.published).length,
        draftArticles: articles.filter(a => !a.published).length,
        isAdmin,
        latestArticle: articles.length > 0 ? articles[0] : null,
        oldestArticle: articles.length > 0 ? articles[articles.length - 1] : null,
      };
      
      console.log('📊 System Stats:', stats);
      return stats;
    } catch (error) {
      console.error('❌ Failed to get system stats:', error);
      return null;
    }
  },

  // Validate all articles
  validateAllArticles: async () => {
    console.log('🔍 Validating all articles...');
    
    try {
      const articles = await StorageService.loadArticles();
      let validCount = 0;
      let invalidCount = 0;
      
      for (const article of articles) {
        try {
          // Basic validation
          if (!article.id || !article.title || !article.content) {
            console.warn('⚠️ Invalid article found:', article.id);
            invalidCount++;
          } else {
            validCount++;
          }
        } catch (error) {
          console.warn('⚠️ Error validating article:', article.id, error);
          invalidCount++;
        }
      }
      
      console.log(`✅ Validation complete: ${validCount} valid, ${invalidCount} invalid`);
      return { validCount, invalidCount };
    } catch (error) {
      console.error('❌ Failed to validate articles:', error);
      return null;
    }
  },

  // Reset admin access
  resetAdminAccess: async () => {
    console.log('🔄 Resetting admin access...');
    
    try {
      await AdminUtils.removeAdmin();
      console.log('✅ Admin access reset!');
      return true;
    } catch (error) {
      console.error('❌ Failed to reset admin access:', error);
      return false;
    }
  },
};
