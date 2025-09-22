#!/bin/bash

# Beachside Racetrack Information System - Quick Setup Script
# This script helps students quickly set up the system for testing

echo "🏁 Beachside Racetrack Information System - Setup Script"
echo "========================================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"
echo ""

# Set environment variables
echo "🔐 Setting up environment variables..."

# Check if variables are already set
if [ -z "$RECEPTIONIST_KEY" ] || [ -z "$OBSERVER_KEY" ] || [ -z "$SAFETY_KEY" ]; then
    echo "Setting environment variables for testing..."
    export RECEPTIONIST_KEY=8ded6076
    export OBSERVER_KEY=662e0f6c
    export SAFETY_KEY=a2d393bc
    
    echo "✅ Environment variables set:"
    echo "   RECEPTIONIST_KEY: $RECEPTIONIST_KEY"
    echo "   OBSERVER_KEY: $OBSERVER_KEY"
    echo "   SAFETY_KEY: $SAFETY_KEY"
else
    echo "✅ Environment variables already set"
fi

echo ""

# Create a simple test runner
echo "🧪 Creating test configuration..."

cat > test-config.md << EOF
# Test Configuration for Beachside Racetrack

## Access Keys for Testing
- **Front Desk**: \`$RECEPTIONIST_KEY\`
- **Race Control**: \`$SAFETY_KEY\`
- **Lap-line Tracker**: \`$OBSERVER_KEY\`

## Quick Test URLs
- Front Desk: http://localhost:3000/front-desk
- Race Control: http://localhost:3000/race-control
- Lap-line Tracker: http://localhost:3000/lap-line-tracker
- Leader Board: http://localhost:3000/leader-board
- Next Race: http://localhost:3000/next-race
- Race Countdown: http://localhost:3000/race-countdown
- Race Flags: http://localhost:3000/race-flags

## Quick Test Flow
1. Open Front Desk, create session, add 3-4 drivers
2. Open Race Control, start the race
3. Open Lap-line Tracker, click car buttons
4. Open Leader Board, watch real-time updates
5. Use Race Control to change modes and end race

## Development Mode (1-minute races)
\`npm run dev\`

## Production Mode (10-minute races)
\`npm start\`
EOF

echo "✅ Test configuration created: test-config.md"
echo ""

# Provide instructions
echo "🚀 Setup Complete!"
echo ""
echo "Next steps:"
echo "1. Start the server:"
echo "   npm run dev    (for 1-minute races - good for testing)"
echo "   npm start      (for 10-minute races - production mode)"
echo ""
echo "2. Open multiple browser tabs to test:"
echo "   - Front Desk: http://localhost:3000/front-desk"
echo "   - Race Control: http://localhost:3000/race-control"
echo "   - Lap-line Tracker: http://localhost:3000/lap-line-tracker"
echo "   - Leader Board: http://localhost:3000/leader-board"
echo ""
echo "3. Use the access keys:"
echo "   - Front Desk: $RECEPTIONIST_KEY"
echo "   - Race Control: $SAFETY_KEY"
echo "   - Lap-line Tracker: $OBSERVER_KEY"
echo ""
echo "4. Follow the testing guide in README.md for detailed scenarios"
echo ""
echo "Happy testing! 🏁"
