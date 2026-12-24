import { getToken } from 'next-auth/jwt';
import { NextRequest } from 'next/server';
import { signOut } from '@/lib/auth/auth';
import { getSsoConfig, redirectTo } from '@/lib/sso/config.server';
import { revokeTokens, type KernelTokens } from '@/lib/sso/kernel-user.server';
import { logoutUrl } from '@/lib/sso/yowauth-sso';

export const dynamic = 'force-dynamic';

/** Ferme les trois sessions : jetons du Kernel, session de ce site, puis session YowAuth. */
export async function POST(request: NextRequest) {
  const config = getSsoConfig();
  const secureCookie = request.cookies.getAll().some(({ name }) => name.startsWith('__Secure-authjs.session-token'));
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'dev-secret-only';
  const token = await getToken({ req: request, secret, secureCookie });

  if (config && token?.kernel) await revokeTokens(config, token.kernel as KernelTokens);
  await signOut({ redirect: false });
  return redirectTo(config ? logoutUrl(config, `${new URL(config.redirectUri).origin}/`) : '/');
}
