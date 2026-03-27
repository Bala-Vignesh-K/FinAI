import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Firebase Admin SDK setup (you'll need to install firebase-admin)
// npm install firebase-admin
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

// Initialize Firebase Admin (you'll need to add your service account key)
const initializeFirebaseAdmin = () => {
  if (getApps().length === 0) {
    // You'll need to add your Firebase service account key
    // For now, we'll use environment variables
    const serviceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    };

    if (serviceAccount.projectId && serviceAccount.privateKey && serviceAccount.clientEmail) {
      initializeApp({
        credential: cert(serviceAccount),
      });
    }
  }
};

export async function POST(request: NextRequest) {
  try {
    const { userId, title, body, data, type } = await request.json();

    if (!userId || !title || !body) {
      return NextResponse.json(
        { error: 'userId, title, and body are required' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    
    // Get the current user (admin check)
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get FCM tokens for the target user
    const { data: tokens, error: tokensError } = await supabase
      .from('user_fcm_tokens')
      .select('fcm_token, platform')
      .eq('user_id', userId);

    if (tokensError) {
      console.error('Error fetching FCM tokens:', tokensError);
      return NextResponse.json(
        { error: 'Failed to fetch user tokens' },
        { status: 500 }
      );
    }

    if (!tokens || tokens.length === 0) {
      return NextResponse.json(
        { error: 'No FCM tokens found for user' },
        { status: 404 }
      );
    }

    // Initialize Firebase Admin
    initializeFirebaseAdmin();

    const messaging = getMessaging();
    const results: Array<{ token: string; success: boolean; messageId?: string; error?: string }>=[];

    // Send notification to all tokens for the user
    for (const tokenData of tokens) {
      try {
        console.log(`Sending to ${tokenData.platform} token:`, tokenData.fcm_token.substring(0, 20) + '...');
        const message: any = {
          token: tokenData.fcm_token,
          notification: {
            title,
            body,
          },
          data: {
            type: type || 'general',
            ...data,
          },
        };

        // Add platform-specific configurations
        if (tokenData.platform === 'android') {
          message.android = {
            notification: {
              icon: 'ic_notification',
              color: '#000000',
              channel_id: 'default',
            },
          };
        } else if (tokenData.platform === 'ios') {
          // For iOS FCM tokens, we can use both notification and apns config
          message.apns = {
            payload: {
              aps: {
                alert: { title, body },
                sound: 'default',
                badge: 1,
              },
            },
          };
        }

        const response = await messaging.send(message);
        results.push({ token: tokenData.fcm_token, success: true, messageId: response });
      } catch (error: any) {
        console.error('Error sending to token:', tokenData.fcm_token, error);
        results.push({ token: tokenData.fcm_token, success: false, error: error?.message || String(error) });
      }
    }

    return NextResponse.json({
      success: true,
      results,
      sent: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
    });
  } catch (error) {
    console.error('Error in send notification API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
