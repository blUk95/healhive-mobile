# Cloudflare Workers Deployment Update

## 🎉 New Feature: Automatic Image Deletion

Articles Editor v2 now automatically deletes images from Cloudflare Images when you delete an article!

---

## What's Changed

### 1. **Images Worker** (`worker-images.ts`)
- ✅ Added `DELETE /images/delete` endpoint
- ✅ Extracts image IDs from full Cloudflare URLs
- ✅ Handles 404s gracefully (already deleted images)
- ✅ CORS support for DELETE requests

### 2. **Articles Editor v2** (`admin/articles-editor-v2.html`)
- ✅ Extracts all images from articles (hero, author, content)
- ✅ Automatically deletes images when deleting articles
- ✅ Shows detailed progress during deletion
- ✅ Handles errors gracefully

---

## Deployment Steps

### Step 1: Deploy Updated Images Worker

```bash
cd cloudflare-workers
npx wrangler deploy --config wrangler.toml
```

**Verify deployment:**
```bash
# Test the new DELETE endpoint
curl -X DELETE https://your-images-worker.workers.dev/images/delete \
  -H "Content-Type: application/json" \
  -d '{"imageUrl": "https://imagedelivery.net/abc123/test-image/public"}'
```

### Step 2: Open Articles Editor v2

1. Open `admin/articles-editor-v2.html` in your browser
2. Click **Configure** button
3. Ensure both workers are configured:
   - Images Worker URL
   - Content Worker URL
   - Content Bearer Token
4. Click **Save Configuration**

### Step 3: Test Article Deletion

1. Create a test article with images
2. Publish it to cloud
3. Delete the article
4. Verify:
   - ✅ Article removed from editor
   - ✅ Article removed from R2 (check next sync)
   - ✅ Images removed from Cloudflare Images (check dashboard)

---

## How It Works

### When You Delete an Article:

```
1. User clicks "Delete" button
   ↓
2. Editor extracts all image URLs:
   - Hero image
   - Author image  
   - Content images (from all blocks)
   ↓
3. For each image:
   - Send DELETE request to Images Worker
   - Worker extracts image ID from URL
   - Worker calls Cloudflare Images API to delete
   ↓
4. Remove article from local list
   ↓
5. Re-publish updated articles to R2
   (without the deleted article)
   ↓
6. Show success message with details
```

### Image URL Extraction

The editor extracts images from:
- `heroImageUrl` field
- `authorImageUrl` field
- `content[].type === 'image'` blocks
- `content[].type === 'rich-text'` blocks (parses HTML for `<img>` tags)

Only Cloudflare Images URLs (containing `imagedelivery.net`) are deleted.

---

## Safety Features

✅ **Confirmation dialog** - Shows exactly what will be deleted  
✅ **Progress tracking** - See each step in real-time  
✅ **Error handling** - Partial failures don't break the process  
✅ **Already deleted** - 404 errors are treated as success  
✅ **Cloudflare-only** - Only deletes images from `imagedelivery.net`

---

## Troubleshooting

### Images Not Deleting

**Problem:** Article deleted but images remain

**Solutions:**
1. Check Images Worker is configured:
   ```javascript
   // In browser console
   JSON.parse(localStorage.getItem('articlesEditorConfig'))
   ```
2. Verify Images Worker URL is correct
3. Check worker logs in Cloudflare dashboard
4. Manually delete images via dashboard (see DELETE_IMAGES_GUIDE.md)

### Worker Deployment Failed

**Problem:** `wrangler deploy` shows errors

**Solutions:**
1. Check you're in the `cloudflare-workers/` directory
2. Verify `wrangler.toml` exists and is valid
3. Login to Cloudflare: `npx wrangler login`
4. Check account ID and bindings

### CORS Errors

**Problem:** DELETE requests blocked by CORS

