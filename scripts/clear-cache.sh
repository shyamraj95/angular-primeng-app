#!/bin/bash

# Clear Angular and Vite cache script
# This script clears all cache files to reduce bundle size issues

echo "🧹 Clearing Angular and Vite cache..."

# Clear Angular cache
if [ -d ".angular/cache" ]; then
    rm -rf .angular/cache
    echo "✅ Cleared Angular cache"
else
    echo "ℹ️  No Angular cache found"
fi

# Clear node_modules/.vite cache
if [ -d "node_modules/.vite" ]; then
    rm -rf node_modules/.vite
    echo "✅ Cleared Vite cache"
else
    echo "ℹ️  No Vite cache found"
fi

# Clear dist folder
if [ -d "dist" ]; then
    rm -rf dist
    echo "✅ Cleared dist folder"
else
    echo "ℹ️  No dist folder found"
fi

# Clear npm cache
npm cache clean --force
echo "✅ Cleared npm cache"

echo ""
echo "🎉 All caches cleared successfully!"
echo "💡 Run 'ng serve' to start with fresh cache"