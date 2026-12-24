/** Appels au Kernel avec les jetons de la personne connectée (serveur uniquement). */
import type { YowAuthSsoConfig } from './yowauth-sso';

const TIMEOUT_MS = 8_000;

export interface KernelTokens {
  accessToken: string;
  refreshToken: string | null;
  tenantId: string;
}

export interface KernelProfile {
  name?: string;
  email?: string;
}

function callKernel(config: YowAuthSsoConfig, path: string, tokens: KernelTokens, body?: object): Promise<Response> {
  return fetch(new URL(path, config.kernelUrl), {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${tokens.accessToken}`,
      'X-Client-Id': config.clientId,
      'X-Api-Key': config.clientSecret,
      'X-Tenant-Id': tokens.tenantId,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/** Nom et e-mail à afficher. Vide si le Kernel ne répond pas : la personne reste connectée. */
export async function fetchProfile(config: YowAuthSsoConfig, tokens: KernelTokens): Promise<KernelProfile> {
  try {
    const res = await callKernel(config, '/api/users/me', tokens);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.json();
    const user = body?.data ?? body ?? {};
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');
    return {
      name: user.displayName || fullName || user.name || user.username || undefined,
      email: user.email || undefined,
    };
  } catch (error) {
    console.warn('[SSO] Profil indisponible :', error instanceof Error ? error.message : error);
    return {};
  }
}

/** Révoque les jetons. Un échec ne doit pas empêcher la déconnexion locale. */
export async function revokeTokens(config: YowAuthSsoConfig, tokens: KernelTokens): Promise<void> {
  const { refreshToken } = tokens;
  try {
    const res = await callKernel(config, '/api/auth/logout', tokens, { refreshToken });
    if (res.status !== 401 || !refreshToken) return;
    // Jeton d'accès expiré (15 minutes) : on le renouvelle pour pouvoir révoquer la session.
    const refreshed = await callKernel(config, '/api/auth/refresh', tokens, { refreshToken });
    const data = (await refreshed.json())?.data;
    const session = data?.session ?? data;
    if (refreshed.ok && session?.accessToken) {
      await callKernel(
        config,
        '/api/auth/logout',
        { ...tokens, accessToken: session.accessToken },
        { refreshToken: session.refreshToken ?? refreshToken }
      );
    }
  } catch (error) {
    console.warn('[SSO] Révocation impossible :', error instanceof Error ? error.message : error);
  }
}
