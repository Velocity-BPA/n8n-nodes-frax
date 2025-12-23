#!/bin/bash

# Build Verification Script
# Verifies the build output is correct and ready for distribution

set -e

echo "Verifying n8n-nodes-frax build..."
echo ""

# Check dist directory
if [ ! -d "dist" ]; then
    echo "ERROR: dist/ directory not found. Run 'pnpm build' first."
    exit 1
fi

# Required files
REQUIRED_FILES=(
    "dist/nodes/Frax/Frax.node.js"
    "dist/nodes/Frax/FraxTrigger.node.js"
    "dist/nodes/Frax/frax.svg"
    "dist/credentials/FraxNetwork.credentials.js"
    "dist/credentials/FraxApi.credentials.js"
    "dist/credentials/Fraxlend.credentials.js"
)

echo "Checking required files..."
for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "  ✓ $file"
    else
        echo "  ✗ $file MISSING"
        exit 1
    fi
done

# Check for TypeScript declaration files
echo ""
echo "Checking TypeScript declarations..."
DECLARATION_FILES=(
    "dist/nodes/Frax/Frax.node.d.ts"
    "dist/credentials/FraxNetwork.credentials.d.ts"
)

for file in "${DECLARATION_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "  ✓ $file"
    else
        echo "  ! $file (optional)"
    fi
done

# Check package.json configuration
echo ""
echo "Checking package.json..."
if grep -q '"main": "dist/nodes/Frax/Frax.node.js"' package.json; then
    echo "  ✓ main entry point configured"
else
    echo "  ✗ main entry point incorrect"
fi

if grep -q '"n8n"' package.json; then
    echo "  ✓ n8n configuration present"
else
    echo "  ✗ n8n configuration missing"
fi

# Check dist size
echo ""
echo "Build statistics:"
DIST_SIZE=$(du -sh dist 2>/dev/null | cut -f1)
echo "  Total dist size: $DIST_SIZE"

FILE_COUNT=$(find dist -type f | wc -l)
echo "  Total files: $FILE_COUNT"

JS_COUNT=$(find dist -name "*.js" | wc -l)
echo "  JavaScript files: $JS_COUNT"

echo ""
echo "Build verification complete!"
