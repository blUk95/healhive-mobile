/**
 * Cloudflare Worker A: Images Direct Upload
 * 
 * Provides signed, single-use upload URLs for Cloudflare Images
 * No long-lived tokens exposed to clients
 * 
 * Deploy: wrangler deploy
 * Route: /images/direct-upload
 */

interface Env {
  CLOUDFLARE_ACCOUNT_ID: string;
  CLOUDFLARE_IMAGES_TOKEN: string;
  EDITOR_ORIGIN: string; // e.g., "https://yourdomain.com"
}

// Simple IP-based rate limiting (in-memory, resets on worker restart)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10;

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
    'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };

  // Allow configured origin, localhost, or null (for file:// access)
  if (
    origin === allowedOrigin || 
    origin.includes('localhost') || 
    origin.includes('127.0.0.1') ||
    origin === 'null' || // For file:// protocol
    allowedOrigin === 'null' // If explicitly configured to allow file:// access
  ) {
    headers['Access-Control-Allow-Origin'] = origin === 'null' ? 'null' : origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }

  return headers;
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

    // Only accept POST and DELETE
    if (request.method !== 'POST' && request.method !== 'DELETE') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    // Check rate limit
    const clientIP = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!checkRateLimit(clientIP)) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded. Try again in 1 minute.' }), {
        status: 429,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    try {
      // Route handling
      if (url.pathname === '/images/direct-upload' && request.method === 'POST') {
        return await handleDirectUpload(env, headers);
      }
      
      if (url.pathname === '/images/delete' && request.method === 'DELETE') {
        return await handleDeleteImage(request, env, headers);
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
 * Generate a signed, single-use upload URL for Cloudflare Images
 */
async function handleDirectUpload(env: Env, headers: Record<string, string>): Promise<Response> {
  const uploadUrl = `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/images/v2/direct_upload`;

  try {
    // Request a direct upload URL from Cloudflare Images API
    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.CLOUDFLARE_IMAGES_TOKEN}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json() as any;
      throw new Error(errorData.errors?.[0]?.message || 'Failed to create upload URL');
    }

    const data = await response.json() as any;

    // Return the signed URL to the client
    return new Response(
      JSON.stringify({
        success: true,
        uploadUrl: data.result.uploadURL,
        imageId: data.result.id,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 minutes
      }),
      {
        status: 200,
        headers: { ...headers, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('Direct upload error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to generate upload URL', details: error.message }),
      {
        status: 500,
        headers: { ...headers, 'Content-Type': 'application/json' },
      }
    );
  }
}

/**
 * Delete an image from Cloudflare Images
 * Extract image ID from full URL or use ID directly
 */
async function handleDeleteImage(request: Request, env: Env, headers: Record<string, string>): Promise<Response> {
  let imageId: string;
  
  try {
    const body = await request.json() as any;
    const imageUrl = body.imageUrl || body.imageId;
    
    if (!imageUrl) {
      return new Response(JSON.stringify({ error: 'imageUrl or imageId required' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }
    
    // Extract image ID from URL if it's a full Cloudflare Images URL
    // Format: https://imagedelivery.net/{account_hash}/{image_id}/{variant}
    if (imageUrl.includes('imagedelivery.net')) {
      const parts = imageUrl.split('/');
      imageId = parts[parts.length - 2] || parts[parts.length - 1];
    } else {
      // Assume it's already an image ID
      imageId = imageUrl;
    }
    
    if (!imageId) {
      return new Response(JSON.stringify({ error: 'Could not extract image ID from URL' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }
    
    // Delete from Cloudflare Images
    const deleteUrl = `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/images/v1/${imageId}`;
    
    const response = await fetch(deleteUrl, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${env.CLOUDFLARE_IMAGES_TOKEN}`,
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json() as any;
      // If image doesn't exist (404), consider it already deleted (success)
      if (response.status === 404) {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Image not found (already deleted)',
            imageId,
          }),
          {
            status: 200,
            headers: { ...headers, 'Content-Type': 'application/json' },
          }
        );
      }
      throw new Error(errorData.errors?.[0]?.message || 'Failed to delete image');
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Image deleted successfully',
        imageId,
      }),
      {
        status: 200,
        headers: { ...headers, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('Delete image error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to delete image', details: error.message }),
      {
        status: 500,
        headers: { ...headers, 'Content-Type': 'application/json' },
      }
    );
  }
}

