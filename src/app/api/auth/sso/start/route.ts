import { NextRequest, NextResponse } from 'next/server';
import {
  encodePending,
  getPendingCookieOptions,
  getSsoConfig,
  PENDING_COOKIE,
  redirectTo,
  toLocalPath,
} from '@/lib/sso/config.server';
import { startLogin } from '@/lib/sso/yowauth-sso';

export const dynamic = 'force-dynamic';

const PROMPTS = ['login', 'create', 'select_account'] as const;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Page d'où vient le clic, si elle est sur ce site. */
function getRefererPath(request: NextRequest, siteOrigin: string): string | null {
  const referer = request.headers.get('referer');
  const url = referer && URL.canParse(referer) ? new URL(referer) : null;
  return url?.origin === siteOrigin ? url.pathname + url.search : null;
}

/**
 * Départ vers YowAuth : GET /api/auth/sso/start[?prompt=create|login|select_account][&returnTo=/page]
 * [&organization_id=…&agency_id=…]. Les autres applications Yowyob appellent aussi cette adresse.
 */
export function GET(request: NextRequest) {
  const config = getSsoConfig();
  if (!config) return redirectTo('/auth?erreur=unavailable');

  const query = request.nextUrl.searchParams;
  const uuid = (name: string) => {
    const value = query.get(name);
    return value && UUID.test(value) ? value : undefined;
  };
  const { url, pending } = startLogin(config, {
    prompt: PROMPTS.find((prompt) => prompt === query.get('prompt')),
    organizationId: uuid('organization_id'),
    agencyId: uuid('agency_id'),
  });
  const returnTo = toLocalPath(query.get('returnTo') ?? getRefererPath(request, new URL(config.redirectUri).origin));

  const response = NextResponse.redirect(url, 303);
  response.cookies.set(PENDING_COOKIE, encodePending({ ...pending, returnTo }), getPendingCookieOptions(config));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
