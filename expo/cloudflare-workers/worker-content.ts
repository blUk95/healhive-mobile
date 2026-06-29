/**
 * Cloudflare Worker B: Content Management
 * 
 * Handles POST/GET of articles.json to/from R2
 * Validates against schema, generates checksums, manages ETags
 * 
 * Deploy: wrangler deploy
 * Routes:
 *   POST /content/articles - Update articles (requires bearer token)
 *   GET /content/articles - Fetch articles (public, with ETag support)
 */

interface Env {
  ARTICLES_BUCKET: R2Bucket; // Bound R2 bucket
  ARTICLES_KV: KVNamespace; // Optional KV for rollback pointers
  CONTENT_BEARER_TOKEN: string; // Secret for POST authentication
  EDITOR_ORIGIN: string;
}

// Simple IP-based rate limiting
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60000;
const RATE_LIMIT_MAX_REQUESTS = 30;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  entry.count++;
  return true;
}

function corsHeaders(origin: string, allowedOrigin: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, If-None-Match',
    'Access-Control-Max-Age': '86400',
  };

  if (
    origin === allowedOrigin || 
    origin.includes('localhost') || 
    origin.includes('127.0.0.1') ||
    origin === 'null' || // For file:// protocol
    allowedOrigin === 'null' // If explicitly configured to allow file:// access
  ) {
    headers['Access-Control-Allow-Origin'] = origin === 'null' ? 'null' : origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  } else {
    // For GET requests, allow all origins (public CDN)
    headers['Access-Control-Allow-Origin'] = '*';
  }

  return headers;
}

/**
 * Calculate SHA-256 checksum
 */
async function calculateChecksum(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Validate articles payload against schema
 * Simplified validation - full schema validation should use the Zod schema
 */
function validateArticlesPayload(data: any): { valid: boolean; error?: string } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Invalid payload' };
  }

  if (!Array.isArray(data.articles)) {
    return { valid: false, error: 'Missing articles array' };
  }

  for (const article of data.articles) {
    if (!article.id || !article.title || !Array.isArray(article.content)) {
      return { valid: false, error: `Invalid article: ${article.id || 'unknown'}` };
    }
  }

  return { valid: true };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const headers = corsHeaders(origin, env.EDITOR_ORIGIN);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    // Check rate limit
    const clientIP = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!checkRateLimit(clientIP)) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    try {
      if (url.pathname === '/content/articles') {
        if (request.method === 'POST') {
          return await handlePostArticles(request, env, headers);
        } else if (request.method === 'GET') {
          return await handleGetArticles(request, env, headers);
        }
      }

      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    } catch (error: any) {
      console.error('Worker error:', error);
      return new Response(JSON.stringify({ error: 'Internal server error', details: error.message }), {
        status: 500,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }
  },
};

/**
 * POST /content/articles
 * Update articles.json in R2
 */
async function handlePostArticles(request: Request, env: Env, headers: Record<string, string>): Promise<Response> {
  // Check bearer token
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  const token = authHeader.substring(7);
  if (token !== env.CONTENT_BEARER_TOKEN) {
    return new Response(JSON.stringify({ error: 'Invalid token' }), {
      status: 403,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  // Parse and validate payload
  let articlesData;
  try {
    articlesData = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  const validation = validateArticlesPayload(articlesData);
  if (!validation.valid) {
    return new Response(JSON.stringify({ error: validation.error }), {
      status: 400,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  // Add metadata
  const now = new Date().toISOString();
  const schemaVersion = articlesData.schemaVersion || 1;

  const fileContent = JSON.stringify({
    articles: articlesData.articles,
    schemaVersion,
    updatedAt: now,
  }, null, 2);

  // Calculate checksum
  const checksum = await calculateChecksum(fileContent);
  const etag = `"${checksum}"`;

  try {
    // Write to R2
    await env.ARTICLES_BUCKET.put('public/data/articles.json', fileContent, {
      httpMetadata: {
        contentType: 'application/json',
        cacheControl: 'public, max-age=60',
      },
      customMetadata: {
        etag,
        checksum,
        updatedAt: now,
      },
    });

    // Write checksum file
    await env.ARTICLES_BUCKET.put('public/data/articles.checksum', checksum, {
      httpMetadata: {
        contentType: 'text/plain',
      },
    });

    // Write metadata file
    const metadata = {
      updatedAt: now,
      schemaVersion,
      etag,
      checksum,
      articlesCount: articlesData.articles.length,
    };

    await env.ARTICLES_BUCKET.put('public/data/articles.meta.json', JSON.stringify(metadata, null, 2), {
      httpMetadata: {
        contentType: 'application/json',
      },
    });

    // Optional: Update KV pointer for rollbacks
    if (env.ARTICLES_KV) {
      await env.ARTICLES_KV.put('latest:articles', JSON.stringify({
        key: 'public/data/articles.json',
        etag,
        updatedAt: now,
      }));
    }

    return new Response(
      JSON.stringify({
        success: true,
        checksum,
        etag,
        updatedAt: now,
        articlesCount: articlesData.articles.length,
        cdnUrl: 'https://your-r2-public-domain.com/data/articles.json', // Update with your R2 public URL
      }),
      {
        status: 200,
        headers: { ...headers, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('R2 write error:', error);
    return new Response(JSON.stringify({ error: 'Failed to save articles', details: error.message }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
}

/**
 * GET /content/articles
 * Fetch articles.json from R2 with ETag support
 */
async function handleGetArticles(request: Request, env: Env, headers: Record<string, string>): Promise<Response> {
  try {
    const object = await env.ARTICLES_BUCKET.get('public/data/articles.json');

    if (!object) {
      return new Response(JSON.stringify({ error: 'Articles not found' }), {
        status: 404,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const etag = object.customMetadata?.etag || `"${object.httpEtag}"`;
    const ifNoneMatch = request.headers.get('If-None-Match');

    // Check ETag for 304 Not Modified
    if (ifNoneMatch && ifNoneMatch === etag) {
      return new Response(null, {
        status: 304,
        headers: {
          ...headers,
          'ETag': etag,
          'Cache-Control': 'public, max-age=60',
        },
      });
    }

    const content = await object.text();

    return new Response(content, {
      status: 200,
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        'ETag': etag,
        'Cache-Control': 'public, max-age=60',
        'Last-Modified': object.uploaded.toUTCString(),
      },
    });
  } catch (error: any) {
    console.error('R2 read error:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch articles', details: error.message }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
}

