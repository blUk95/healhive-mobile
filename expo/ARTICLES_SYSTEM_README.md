# Local-First Articles System

This document explains how to use the local-first articles system implemented in your React Native app.

## Overview

The local-first articles system provides a complete solution for managing articles locally without requiring a backend server. All data is stored locally using AsyncStorage, and the system includes admin functionality for content management.

## Features

- ✅ **Local Storage**: All articles stored locally using AsyncStorage
- ✅ **Admin Panel**: Full admin interface for managing articles
- ✅ **Article Editor**: Simple form-based editor for creating/editing articles
- ✅ **Image Support**: Local image storage and management
- ✅ **Publishing System**: Draft/published article states
- ✅ **Search & Filtering**: Tag-based filtering and search functionality
- ✅ **Validation**: Data validation using Zod schemas
- ✅ **Testing Tools**: Built-in testing and debugging utilities

## Quick Start

### 1. Enable Admin Access

1. Go to **Settings** → **Admin Setup**
2. Tap **"Enable Admin Access"**
3. You'll now see an admin icon (⚙️) in the Articles tab

### 2. Create Your First Article

1. Go to **Articles** tab
2. Tap the **"+"** button to create a new article
3. Fill in the title, content, and optional fields
4. Tap **Save** to create the article

### 3. Manage Articles

1. Tap the **admin icon (⚙️)** in the Articles tab
2. Use the admin panel to:
   - View all articles (published and drafts)
   - Edit existing articles
   - Publish/unpublish articles
   - Delete articles
   - View article details

## System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Mobile App    │    │   Local Storage │    │   File System   │
│                 │    │                 │    │                 │
│ • Article List  │◄──►│ • AsyncStorage  │◄──►│ • Images        │
│ • Article View  │    │ • JSON Data     │    │ • Local Files   │
│ • Admin Panel   │    │ • Admin Status  │    │ • Backups       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## File Structure

```
utils/
├── storage.ts          # Storage service (AsyncStorage + SQLite)
├── images.ts           # Image handling service
├── admin.ts            # Admin utilities
├── test.ts             # Testing utilities
└── validation.ts       # Data validation schemas

components/
├── ArticlesList.tsx    # Article list component
├── ArticleViewer.tsx   # Article viewing component
├── SimpleArticleEditor.tsx  # Article editor
└── AdminScreen.tsx     # Admin management screen

app/
├── (tabs)/articles.tsx # Main articles screen
└── admin-setup.tsx     # Admin setup screen
```

## API Reference

### Storage Service

```typescript
import { StorageService } from '@/utils/storage';

// Load all articles
const articles = await StorageService.loadArticles();

// Add new article
const newArticle = await StorageService.addArticle({
  title: 'My Article',
  content: [{ type: 'paragraph', text: 'Content here' }],
  published: false
});

// Update article
await StorageService.updateArticle(id, { published: true });

// Delete article
await StorageService.deleteArticle(id);
```

### Admin Utilities

```typescript
import { AdminUtils } from '@/utils/admin';

// Set up admin access
await AdminUtils.setupAdmin();

// Check admin status
const isAdmin = await AdminUtils.getAdminStatus();

// Remove admin access
await AdminUtils.removeAdmin();
```

### Testing Utilities

```typescript
import { TestUtils } from '@/utils/test';

// Test the complete system
await TestUtils.testSystem();

// Create sample articles
await TestUtils.createSampleArticles();

// Get system stats
const stats = await TestUtils.getSystemStats();

// Clear all articles
await TestUtils.clearAllArticles();
```

## Content Types

Articles support multiple content block types:

```typescript
type ContentBlock =
  | { type: "paragraph"; text: string; }
  | { type: "heading"; text: string; level: number; }
  | { type: "image"; url: string; altText?: string; }
  | { type: "list"; items: { text: string }[]; style: "ordered" | "unordered"; }
  | { type: "quote"; text: string; author: string; }
  | { type: "code"; language: string; code: string; };
```

## Image Management

The system includes local image storage:

```typescript
import { ImageService } from '@/utils/images';

// Pick image from gallery
const imageUri = await ImageService.pickImage();

// Save image locally
const localUri = await ImageService.saveImageLocally(imageUri, 'filename.jpg');

// Add image to article
const imageBlock = await ImageService.addImageToArticle(imageUri);
```

## Validation

All articles are validated using Zod schemas:

```typescript
import { validateArticle } from '@/utils/validation';

const validation = validateArticle(articleData);
if (!validation.success) {
  console.error('Validation failed:', validation.error);
}
```

## Testing

Use the built-in testing tools to verify system functionality:

1. Go to **Settings** → **Admin Setup**
2. Use the testing tools to:
   - Test the complete system
   - Create sample articles
   - Get system statistics
   - Validate all articles
   - Clear all data

## Troubleshooting

### Common Issues

1. **Admin access not working**
   - Go to Settings → Admin Setup
   - Re-enable admin access
   - Check console for error messages

2. **Articles not loading**
   - Check if AsyncStorage is working
   - Try creating sample articles
   - Check console for validation errors

3. **Images not displaying**
   - Verify image permissions
   - Check if images are saved locally
   - Ensure image URIs are valid

### Debug Mode

Enable debug logging by checking the console for detailed error messages and system status updates.

## Security Considerations

- All data is stored locally on the device
- No network communication required
- Admin access is controlled locally
- No sensitive data is transmitted

## Performance

- Articles are cached in memory for fast access
- Images are optimized and stored locally
- Lazy loading for large article lists
- Efficient search and filtering

## Future Enhancements

Potential improvements for the system:

- [ ] Rich text editor with formatting
- [ ] Article categories and tags
- [ ] Export/import functionality
- [ ] Cloud backup integration
- [ ] Collaborative editing
- [ ] Article templates
- [ ] Analytics and insights

## Support

For issues or questions about the articles system:

1. Check the console for error messages
2. Use the testing tools to diagnose issues
3. Review this documentation
4. Check the implementation files for details

---

**Note**: This is a local-first system designed for offline use. All data is stored locally and no backend server is required.
