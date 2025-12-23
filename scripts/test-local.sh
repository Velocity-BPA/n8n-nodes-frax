#!/bin/bash

# n8n-nodes-frax Test Script
# This script builds the package and tests it with a local n8n instance

set -e

echo "=========================================="
echo "  n8n-nodes-frax Test Script"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo -e "${RED}Error: pnpm is not installed${NC}"
    echo "Install with: npm install -g pnpm"
    exit 1
fi

# Check if n8n is installed
if ! command -v n8n &> /dev/null; then
    echo -e "${YELLOW}Warning: n8n is not installed globally${NC}"
    echo "Install with: npm install -g n8n"
fi

echo -e "${GREEN}Step 1: Installing dependencies...${NC}"
pnpm install

echo ""
echo -e "${GREEN}Step 2: Running linter...${NC}"
pnpm lint || echo -e "${YELLOW}Lint warnings found (continuing)${NC}"

echo ""
echo -e "${GREEN}Step 3: Running unit tests...${NC}"
pnpm test || echo -e "${YELLOW}Some tests may have failed (continuing)${NC}"

echo ""
echo -e "${GREEN}Step 4: Building package...${NC}"
pnpm build

echo ""
echo -e "${GREEN}Step 5: Verifying build output...${NC}"
if [ -d "dist" ]; then
    echo "  ✓ dist/ directory created"
    
    if [ -f "dist/nodes/Frax/Frax.node.js" ]; then
        echo "  ✓ Frax.node.js compiled"
    else
        echo -e "${RED}  ✗ Frax.node.js missing${NC}"
        exit 1
    fi
    
    if [ -f "dist/nodes/Frax/FraxTrigger.node.js" ]; then
        echo "  ✓ FraxTrigger.node.js compiled"
    else
        echo -e "${RED}  ✗ FraxTrigger.node.js missing${NC}"
        exit 1
    fi
    
    if [ -f "dist/credentials/FraxNetwork.credentials.js" ]; then
        echo "  ✓ FraxNetwork.credentials.js compiled"
    else
        echo -e "${RED}  ✗ FraxNetwork.credentials.js missing${NC}"
        exit 1
    fi
else
    echo -e "${RED}Error: dist/ directory not created${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}=========================================="
echo "  Build Successful!"
echo "==========================================${NC}"
echo ""
echo "To install in your local n8n instance:"
echo ""
echo "  Option 1 - Link package:"
echo "    cd $(pwd)"
echo "    npm link"
echo "    cd ~/.n8n"
echo "    npm link n8n-nodes-frax"
echo ""
echo "  Option 2 - Copy to custom nodes:"
echo "    mkdir -p ~/.n8n/nodes"
echo "    cp -r $(pwd)/dist/* ~/.n8n/nodes/"
echo ""
echo "  Then restart n8n:"
echo "    n8n start"
echo ""
