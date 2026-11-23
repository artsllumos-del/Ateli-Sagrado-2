import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '../../../../lib/supabase/server';

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const next = requestUrl.searchParams.get('next') || '/';

  if (code) {
    try {
      const cookieStore = cookies();
      const supabase = createSupabaseServerClient(cookieStore);
      await supabase.auth.exchangeCodeForSession(code);
    } catch {
      return Response.redirect(new URL('/?auth_error=callback_failed', requestUrl.origin));
    }
  }

  return Response.redirect(new URL(next, requestUrl.origin));
}
