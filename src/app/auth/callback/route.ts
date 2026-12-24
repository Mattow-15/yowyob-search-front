import { AuthError, CredentialsSignin } from 'next-auth';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { signIn, SSO_PROVIDER } from '@/lib/auth/auth';
import { CALLBACK_PATH, decodePending, PENDING_COOKIE, redirectTo, toLocalPath } from '@/lib/sso/config.server';

export const dynamic = 'force-dynamic';

/** Retour de YowAuth : ouvre la session, puis revient à la page de départ. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const cookieStore = await cookies();
  const returnTo = toLocalPath(decodePending(cookieStore.get(PENDING_COOKIE)?.value)?.returnTo);

  let failure: string | null = null;
  try {
    await signIn(SSO_PROVIDER, {
      code: searchParams.get('code') ?? '',
      state: searchParams.get('state') ?? '',
      redirect: false,
    });
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    failure = error instanceof CredentialsSignin ? error.code : 'unavailable';
  }
  cookieStore.delete({ name: PENDING_COOKIE, path: CALLBACK_PATH });
  return redirectTo(failure ? `/auth?erreur=${encodeURIComponent(failure)}` : returnTo);
}
