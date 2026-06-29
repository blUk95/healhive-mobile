# Quick Setup Guide: Production-Ready Articles System

This guide will get your articles system from zero to production in ~30 minutes.

## Prerequisites

- [ ] Cloudflare account (free tier is fine)
- [ ] Node.js 18+ installed
- [ ] Wrangler CLI: `npm install -g wrangler`
- [ ] Text editor

---

## Step 1: Cloudflare Setup (10 minutes)

### 1.1 Login to Wrangler

```bash
wrangler login
```

### 1.2 Enable Cloudflare Images

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Select your account
3. Navigate to **Images**
4. Click "Enable Cloudflare Images" (if not already enabled)

### 1.3 Create R2 Bucket

```bash
cd cloudflare-workers
wrangler r2 bucket create articles-storage
```

### 1.4 Create KV Namespace (Optional, for rollbacks)

```bash
wrangler kv:namespace create "ARTICLES_KV"
```

Copy the namespace ID that's returned. You'll need it later.

### 1.5 Configure Image Variants

In Cloudflare Dashboard:
1. Go to **Images** → **Variants**
2. Create these 4 variants:

| Name | Width | Fit | Format |
|------|-------|-----|--------|
| `thumb` | 256 | scale-down | auto |
| `card` | 640 | scale-down | auto |
| `hero` | 1200 | scale-down | auto |
| `full` | flexible | - | auto |

3. Enable **Auto-format** (WebP/AVIF) globally
4. Set **Cache TTL** to 1 year (31536000 seconds)

---

## Step 2: Deploy Workers (10 minutes)

### 2.1 Update wrangler.toml

Edit `cloudflare-workers/wrangler.toml`:

```toml
# Update these lines:
name = "articles-images-worker"

# If you have a custom domain, add routes:
routes = [
  { pattern = "yourdomain.com/images/*", zone_name = "yourdomain.com" }
]

# For content worker section, uncomment and add:
[[r2_buckets]]
binding = "ARTICLES_BUCKET"
bucket_name = "articles-storage"

# If using KV, uncomment and add your namespace ID:
[[kv_namespaces]]
binding = "ARTICLES_KV"
id = "YOUR_KV_NAMESPACE_ID_HERE"
```

### 2.2 Set Secrets

```bash
# Get your Cloudflare Account ID
# Found in: Dashboard → Workers & Pages → right sidebar
wrangler secret put CLOUDFLARE_ACCOUNT_ID
# Paste your account ID

# Create an API token for Cloudflare Images
# Go to: https://dash.cloudflare.com/profile/api-tokens
# Create Token → Use template "Edit Cloudflare Images"
# Permissions: Account.Cloudflare Images:Edit
wrangler secret put CLOUDFLARE_IMAGES_TOKEN
# Paste the token

# Set editor origin (use your actual domain or localhost for dev)
wrangler secret put EDITOR_ORIGIN
# Enter: https://yourdomain.com
# (or http://localhost:3000 for local testing)

# Generate a secure bearer token for content API
# Run: openssl rand -hex 32
# Or use: https://www.random.org/strings/
wrangler secret put CONTENT_BEARER_TOKEN
# Paste your generated token (SAVE THIS - you'll need it in the editor!)
```

### 2.3 Deploy Both Workers

```bash
wrangler deploy worker-images.ts
# Note the URL returned (e.g., https://articles-images-worker.your-name.workers.dev)

wrangler deploy worker-content.ts
# Note the URL returned (e.g., https://articles-content-worker.your-name.workers.dev)
```

### 2.4 Configure R2 Public Access

1. Go to Cloudflare Dashboard → **R2**
2. Click on `articles-storage` bucket
3. Click **Settings** → **Public Access**
4. Click "**Allow Access**"
5. Set public URL path: `public/*`
6. Copy the **Public R2 URL** (e.g., `https://pub-xxxxx.r2.dev`)

---

## Step 3: Update React Native App (5 minutes)

### 3.1 Update CDN URL

Edit `utils/articlesDataLoader.ts`:

```typescript
// Line 15 - Update with your R2 public URL
const CDN_URL = 'https://pub-xxxxx.r2.dev/data/articles.json';
```

### 3.2 Update Article Component Usage

In your articles screen (e.g., `app/(tabs)/articles.tsx`):

```typescript
// Replace old import
// import { ArticlesList } from '@/components/ArticlesList';

// With new import
import { ArticlesListV2 } from '@/components/ArticlesListV2';

// Use the new component
<ArticlesListV2 onArticlePress={handleArticlePress} />
```

### 3.3 Add Prefetch to App Launch

Edit `app/_layout.tsx` (or your main app file):

```typescript
import { prefetchArticles } from '@/utils/articlesDataLoader';

useEffect(() => {
  // Prefetch articles in background on app launch
  prefetchArticles();
}, []);
```

---

## Step 4: Configure Editor (3 minutes)

### 4.1 Open Editor

Open `admin/articles-editor-v2.html` in your browser.

### 4.2 Click "Configure"

Enter the following:

| Field | Value | Where to Find |
|-------|-------|---------------|
| **Images Worker URL** | `https://articles-images-worker.YOUR_NAME.workers.dev` | From Step 2.3 (first deploy) |
| **Content Worker URL** | `https://articles-content-worker.YOUR_NAME.workers.dev` | From Step 2.3 (second deploy) |
| **Content Bearer Token** | The token you generated in Step 2.2 | From `openssl rand -hex 32` or your password manager |

### 4.3 Click "Save Configuration"

The banner should turn green: "✅ Fully Configured"

---

## Step 5: Create Your First Article (5 minutes)

