// Cloudflare Stream configuration
export const CLOUDFLARE_CONFIG = {
  // Your Cloudflare Stream domain (from your stream URLs)
  STREAM_DOMAIN: process.env.EXPO_PUBLIC_CLOUDFLARE_STREAM_DOMAIN || 'customer-jv0cdh8gfdqlz6ik.cloudflarestream.com',
  
  // Build the full stream URL from video ID
  getStreamUrl: (videoId: string): string => {
    return `https://${CLOUDFLARE_CONFIG.STREAM_DOMAIN}/${videoId}/manifest/video.m3u8`;
  },
  
  // Get thumbnail URL (optional)
  getThumbnailUrl: (videoId: string): string => {
    return `https://${CLOUDFLARE_CONFIG.STREAM_DOMAIN}/${videoId}/thumbnails/thumbnail.jpg`;
  }
};

// Helper function to get stream URL for a video
export const getVideoStreamUrl = (videoId: string): string => {
  return CLOUDFLARE_CONFIG.getStreamUrl(videoId);
};

// Cloudflare Images configuration
export const CLOUDFLARE_IMAGES_CONFIG = {
  // Your Cloudflare Account ID
  ACCOUNT_ID: process.env.EXPO_PUBLIC_CLOUDFLARE_ACCOUNT_ID || 'YOUR_CF_ACCOUNT_ID',
  
  // API Token (for server-side use only, not exposed in mobile app)
  API_TOKEN: process.env.EXPO_PUBLIC_CLOUDFLARE_IMAGES_TOKEN || '',
  
  // Base URL for Cloudflare Images API
  API_BASE_URL: 'https://api.cloudflare.com/client/v4',
  
  // Get upload URL
  getUploadUrl: (): string => {
    return `${CLOUDFLARE_IMAGES_CONFIG.API_BASE_URL}/accounts/${CLOUDFLARE_IMAGES_CONFIG.ACCOUNT_ID}/images/v1`;
  },
  
  // Get image delivery URL
  getImageUrl: (imageId: string, variant: string = 'public'): string => {
    return `https://imagedelivery.net/${CLOUDFLARE_IMAGES_CONFIG.ACCOUNT_ID}/${imageId}/${variant}`;
  },
  
  // Get delete URL
  getDeleteUrl: (imageId: string): string => {
    return `${CLOUDFLARE_IMAGES_CONFIG.API_BASE_URL}/accounts/${CLOUDFLARE_IMAGES_CONFIG.ACCOUNT_ID}/images/v1/${imageId}`;
  }
};

// Helper function to get image URL
export const getCloudflareImageUrl = (imageId: string, variant: string = 'public'): string => {
  return CLOUDFLARE_IMAGES_CONFIG.getImageUrl(imageId, variant);
};
