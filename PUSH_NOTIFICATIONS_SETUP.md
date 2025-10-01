# Push Notifications Setup Guide for MoneyPal

This guide will walk you through setting up push notifications for your MoneyPal mobile app using Capacitor and Firebase Cloud Messaging (FCM).

## Prerequisites

- Firebase project set up
- Android Studio installed (for Android development)
- Xcode installed (for iOS development)
- Physical device for testing (push notifications don't work on emulators)

## Step 1: Firebase Project Setup

### 1.1 Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or "Create a project"
3. Name your project "MoneyPal" or similar
4. Enable Google Analytics (recommended)
5. Choose your Analytics account or create a new one

### 1.2 Configure Android App
1. In Firebase Console, click "Add app" and select Android
2. Enter package name: `com.unmay.moneypal`
3. Enter app nickname: "MoneyPal Android"
4. Download `google-services.json` file
5. Place the file in `android/app/google-services.json`

### 1.3 Configure iOS App
1. In Firebase Console, click "Add app" and select iOS
2. Enter bundle ID: `com.unmay.moneypal`
3. Enter app nickname: "MoneyPal iOS"
4. Download `GoogleService-Info.plist` file
5. Add this file to your iOS project in Xcode

## Step 2: Environment Variables Setup

Add these environment variables to your Vercel deployment and local `.env.local`:

\`\`\`env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
\`\`\`

### Getting Firebase Service Account Key:
1. Go to Firebase Console → Project Settings → Service Accounts
2. Click "Generate new private key"
3. Download the JSON file
4. Extract the values for the environment variables

## Step 3: Database Setup

Run the SQL script to create the FCM tokens table:

\`\`\`sql
-- Run this in your Supabase SQL editor
-- File: scripts/create-fcm-tokens-table.sql
\`\`\`

## Step 4: Android Configuration

### 4.1 Update Android Build Files
The following files have been updated:
- `android/app/build.gradle` - Added Firebase dependencies
- `android/app/src/main/AndroidManifest.xml` - Added push notification permissions

### 4.2 Build and Test Android
\`\`\`bash
# Build your Next.js app
pnpm run build

# Copy to Android
pnpm exec cap copy android

# Open in Android Studio
pnpm exec cap open android
\`\`\`

## Step 5: iOS Configuration

### 5.1 Add GoogleService-Info.plist
1. Open your iOS project in Xcode: `pnpm exec cap open ios`
2. Drag and drop `GoogleService-Info.plist` into the Xcode project
3. Make sure "Copy items if needed" is checked
4. Add to target: "App"

### 5.2 Enable Push Notifications Capability
1. In Xcode, select your project in the navigator
2. Go to "Signing & Capabilities" tab
3. Click "+ Capability" and add "Push Notifications"

### 5.3 Update AppDelegate.swift
Add these methods to your `AppDelegate.swift`:

\`\`\`swift
import Firebase

func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
}

func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
    NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
}
\`\`\`

## Step 6: Testing Push Notifications

### 6.1 Test on Physical Device
1. Build and install the app on a physical device
2. Open the app and check the console logs for FCM token
3. The token should be automatically registered with your backend

### 6.2 Send Test Notification
1. Go to Firebase Console → Cloud Messaging
2. Click "Send your first message"
3. Enter title and message
4. Select your app as the target
5. Send the notification

### 6.3 Test via API
You can also test by calling your API endpoint:

\`\`\`bash
curl -X POST https://moneypal.co.in/api/push-notifications/send \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -d '{
    "userId": "user-id-here",
    "title": "Test Notification",
    "body": "This is a test push notification",
    "type": "test"
  }'
\`\`\`

## Step 7: Troubleshooting

### Common Issues:

1. **"google-services.json not found"**
   - Make sure the file is in `android/app/google-services.json`
   - Check file permissions

2. **"Registration error"**
   - Ensure you're testing on a physical device
   - Check that Firebase project is properly configured
   - Verify package name matches exactly

3. **"No FCM tokens found"**
   - Check that the user is logged in
   - Verify the token registration API is working
   - Check database for stored tokens

4. **iOS CocoaPods Error**
   - Run: `export LANG=en_US.UTF-8`
   - Then: `cd ios && pod install`

### Debug Steps:
1. Check browser console for FCM token
2. Verify token is stored in database
3. Test API endpoints with Postman/curl
4. Check Firebase Console for delivery reports

## Step 8: Production Considerations

1. **Security**: Store Firebase service account key securely
2. **Rate Limiting**: Implement rate limiting for notification sending
3. **User Preferences**: Add settings for users to opt-out of notifications
4. **Analytics**: Track notification open rates and engagement
5. **Testing**: Set up staging environment for testing

## API Endpoints

### Register Token
\`\`\`
POST /api/push-notifications/register-token
{
  "token": "fcm-token-here"
}
\`\`\`

### Send Notification
\`\`\`
POST /api/push-notifications/send
{
  "userId": "user-id",
  "title": "Notification Title",
  "body": "Notification Body",
  "data": { "key": "value" },
  "type": "notification-type"
}
\`\`\`

## Next Steps

1. Implement notification categories and user preferences
2. Add rich notifications with images and actions
3. Set up notification scheduling
4. Implement notification analytics
5. Add notification history in the app

For any issues, check the console logs and Firebase Console for detailed error messages.
