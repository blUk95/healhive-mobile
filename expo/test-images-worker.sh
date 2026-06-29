#!/bin/bash

# Test script for Images Worker
echo "🧪 Testing Cloudflare Images Worker..."
echo ""

# Prompt for worker URL
echo "Enter your Images Worker URL (e.g., https://articles-images-worker.your-name.workers.dev):"
read WORKER_URL

echo ""
echo "Testing: POST ${WORKER_URL}/images/direct-upload"
echo "---"

# Test the worker
response=$(curl -s -w "\n%{http_code}" -X POST "${WORKER_URL}/images/direct-upload" \
  -H "Content-Type: application/json")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | head -n-1)

echo "HTTP Status: $http_code"
echo "Response Body:"
echo "$body" | jq '.' 2>/dev/null || echo "$body"
echo ""

if [ "$http_code" = "200" ]; then
    echo "✅ SUCCESS! Worker is responding correctly."
    echo ""
    echo "The response should contain:"
    echo "  - success: true"
    echo "  - uploadUrl: (signed URL)"
    echo "  - imageId: (image ID)"
else
    echo "❌ FAILED! HTTP Status: $http_code"
    echo ""
    echo "Common issues:"
    echo "  - 404: Worker not deployed or wrong URL"
    echo "  - 500: Check worker secrets (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_IMAGES_TOKEN)"
    echo "  - 401/403: Check CLOUDFLARE_IMAGES_TOKEN is valid"
    echo ""
    echo "Debug steps:"
    echo "  1. Check worker is deployed: wrangler deployments list"
    echo "  2. Check secrets are set: wrangler secret list"
    echo "  3. View worker logs: wrangler tail"
fi

