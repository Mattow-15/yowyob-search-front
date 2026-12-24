/** Réglages de la connexion par YowAuth, lus sur le serveur uniquement. */
import type { PendingLogin, YowAuthSsoConfig } from './yowauth-sso';

export const CALLBACK_PATH = '/auth/callback';
export const PENDING_COOKIE = 'yowyob-search-sso';
const DEFAULT_RETURN_PATH = '/home';

/** Connexion en cours, gardée dans un cookie le temps de l'aller-retour vers YowAuth. */
export interface PendingSso extends PendingLogin {
  returnTo: string;
}

/** Réglages complets, ou null si la connexion n'est pas configurée sur ce serveur. */
export function getSsoConfig(): YowAuthSsoConfig | null {
  const portalUrl = process.env.YOWAUTH_URL;
  const kernelUrl = process.env.AUTH_BACKEND_URL;
  const clientId = process.env.BACKEND_API_CLIENT_ID;
  const clientSecret = process.env.BACKEND_API_KEY;
  const siteUrl = process.env.AUTH_URL || process.env.NEXTAUTH_URL;
  const redirectUri = process.env.YOWAUTH_REDIRECT_URI || (siteUrl && new URL(CALLBACK_PATH, siteUrl).toString());
  if (!portalUrl || !kernelUrl || !clientId || !clientSecret || !redirectUri) return null;
  return { portalUrl, kernelUrl, clientId, clientSecret, redirectUri };
}

/** `lax` est nécessaire : le retour depuis YowAuth est une navigation venant d'un autre site. */
export function getPendingCookieOptions(config: YowAuthSsoConfig) {
  return {
    httpOnly: true,
    secure: config.redirectUri.startsWith('https:'),
    sameSite: 'lax' as const,
    path: CALLBACK_PATH,
    maxAge: 600,
  };
}

export function encodePending(pending: PendingSso): string {
  return Buffer.from(JSON.stringify(pending)).toString('base64url');
}

export function decodePending(value?: string): PendingSso | null {
  try {
    const pending = JSON.parse(Buffer.from(value ?? '', 'base64url').toString('utf8'));
    if (typeof pending.state !== 'string' || typeof pending.verifier !== 'string') return null;
    return { state: pending.state, verifier: pending.verifier, returnTo: toLocalPath(pending.returnTo) };
  } catch {
    return null;
  }
}

/** Page de ce site où revenir. Toute autre adresse est remplacée, pour ne jamais rediriger ailleurs. */
export function toLocalPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return DEFAULT_RETURN_PATH;
  const url = URL.canParse(value, 'http://site') ? new URL(value, 'http://site') : null;
  if (url?.origin !== 'http://site' || url.pathname === '/' || /^\/(auth|api)(\/|$)/.test(url.pathname)) {
    return DEFAULT_RETURN_PATH;
  }
  return url.pathname + url.search;
}

/** Redirection relative : derrière le proxy, l'adresse de la requête peut être une adresse interne. */
export function redirectTo(location: string): Response {
  return new Response(null, { status: 303, headers: { Location: location, 'Cache-Control': 'no-store' } });
}
