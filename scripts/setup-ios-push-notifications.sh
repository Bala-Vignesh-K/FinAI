#!/bin/bash

echo "🍎 iOS Push Notifications Setup Script"
echo "======================================"

# Set proper encoding for CocoaPods
export LANG=en_US.UTF-8

# Navigate to project root
cd "$(dirname "$0")/.."

echo "📱 Opening iOS project in Xcode..."
echo "Please follow these steps in Xcode:"
echo ""
echo "1. ✅ GoogleService-Info.plist is already added"
echo "2. 🔧 Enable Push Notifications capability:"
echo "   - Select your project in the navigator (top item)"
echo "   - Go to 'Signing & Capabilities' tab"
echo "   - Click '+ Capability'"
echo "   - Search for and add 'Push Notifications'"
echo ""
echo "3. 🔧 Verify GoogleService-Info.plist is in build resources:"
echo "   - Select your project in the navigator"
echo "   - Go to 'Build Phases' tab"
echo "   - Expand 'Copy Bundle Resources'"
echo "   - Ensure 'GoogleService-Info.plist' is listed"
echo "   - If not, click '+' and add it"
echo ""
echo "4. 🏗️ Build and run on a physical device"
echo "   - Push notifications don't work on simulators"
echo ""

# Open Xcode
open ios/App/App.xcworkspace

echo "✅ Xcode opened! Follow the steps above to complete setup."
echo ""
echo "📋 Next steps after Xcode setup:"
echo "1. Build and run on physical device"
echo "2. Check console logs for FCM token"
echo "3. Test push notifications using the test component"
echo ""
echo "🔧 If you need to reinstall pods:"
echo "   cd ios/App && pod install"
