import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      );
    }

    const supabase = createClient();
    
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Store or update the FCM token for the user
    const { error: upsertError } = await supabase
      .from('user_fcm_tokens')
      .upsert({
        user_id: user.id,
        fcm_token: token,
        platform: 'mobile', // You can detect platform from request headers if needed
        updated_at: new Date().toISOString()
      });

    if (upsertError) {
      console.error('Error storing FCM token:', upsertError);
      return NextResponse.json(
        { error: 'Failed to store token' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in register-token API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
