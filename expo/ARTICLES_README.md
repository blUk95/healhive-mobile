# Simple Articles System

A lightweight articles system for your recovery app that runs entirely locally with no backend complexity.

## How It Works

1. **JSON Storage**: Articles are stored in `data/articles.json`
2. **Admin Interface**: Edit articles using the web interface at `admin/index.html`
3. **Mobile Display**: Articles appear in your React Native app
4. **Local Only**: Everything runs on your computer, no servers needed

## Quick Start

### 1. Edit Articles
1. Open `admin/index.html` in your web browser
2. Click "Create New Article" or click on an existing article to edit
3. Add content blocks (paragraphs, headings, lists, quotes)
4. Click "Save Article" - this will download a new JSON file
5. Replace `data/articles.json` with the downloaded file

### 2. View Articles in Mobile App
```typescript
import { ArticlesList } from '@/components/ArticlesList';
import { ArticleViewer } from '@/components/ArticleViewer';

// In your screen component:
const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

if (selectedArticle) {
  return (
    <ArticleViewer 
      article={selectedArticle} 
      onBack={() => setSelectedArticle(null)} 
    />
  );
}

return (
  <ArticlesList onArticlePress={setSelectedArticle} />
);
```

## Content Block Types

### Paragraph
```json
{
  "type": "paragraph",
  "text": "Your paragraph text here..."
}
```

### Heading
```json
{
  "type": "heading",
  "text": "Your heading",
  "level": 1
}
```

### List
```json
{
  "type": "list",
  "items": [
    { "text": "First item" },
    { "text": "Second item" }
  ],
  "style": "unordered"
}
```

### Quote
```json
{
  "type": "quote",
  "text": "Your quote text",
  "author": "Author Name"
}
```

## Article Structure

```json
{
  "id": "unique-id",
  "title": "Article Title",
  "authorName": "Author Name",
  "imageUrl": "https://example.com/image.jpg",
  "blurb": "Short description",
  "tags": ["recovery", "education"],
  "published": true,
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2024-01-15T10:00:00Z",
  "content": [
    // Array of content blocks
  ]
}
```

## Features

✅ **No Backend**: Everything runs locally
✅ **Flexible Content**: Multiple content block types
✅ **Search & Filter**: Find articles by tags or search terms
✅ **Mobile Optimized**: Beautiful display on mobile devices
✅ **Easy Editing**: Simple web interface for content creation
✅ **Publishing Control**: Draft/published status

## Adding to Your App

1. **Add Articles Tab**: Create a new tab in your app for articles
2. **Import Components**: Use `ArticlesList` and `ArticleViewer`
3. **Update Navigation**: Add articles to your app navigation

## Workflow

1. **Create Content**: Use the admin interface to write articles
2. **Save JSON**: Download and replace the articles.json file
3. **Test in App**: View articles in your mobile app
4. **Iterate**: Edit and improve content as needed

## Tips

- Use descriptive tags to help users find relevant content
- Include high-quality images for better engagement
- Write clear, helpful content for recovery patients
- Keep articles focused and actionable
- Use the blurb field for article previews

This system gives you full control over your content while keeping everything simple and local!
