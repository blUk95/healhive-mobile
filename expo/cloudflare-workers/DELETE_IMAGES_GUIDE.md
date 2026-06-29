# How to Delete Images from Cloudflare Images

✅ **As of the latest update:** When you delete an article in the Articles Editor v2, images are **automatically deleted** from Cloudflare Images!

This guide covers the automatic process and manual alternatives if needed.

---

## Automatic Deletion (Recommended)

The Articles Editor v2 now automatically handles image deletion when you delete an article:

1. **Delete an article** in the editor
2. The editor will:
   - Extract all images (hero, author, and content images)
   - Delete each image from Cloudflare Images
   - Remove the article from R2 storage
   - Show detailed progress
3. All images are permanently removed!

**Requirements:**
- Images Worker must be configured in the editor
- Both Images Worker URL and Content Worker URL must be set

---

## Option 1: Via Cloudflare Dashboard (Easiest)

1. Go to: https://dash.cloudflare.com
2. Click **Images** in the left sidebar
3. Find the image you want to delete (search by date or scroll)
4. Click the **three dots (⋮)** on the image
5. Click **Delete**
6. Confirm

---

## Option 2: Via Wrangler CLI

### Delete a Single Image

```bash
# Get the image ID from the article (looks like: abc123-def456-ghi789)
IMAGE_ID="your-image-id-here"

# Delete it
npx wrangler images delete $IMAGE_ID
```

### List All Images

```bash
# See all images in your account
npx wrangler images list
```

---

## Option 3: Via API (Advanced)

✅ **Now implemented!** The Images Worker includes a DELETE endpoint:

**Endpoint:** `DELETE /images/delete`

**Request Body:**
```json
{
  "imageUrl": "https://imagedelivery.net/abc123/xyz789/public"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Image deleted successfully",
  "imageId": "xyz789"
}
```

This is automatically used by the Articles Editor v2 when deleting articles.

---

## Important Notes

⚠️ **Before deleting images:**
- Check if the image is used in other articles
- Images are cheap to store ($1/1000 images/month)
- You can't recover deleted images

✅ **Safe to delete if:**
- You're sure the image isn't used anywhere else
- The article using it has been deleted
- You have a backup/source file

❌ **Don't delete if:**
- Image might be used in multiple articles
- You're not sure where it's used
- It's a frequently reused image (like author photos)

---

## Cost Considerations

**Cloudflare Images Pricing:**
- Storage: $1 per 1,000 images per month
- Delivery: $1 per 100,000 images delivered

For most use cases, it's **cheaper to keep unused images** than to spend time managing deletions. Only clean up if you have hundreds of unused images.

---

## Quick Cleanup Script

If you have many images to delete, create a script:

```bash
#!/bin/bash
# delete-images.sh

# List of image IDs to delete (one per line)
IMAGE_IDS=(
  "abc123-def456-ghi789"
  "xyz789-uvw456-rst123"
  # Add more IDs here
)

for id in "${IMAGE_IDS[@]}"; do
  echo "Deleting image: $id"
  npx wrangler images delete "$id"
  sleep 1  # Rate limiting
done

echo "✅ Done!"
```

Make it executable:
```bash
chmod +x delete-images.sh
./delete-images.sh
```

---

## Recommendation

**For small sites (< 100 articles):**
- Don't worry about deleting images
- Cost is minimal ($0-5/month)
- Keep for potential reuse

**For large sites (> 500 articles):**
- Implement image tracking
- Delete unused images quarterly
- Consider building the delete worker endpoint

