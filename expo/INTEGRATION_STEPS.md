# React Native App Integration Steps

## Current Status
✅ Cloudflare Workers deployed  
✅ Articles can be published to R2  
❌ **App not yet integrated** (still using local JSON)

---

## Step 1: Enable R2 Public Access

1. Go to: https://dash.cloudflare.com
2. Click **R2** in the left sidebar
3. Click on **articles-storage** bucket
4. Click **Settings** tab
5. Scroll to **Public Access**
6. Click **"Connect Domain"** or **"Allow Access"**
7. Choose **"R2.dev subdomain"** (easiest option)
8. Copy the public URL (will look like: `https://pub-xxxxx.r2.dev`)

**Your public URL will be**: `https://pub-xxxxx.r2.dev/public/data/articles.json`

---

## Step 2: Update the CDN URL in Your App

Edit this file:
```
utils/articlesDataLoader.ts
```

Find line 15:
```typescript
const CDN_URL = 'https://your-r2-public-domain.com/data/articles.json';
```

Replace with your actual R2 public URL:
```typescript
const CDN_URL = 'https://pub-xxxxx.r2.dev/public/data/articles.json';
```

---

## Step 3: Replace ArticlesList Component

### Option A: Update Existing Articles Screen

In your `app/(tabs)/articles.tsx` (or wherever you display articles):

**Replace:**
```typescript
import { ArticlesList } from '@/components/ArticlesList';

// ...
<ArticlesList onArticlePress={handleArticlePress} />
```

**With:**
```typescript
import { ArticlesListV2 } from '@/components/ArticlesListV2';

// ...
<ArticlesListV2 onArticlePress={handleArticlePress} />
```

### Option B: Gradual Migration

Keep both and add a toggle:
```typescript
const [useNewSystem, setUseNewSystem] = useState(true);

return (
  <View>
    {useNewSystem ? (
      <ArticlesListV2 onArticlePress={handleArticlePress} />
    ) : (
      <ArticlesList onArticlePress={handleArticlePress} />
    )}
  </View>
);
```

---

## Step 4: Add Prefetch on App Launch

In your main app file (`app/_layout.tsx` or `app/index.tsx`):

```typescript
import { prefetchArticles } from '@/utils/articlesDataLoader';

// Inside your component:
useEffect(() => {
  // Prefetch articles in background on app launch
  prefetchArticles();
}, []);
```

---

## Step 5: Test in Simulator

1. **Restart your app**:
   ```bash
   # Kill the app in simulator (Cmd+Q)
   # Then restart:
   npm run ios
   # or
   npm run android
   ```

2. **Check console logs** - you should see:
   ```
   [ArticlesDataLoader] Fetching from CDN...
   [ArticlesDataLoader] Loaded X articles from cloud
   ```

3. **Go to Articles tab** - your published articles should appear!

---

## Step 6: Verify It's Working

### Test Checklist:
- [ ] App loads articles from cloud (not local JSON)
- [ ] Newly published articles appear after pull-to-refresh
- [ ] App works offline (shows cached articles)
- [ ] Images load from Cloudflare CDN
- [ ] No console errors

### How to Verify:
1. **Publish a new article** from editor
2. **Open app** → Go to Articles
3. **Pull to refresh** (drag down on list)
4. **New article appears!** ✅

---

## Troubleshooting

### "No articles showing"

**Check:**
1. CDN_URL is correct in `articlesDataLoader.ts`
2. At least one article is published (checked "Published" in editor)
3. R2 public access is enabled
4. You can access the URL in browser: `https://pub-xxxxx.r2.dev/public/data/articles.json`

### "Articles still showing old local data"

**Fix:**
1. Make sure you're using `ArticlesListV2` (not old `ArticlesList`)
2. Clear app data:
   ```bash
   # iOS Simulator
   xcrun simctl uninstall booted com.yourapp.id
   npm run ios
   
   # Android
   adb uninstall com.yourapp.id
   npm run android
   ```

### "Images not loading"

**Check:**
1. Images are uploaded via editor (using signed URL feature)
2. Image URLs are Cloudflare Images URLs: `https://imagedelivery.net/...`
3. No CORS errors in console

---

## Quick Summary

```bash
# 1. Enable R2 public access (in Cloudflare dashboard)
# 2. Get your public URL: https://pub-xxxxx.r2.dev

# 3. Update CDN_URL
code utils/articlesDataLoader.ts
# Change line 15 to your actual R2 URL

# 4. Update articles screen to use ArticlesListV2
code app/(tabs)/articles.tsx

# 5. Restart app
npm run ios

# 6. Test: Publish article → Pull to refresh → Should appear!
```

---

## After Integration

Once this is working, your workflow will be:

1. **Editor**: Create/edit article → Click "☁️ Publish to Cloud"
2. **App**: Pull to refresh (or restart) → Article appears instantly!

No more manual file copying! 🎉

---

## Timeline

- **Setup**: 10-15 minutes
- **Testing**: 5 minutes
- **Total**: ~20 minutes

---

## Need Help?

If stuck, check:
1. Browser console (editor)
2. React Native console (app)
3. Cloudflare R2 dashboard (verify file exists)
4. Test the CDN URL directly in browser

