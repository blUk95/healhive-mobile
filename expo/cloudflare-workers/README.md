# Cloudflare Workers Deployment Guide

This directory contains Cloudflare Workers for the production-ready Articles system.

## Prerequisites

1. **Cloudflare Account** with:
   - R2 Storage enabled
   - Cloudflare Images enabled
   - A domain (optional, can use workers.dev subdomain)

2. **Wrangler CLI** installed:
   ```bash
   npm install -g wrangler
   wrangler login
   ```

## Setup Steps

### 1. Create R2 Bucket

```bash
wrangler r2 bucket create articles-storage
```

### 2. Create KV Namespace (Optional, for rollbacks)

```bash
wrangler kv:namespace create "ARTICLES_KV"
# Note the namespace ID returned
```

### 3. Set Secrets

```bash
# For Images Worker
wrangler secret put CLOUDFLARE_ACCOUNT_ID
# Enter your Cloudflare account ID

wrangler secret put CLOUDFLARE_IMAGES_TOKEN
# Enter a token with Cloudflare Images write permissions
# Create at: https://dash.cloudflare.com/profile/api-tokens

wrangler secret put EDITOR_ORIGIN
# Enter your editor's origin, e.g., https://yourdomain.com

# For Content Worker
wrangler secret put CONTENT_BEARER_TOKEN
# Generate a strong random token (save this for the editor config)

wrangler secret put EDITOR_ORIGIN
# Same as above
```

### 4. Update wrangler.toml

Edit `wrangler.toml` and:
- Update `routes` with your actual domain
- Add KV namespace ID if using KV
- Configure R2 bucket binding

### 5. Deploy Workers

```bash
# Deploy Images Worker
wrangler deploy worker-images.ts

# Deploy Content Worker
wrangler deploy worker-content.ts
```

### 6. Configure Cloudflare Images Variants

In the Cloudflare dashboard:
1. Go to Images → Variants
2. Create these variants:
   - `thumb`: width 256px
   - `card`: width 640px
   - `hero`: width 1200px
   - `full`: flexible (original)

Enable auto-format (WebP/AVIF) and set cache TTL to max.

## API Endpoints

After deployment, your workers will be available at:

### Images Worker
- **POST** `/images/direct-upload`
  - Returns signed upload URL
  - No authentication required (rate-limited by IP)
  - CORS enabled for editor origin

### Content Worker
- **POST** `/content/articles`
  - Requires `Authorization: Bearer <token>`
  - Validates and saves articles to R2
  - Returns checksum and ETag

- **GET** `/content/articles`
  - Public endpoint
  - Supports `If-None-Match` header for 304 responses
  - Returns articles.json with ETag

## Testing

Test locally with:
```bash
wrangler dev worker-images.ts
# or
wrangler dev worker-content.ts
```

Test uploads:
```bash
# Get signed URL
curl -X POST https://your-worker.workers.dev/images/direct-upload

# Use the returned uploadUrl to POST your image file
```

Test content:
```bash
# POST articles (requires token)
curl -X POST https://your-worker.workers.dev/content/articles \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d @articles.json

# GET articles
curl https://your-worker.workers.dev/content/articles
```

## Security Checklist

- [ ] Secrets set via `wrangler secret put` (never in code)
- [ ] CORS restricted to editor origin
- [ ] Bearer token required for POST /content/articles
- [ ] Rate limiting enabled
- [ ] R2 bucket not publicly writable
- [ ] Cloudflare Images token has minimal scopes

## Troubleshooting

- **401 Unauthorized**: Check bearer token is correct
- **429 Rate Limited**: Wait 1 minute or adjust limits in code
- **CORS errors**: Verify EDITOR_ORIGIN secret matches your editor's origin
- **R2 errors**: Check bucket name and binding in wrangler.toml

## Costs

- **R2**: Free tier: 10GB storage, 1M Class A ops, 10M Class B ops/month
- **Workers**: Free tier: 100k requests/day
- **Cloudflare Images**: $5/month + $1/1000 images stored + $1/100k delivers

Production usage should fit well within free tiers for small-to-medium sites.

