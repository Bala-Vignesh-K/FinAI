import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { token, platform } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      );
    }

    console.log(`Registering ${platform || 'unknown'} token:`, token.substring(0, 20) + '...');

    const supabase = await createClient();
    
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Ensure only one token per user per platform: if token changed, replace existing
    const { data: existing, error: selectError } = await supabase
      .from('user_fcm_tokens')
      .select('id,fcm_token,platform')
      .eq('user_id', user.id)
      .eq('platform', platform || 'mobile');

    if (selectError) {
      console.error('Error reading existing FCM tokens:', selectError);
      return NextResponse.json(
        { error: 'Failed to read existing tokens' },
        { status: 500 }
      );
    }

    const alreadySame = (existing || []).some((row: any) => row.fcm_token === token);
    if (!alreadySame) {
      // Remove other rows for this user and platform, then insert the current token
      const { error: deleteError } = await supabase
        .from('user_fcm_tokens')
        .delete()
        .eq('user_id', user.id)
        .eq('platform', platform || 'mobile');

      if (deleteError) {
        console.error('Error clearing old FCM tokens:', deleteError);
        return NextResponse.json(
          { error: 'Failed to clear old tokens' },
          { status: 500 }
        );
      }

      const { error: insertError } = await supabase
        .from('user_fcm_tokens')
        .insert({
          user_id: user.id,
          fcm_token: token,
          platform: platform || 'mobile',
        });

      if (insertError) {
        console.error('Error inserting FCM token:', insertError);
        return NextResponse.json(
          { error: 'Failed to store token' },
          { status: 500 }
        );
      }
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