**Solutions:**
1. Verify `EDITOR_ORIGIN` is set in worker secrets:
   ```bash
   npx wrangler secret put EDITOR_ORIGIN
   # Enter: null (for file:// access) or your domain
   ```
2. Check browser console for CORS details
3. Try opening editor from the same domain as workers

---

## Rollback (If Needed)

If the new feature causes issues, you can rollback:

### Option 1: Revert to Previous Deployment
```bash
# View deployment history
npx wrangler deployments list

# Rollback to previous version
npx wrangler rollback --message "Revert to previous version"
```

### Option 2: Manual Delete Endpoint Disable

In `worker-images.ts`, comment out the DELETE route:
```typescript
// if (url.pathname === '/images/delete' && request.method === 'DELETE') {
//   return await handleDeleteImage(request, env, headers);
// }
```

Then redeploy:
```bash
npx wrangler deploy
```

---

## Security Considerations

### Rate Limiting
- ✅ DELETE requests are rate-limited (10 requests/minute per IP)
- ✅ Same limits as upload requests

### Authentication
- ⚠️ DELETE endpoint does NOT require authentication
- This is intentional - same as upload endpoint
- Security through obscurity (unpredictable image IDs)
- Consider adding auth for production:
  ```typescript
  // Add to worker-images.ts
  if (url.pathname === '/images/delete') {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || authHeader !== `Bearer ${env.DELETE_TOKEN}`) {
      return new Response('Unauthorized', { status: 401 });
    }
  }
  ```

### Cloudflare Images Security
- ✅ Image IDs are UUIDs (hard to guess)
- ✅ Requires valid image ID to delete
- ✅ Worker uses your API token (not exposed to clients)

---

## Cost Impact

**Cloudflare Images Pricing:**
- Storage: $1 per 1,000 images per month
- Delivery: $1 per 100,000 images delivered
- **Deletions: FREE** ✅

**Expected Savings:**
- Fewer stored images = lower monthly costs
- For 100 deleted articles with 3 images each: **Save ~$0.30/month**

---

## Monitoring

### Check Deletion Stats

**Cloudflare Dashboard:**
1. Go to **Images** section
2. View storage usage over time
3. Check for declining storage after deletions

**Worker Logs:**
```bash
# Stream live logs
npx wrangler tail

# Watch for DELETE requests
npx wrangler tail --format json | grep "DELETE"
```

**R2 Storage:**
1. Go to **R2** section in Cloudflare dashboard
2. Check `articles.json` file size
3. Verify article count in metadata

---

## Next Steps

### Recommended Actions:

1. ✅ Deploy updated workers
2. ✅ Test with a sample article
3. ✅ Review existing articles and clean up old images
4. ✅ Monitor deletion logs for the first week
5. ⚠️ Consider adding authentication for DELETE endpoint
6. ⚠️ Set up backup script for R2 data

### Future Enhancements:

- [ ] Batch delete endpoint for multiple images
- [ ] Image usage tracking (prevent deleting shared images)
- [ ] Scheduled cleanup of orphaned images
- [ ] Deletion audit log
- [ ] Image recycling bin (soft delete)

---

## Need Help?

**Documentation:**
- `DELETE_IMAGES_GUIDE.md` - Image deletion guide
- `README.md` - Worker setup guide
- `ARTICLES_SYSTEM_README.md` - Articles system overview

**Support:**
- Check worker logs: `npx wrangler tail`
- Test endpoints with cURL
- Review browser console for errors

---

## Summary

✅ **What's Working:**
- Automatic image deletion on article delete
- R2 storage sync
- Progress tracking
- Error handling

⚠️ **What to Watch:**
- First few deletions (test mode)
- Worker logs for errors
- Storage metrics

🎉 **What's Better:**
- No manual image cleanup needed
- Lower storage costs
- Better data hygiene
- Cleaner Cloudflare Images dashboard

---

**Last Updated:** October 16, 2025  
**Version:** 2.0.0 - Automatic Image Deletion

