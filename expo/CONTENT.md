# Production-Ready Articles System Documentation

This document describes the complete content pipeline for the Healing Journey Tracker's articles system.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Workflow](#workflow)
- [Cloudflare Setup](#cloudflare-setup)
- [Editor Usage](#editor-usage)
- [React Native Integration](#react-native-integration)
- [Schema & Validation](#schema--validation)
- [Performance Targets](#performance-targets)
- [Security](#security)
- [Troubleshooting](#troubleshooting)

---

## Overview

The articles system is a **secure, fast, and automated** content delivery pipeline:

- **Editor** → Cloudflare Workers → **R2 Storage** → **React Native App**
- Images hosted on **Cloudflare Images** with variants for optimal performance
- **ETag caching** + **AsyncStorage** for instant app loads (even offline)
- **Schema validation** at every step ensures data integrity

### Key Features

✅ **No Manual File Copying** - Editor publishes directly to cloud  
✅ **Signed Image Uploads** - No exposed API tokens  
✅ **Aggressive Caching** - Sub-1s load times on mobile  
✅ **Offline Support** - Works without network  
✅ **Schema Validation** - Zod validates all content  
✅ **Automatic Rollbacks** - KV stores version pointers  

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      CONTENT PIPELINE                       │
└─────────────────────────────────────────────────────────────┘

1. EDITOR (admin/articles-editor-v2.html)
   │
   ├──[Image Upload]──> Worker A (Cloudflare Images)
   │                    - Generates signed upload URL
   │                    - Client uploads directly to CF Images
   │                    - Returns CDN URL with variants
   │
   └──[Publish]──────> Worker B (Content Management)
                       - Validates with Zod schema
                       - Calculates SHA-256 checksum
                       - Writes to R2 bucket:
                         * articles.json
                         * articles.checksum
                         * articles.meta.json
                       - Updates KV pointer (for rollbacks)

2. CDN (Cloudflare R2 Public URL)
   │
   │  GET /data/articles.json
   │  - Public endpoint
   │  - Cache-Control: max-age=60
   │  - ETag support (304 Not Modified)
   │
   └──> React Native App
        - Loads from AsyncStorage (instant)
        - Fetches with If-None-Match header
        - Updates only if ETag changed
        - Validates schema + checksum
        - Atomically replaces cache

3. IMAGES (Cloudflare Images CDN)
   │
   │  https://imagedelivery.net/{account}/{id}/{variant}
   │
   │  Variants:
   │  - thumb:  256w  (list view)
   │  - card:   640w  (cards/previews)
   │  - hero:   1200w (article headers)
   │  - full:   original (detail view)
   │
   └──> React Native App (Expo Image)
        - Memory + disk caching
        - Lazy loading
        - Blurhash placeholders
```

---

## Workflow

### Phase 1: Image Upload

1. Editor clicks "📤 Upload Image"
2. JavaScript calls `POST /images/direct-upload` on Worker A
3. Worker A calls Cloudflare Images API to generate signed upload URL (valid 5 minutes)
4. Worker A returns `{ uploadUrl, imageId }` to editor
5. Editor POSTs image file to `uploadUrl` (client-side, no server proxy)
6. Cloudflare Images processes image → generates variants
7. Editor receives CDN URLs for all variants
8. Editor inserts URL into article content

**Security**: No API tokens in editor; signed URLs expire quickly

### Phase 2: Content Publishing

1. Editor fills out article metadata + content blocks
2. Click "☁️ Publish to Cloud"
3. JavaScript:
   - Validates with Zod schema
   - Warns if images > 3MB
4. POSTs JSON to `POST /content/articles` with `Authorization: Bearer <token>`
5. Worker B:
   - Validates bearer token
   - Validates payload against schema
   - Calculates SHA-256 checksum
   - Writes to R2:
     - `public/data/articles.json` (main file)
     - `public/data/articles.checksum` (for verification)
     - `public/data/articles.meta.json` (metadata: ETag, updatedAt, etc.)
   - Updates KV namespace `latest:articles` (for rollbacks)
6. Worker B returns `{ success, checksum, etag, cdnUrl }`
7. Editor shows success message

**Security**: Bearer token required; CORS restricted to editor origin

### Phase 3: App Fetching

On app launch or user refresh:

1. **Load from AsyncStorage** (immediate display, even offline)
   ```typescript
   const cached = await loadFromCache(schemaVersion);
   // Show cached articles immediately
   ```

2. **Fetch from CDN** with ETag
   ```typescript
   fetch(CDN_URL, {
     headers: { 'If-None-Match': cachedEtag }
   });
   ```

3. **Handle Response**:
   - `304 Not Modified` → Keep cache (no changes)
   - `200 OK` → New data available
     - Validate with Zod schema
     - Verify checksum
     - **Atomically** replace cache
   - `4xx/5xx` → Keep last known good cache

4. **Prefetch Images**:
   ```typescript
   prefetchArticleImages(articles.map(a => a.heroImageUrl), 'thumb');
   ```

---

## Cloudflare Setup

### 1. Create R2 Bucket

```bash
wrangler r2 bucket create articles-storage
```

### 2. Create KV Namespace (Optional)

```bash
wrangler kv:namespace create "ARTICLES_KV"
# Note the namespace ID
```

### 3. Configure Cloudflare Images

In Cloudflare Dashboard:
1. Navigate to **Images** → **Variants**
2. Create variants:
   - **thumb**: 256px width, fit: scale-down
   - **card**: 640px width, fit: scale-down
   - **hero**: 1200px width, fit: scale-down
   - **full**: Flexible (original)
3. Enable **Auto-format** (WebP/AVIF)
4. Set **Cache TTL** to max (31536000)

### 4. Set Worker Secrets

```bash
cd cloudflare-workers

# For Images Worker
wrangler secret put CLOUDFLARE_ACCOUNT_ID
# Enter your account ID from dashboard

wrangler secret put CLOUDFLARE_IMAGES_TOKEN
# Create token at: https://dash.cloudflare.com/profile/api-tokens
# Permissions: Account.Cloudflare Images:Edit

wrangler secret put EDITOR_ORIGIN
# Enter: https://yourdomain.com (or http://localhost:3000 for dev)

# For Content Worker
wrangler secret put CONTENT_BEARER_TOKEN
# Generate: openssl rand -hex 32

wrangler secret put EDITOR_ORIGIN
# Same as above
```

### 5. Deploy Workers

```bash
wrangler deploy worker-images.ts
wrangler deploy worker-content.ts
```

### 6. Configure R2 Public Access

1. Go to R2 dashboard → Select `articles-storage`
2. Click "Settings" → "Public Access"
3. Enable public access for `public/*` prefix
4. Note the public URL: `https://<bucket>.r2.dev`
5. Update `CDN_URL` in `utils/articlesDataLoader.ts`

---

## Editor Usage

### Initial Setup

1. Open `admin/articles-editor-v2.html` in a browser
2. Click "**Configure**"
3. Enter:
   - **Images Worker URL**: `https://images-worker.your-domain.workers.dev`
   - **Content Worker URL**: `https://content-worker.your-domain.workers.dev`
   - **Content Bearer Token**: (from wrangler secrets)
4. Click "Save" (stored in localStorage)

### Creating an Article

1. Click "**+ New Article**"
2. Fill required fields:
   - **Title** (3-200 chars)
   - **Slug** (lowercase, hyphens only, must be unique)
   - **Summary** (10-500 chars)
   - **Author Name**
   - **Hero Image URL** (or upload)
3. Add content blocks (paragraph, heading, image, etc.)
4. Set **Published** checkbox (drafts won't show in app)
5. Click "**💾 Save Locally**" (browser-only, not published yet)
6. Click "**☁️ Publish to Cloud**" (uploads to R2)

### Validation Rules

- **Slug**: Must be unique; regex: `^[a-z0-9-]+$`
- **Image Alt Text**: Required for accessibility
- **Images > 3MB**: Warning shown (but allowed)
- **Duplicate Slugs**: Blocked with error
- **Schema Validation**: All fields validated with Zod

---

## React Native Integration

### Using the New Data Loader

Replace old article loading code:

```typescript
import { loadArticles, getPublishedArticles, prefetchArticles } from '@/utils/articlesDataLoader';

// On app launch
useEffect(() => {
  prefetchArticles(); // Background fetch
}, []);

// In your component
const [articles, setArticles] = useState<Article[]>([]);

useEffect(() => {
  async function load() {
    const published = await getPublishedArticles();
    setArticles(published);
  }
  load();
}, []);
```

### Using the Image Component

```typescript
import { ArticleImage } from '@/components/shared/ArticleImage';

<ArticleImage
  url={article.heroImageUrl}
  variant="hero"
  alt={article.title}
  aspectRatio={16 / 9}
  borderRadius={12}
  priority={true} // For above-the-fold images
/>
```

### Prefetching for Instant UX

```typescript
import { prefetchArticleImages } from '@/components/shared/ArticleImage';

// On article list mount
useEffect(() => {
  const imageUrls = articles.map(a => a.heroImageUrl);
  prefetchArticleImages(imageUrls, 'thumb'); // Warm up cache
}, [articles]);
```

---

## Schema & Validation

### Article Schema (Zod)

```typescript
{
  id: string;           // Unique ID
  title: string;        // 3-200 chars
  summary: string;      // 10-500 chars
  authorName: string;
  authorImageUrl: string; // URL
  authorBio?: string;
  published: boolean;   // false = draft (hidden in app)
  publishedAt: string;  // ISO8601
  updatedAt: string;    // ISO8601
  tags: string[];
  heroImageUrl: string; // URL
  content: ContentBlock[]; // At least 1 block
  schemaVersion: number; // For migrations
}
```

### Content Blocks

Supported types:
- **paragraph**: `{ type: 'paragraph', text: string }`
- **heading**: `{ type: 'heading', text: string, level: 'h1'|'h2'|'h3' }`
- **image**: `{ type: 'image', url: string, alt: string, caption?: string }`
- **quote**: `{ type: 'quote', text: string, author?: string }`
- **list**: `{ type: 'list', items: {text}[], style: 'ordered'|'unordered' }`
- **code**: `{ type: 'code', code: string, language: string }`
- **rich-text**: `{ type: 'rich-text', text: string }` (Markdown-like)

### Migration Support

The system automatically migrates legacy articles:

```typescript
import { migrateLegacyArticle } from '@/types/articles-schema';

const legacyArticle = {
  id: '1',
  title: 'Old Article',
  blurb: 'Summary',
  imageUrl: 'https://...',
  // ... old format
};

const migrated = migrateLegacyArticle(legacyArticle);
// Returns Article | null (null if validation fails)
```

---

## Performance Targets

| Metric | Target | How Achieved |
|--------|--------|--------------|
| **App TTI** | ≤ 1.0s | AsyncStorage cache loads instantly |
| **Image LCP** | ≤ 1.2s | Cloudflare CDN + variants + prefetch |
| **JSON Size** | ≤ 300KB | Gzipped; paginate if larger |
| **Cache Hit Rate** | > 95% | ETag 304 responses |
| **Offline UX** | 100% | AsyncStorage fallback |

### Optimization Checklist

- [ ] JSON file < 300KB (use pagination if larger)
- [ ] Hero images use `hero` variant (1200w)
- [ ] List thumbnails use `thumb` variant (256w)
- [ ] Prefetch first 3 articles on list screen
- [ ] ETag caching enabled (304 Not Modified)
- [ ] Images have long cache headers (1 year)
- [ ] Lazy render long articles (virtualization)

---

## Security

### Token Scoping

- **Images Worker**: Uses Cloudflare Images API token with **minimal scopes**:
  - `Account.Cloudflare Images:Edit` (direct upload only)
  - Token never exposed to client (Worker generates signed URLs)

- **Content Worker**: Requires **bearer token** for POST:
  - Set via `wrangler secret put CONTENT_BEARER_TOKEN`
  - Editor stores in localStorage (HTTPS only)
  - Token validated on every POST request

### CORS Policy

- **Images Worker**:
  - `Access-Control-Allow-Origin`: Editor origin + localhost
  - `Access-Control-Allow-Methods`: POST, OPTIONS

- **Content Worker**:
  - **POST**: Editor origin + localhost
  - **GET**: `*` (public CDN)

### Rate Limiting

- **IP-based throttle**: 10 req/min (images), 30 req/min (content)
- Resets on Worker restart (in-memory)
- Can be upgraded to KV or Durable Objects for persistent limits

### Best Practices

- ✅ **Never commit secrets** to git
- ✅ **Use wrangler secrets** for all tokens
- ✅ **Rotate bearer tokens** periodically
- ✅ **Monitor Worker logs** for abuse
- ✅ **Use HTTPS** for editor (no mixed content)

---

## Troubleshooting

### Editor Shows "Configuration Required"

**Problem**: Worker URLs or bearer token not set.

**Solution**:
1. Click "Configure"
2. Enter Worker URLs from Cloudflare dashboard
3. Enter bearer token (from secrets)
4. Click "Save"

---

### Image Upload Fails

**Symptoms**:
- "Failed to get upload URL"
- "Image upload failed"

**Causes & Solutions**:

| Cause | Solution |
|-------|----------|
| Images Worker URL wrong | Check Cloudflare dashboard for correct URL |
| API token expired | Regenerate token, update with `wrangler secret put` |
| CORS blocked | Add editor origin to `EDITOR_ORIGIN` secret |
| Image too large (> 10MB) | Cloudflare Images limit; compress image |

---

### Publish to Cloud Fails

**Symptoms**:
- "Unauthorized"
- "Invalid token"

**Causes & Solutions**:

| Cause | Solution |
|-------|----------|
| Wrong bearer token | Check token matches `wrangler secret get CONTENT_BEARER_TOKEN` |
| CORS blocked | Add editor origin to `EDITOR_ORIGIN` secret |
| Schema validation failed | Check browser console for validation errors |
| R2 bucket not writable | Verify Worker has R2 binding in wrangler.toml |

---

### App Doesn't Show New Articles

**Symptoms**:
- Published articles not appearing in app
- Old data showing

**Causes & Solutions**:

| Cause | Solution |
|-------|----------|
| CDN_URL not updated | Update `CDN_URL` in `utils/articlesDataLoader.ts` to R2 public URL |
| Article marked as draft | Set `published: true` in editor |
| Cache stale | Force refresh: `loadArticles({ forceRefresh: true })` |
| ETag not changing | Check `articles.meta.json` has new ETag |

---

### Images Not Loading in App

**Symptoms**:
- Broken image icons
- 404 errors

**Causes & Solutions**:

| Cause | Solution |
|-------|----------|
| Wrong variant in URL | Check URL format: `https://imagedelivery.net/{account}/{id}/{variant}` |
| Image not public | Cloudflare Images must have "Public" access enabled |
| CORS issue | Images should have CORS enabled by default |
| Network offline | Check if `fromCache: true` in load result |

---

## Rollback Procedure

If a bad publish goes live:

### Option 1: Rollback via KV (Requires KV setup)

```bash
# List recent versions
wrangler kv:key list --namespace-id=YOUR_KV_ID --prefix="latest:"

# Get previous version key
wrangler kv:key get latest:articles --namespace-id=YOUR_KV_ID

# Manually update pointer to previous key
wrangler kv:key put latest:articles '{"key":"public/data/articles-backup.json","etag":"..."}' --namespace-id=YOUR_KV_ID
```

### Option 2: Manual R2 Restore

```bash
# Download previous version (if versioning enabled)
wrangler r2 object get articles-storage/public/data/articles.json --version-id=PREVIOUS_VERSION

# Re-upload
wrangler r2 object put articles-storage/public/data/articles.json --file=articles-backup.json
```

### Option 3: Re-publish from Editor

1. Load local JSON backup
2. Remove/fix problematic article
3. Publish again

---

## Monitoring

### Key Metrics to Track

- **Worker Errors**: Cloudflare dashboard → Workers → Logs
- **R2 Usage**: Cloudflare dashboard → R2 → Storage usage
- **Image Bandwidth**: Cloudflare dashboard → Images → Analytics
- **App Crash Rate**: Sentry/Expo crash reports
- **Cache Hit Rate**: Analytics on 304 responses

### Health Check

Run this in app to verify system:

```typescript
import { getCacheStats } from '@/utils/articlesDataLoader';

const stats = await getCacheStats();
console.log(stats);
// {
//   hasCachedData: true,
//   articlesCount: 10,
//   schemaVersion: 1,
//   updatedAt: "2024-01-15T10:00:00Z",
//   cacheSize: 45678 (bytes)
// }
```

---

## Cost Estimates

Based on Cloudflare pricing (as of 2024):

| Service | Free Tier | Expected Cost |
|---------|-----------|---------------|
| **Workers** | 100k req/day | $0 (well within free tier) |
| **R2 Storage** | 10GB | $0 (articles.json ~ 300KB) |
| **R2 Reads** | 10M/month | $0 (cacheable) |
| **Cloudflare Images** | None | $5/mo + $1/1000 images + $1/100k delivers |

**Estimated monthly cost**: ~$10-20 for small-to-medium sites.

---

## Next Steps

### Phase 2 Enhancements (Future)

- [ ] **Pagination**: Split large article sets into pages
- [ ] **Search API**: Full-text search with Workers + KV
- [ ] **Image Optimization**: Auto-generate blurhash on upload
- [ ] **Draft Preview**: Preview unpublished articles in app (dev mode)
- [ ] **Analytics**: Track article views, time-on-page
- [ ] **Comments**: Add comment system (Supabase integration)
- [ ] **Push Notifications**: Notify users of new articles

---

## Support

For issues or questions:

1. Check [Troubleshooting](#troubleshooting) section
2. Review Cloudflare Workers logs
3. Check browser console (editor) or Expo logs (app)
4. Verify all secrets are set: `wrangler secret list`

---

**Last Updated**: October 2024  
**Schema Version**: 1  
**System Status**: ✅ Production Ready