### 5.1 Click "+ New Article"

### 5.2 Fill in Required Fields

- **Title**: "Welcome to Your Healing Journey"
- **Slug**: "welcome-to-your-healing-journey"
- **Summary**: "Start your recovery with confidence. This guide will help you understand what to expect and how to make the most of your healing journey."
- **Author Name**: Your name
- **Reading Time**: 5 minutes

### 5.3 Upload Hero Image

1. Click "📤 Upload Hero Image"
2. Select an image (< 3MB recommended)
3. Wait for upload to complete
4. URL will auto-fill

### 5.4 Add Content

Click the paragraph block and write a few paragraphs. You can add more blocks:
- Headings (for sections)
- Lists (bullet points or numbered)
- Quotes (pull quotes)
- Images (more visuals)

### 5.5 Publish

1. Check the "**Published**" checkbox (drafts won't show in app)
2. Click "**☁️ Publish to Cloud**"
3. Wait for success message

---

## Step 6: Test in App (2 minutes)

### 6.1 Restart Your App

```bash
npm run start
# Or if already running, shake device → Reload
```

### 6.2 Navigate to Articles

Go to the Articles tab/screen.

### 6.3 Verify

You should see:
- ✅ Your new article with the uploaded hero image
- ✅ Fast load time (< 1 second)
- ✅ Images load smoothly with placeholders

### 6.4 Test Offline

1. Enable Airplane Mode
2. Force close app
3. Reopen app
4. Navigate to Articles
5. ✅ Should still show articles (from cache)

---

## Troubleshooting

### Editor Shows "Configuration Required"

**Fix**: Click "Configure" and verify all 3 fields are filled correctly.

### Image Upload Fails

**Possible causes**:
- Wrong Images Worker URL → Check Step 4.2
- Wrong Cloudflare Account ID → Check `wrangler secret list`
- API token expired → Regenerate token in Cloudflare dashboard

**Test Worker Directly**:
```bash
curl -X POST https://articles-images-worker.YOUR_NAME.workers.dev/images/direct-upload
# Should return: {"success":true,"uploadUrl":"..."}
```

### Publish to Cloud Fails (401/403)

**Fix**: Bearer token mismatch.

1. Get the actual token:
   ```bash
   wrangler secret get CONTENT_BEARER_TOKEN
   ```
2. Update in editor config (match exactly, including case)

### App Doesn't Show New Articles

**Possible causes**:
1. **CDN_URL wrong** → Verify it matches your R2 public URL (Step 2.4)
2. **Article is draft** → Check "Published" checkbox in editor
3. **Cache not updating** → Force refresh:
   ```typescript
   loadArticles({ forceRefresh: true })
   ```

**Test CDN Directly**:
```bash
curl https://pub-xxxxx.r2.dev/data/articles.json
# Should return JSON with your articles
```

### Images Don't Load in App

**Fix**: Check image URL format.

In app logs, you should see URLs like:
```
https://imagedelivery.net/YOUR_ACCOUNT_ID/IMAGE_ID/card
```

If URLs are different, your Cloudflare Images upload may have failed. Re-upload in editor.

---

## Verification Checklist

After setup, verify:

- [ ] **Editor**: Configuration banner is green
- [ ] **Editor**: Can upload images (see success message)
- [ ] **Editor**: Can publish to cloud (see checksum in success)
- [ ] **CDN**: Can access `https://pub-xxxxx.r2.dev/data/articles.json` in browser
- [ ] **App**: Articles load on launch (< 1s)
- [ ] **App**: Images display correctly with smooth loading
- [ ] **App**: Works offline (after initial load)
- [ ] **App**: Pull-to-refresh fetches updates

---

## Next Steps

### Migrate Existing Articles

If you have articles in the old format:

1. Open `admin/articles-editor-v2.html`
2. Click "📂 Load Local JSON"
3. Select your existing `data/articles.json`
4. Articles will auto-migrate to new schema
5. Review each article (check hero images)
6. Click "☁️ Publish to Cloud"

### Set Up Custom Domain (Optional)

Instead of `*.workers.dev` URLs:

1. Add a domain to Cloudflare
2. In wrangler.toml, add routes:
   ```toml
   routes = [
     { pattern = "yourdomain.com/api/images/*", zone_name = "yourdomain.com" }
   ]
   ```
3. Redeploy workers
4. Update editor config with new URLs

### Monitor Usage

- **Worker Logs**: Cloudflare Dashboard → Workers → Logs
- **R2 Usage**: Dashboard → R2 → articles-storage
- **Images Usage**: Dashboard → Images → Analytics

---

## Cost Estimate

Based on typical usage (100 articles, 1000 daily active users):

| Service | Usage | Cost |
|---------|-------|------|
| Workers | ~50k requests/day | Free (within 100k limit) |
| R2 Storage | ~300KB JSON | Free (within 10GB limit) |
| R2 Reads | ~30k/month | Free (within 10M limit) |
| Cloudflare Images | 100 images + 100k delivers/month | ~$6/month |

**Total**: ~$5-10/month

---

## Support

- 📖 Full documentation: `CONTENT.md`
- 🔧 Troubleshooting: `CONTENT.md#troubleshooting`
- 🐛 Issues: Check Cloudflare Worker logs
- 💬 Questions: Review schema in `types/articles-schema.ts`

---

**Setup Complete! 🎉**

You now have a production-ready articles system with:
- ✅ No manual file copying
- ✅ Secure image uploads
- ✅ Fast, cached delivery
- ✅ Offline support
- ✅ Schema validation
- ✅ Auto-rollback capability

Enjoy publishing content! 📝

