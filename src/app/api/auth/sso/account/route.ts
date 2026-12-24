import { getSsoConfig, redirectTo } from '@/lib/sso/config.server';

export const dynamic = 'force-dynamic';

/** Le mot de passe et la sécurité du compte se gèrent sur YowAuth. */
export function GET() {
  const config = getSsoConfig();
  return redirectTo(config ? new URL('/', config.portalUrl).toString() : '/auth?erreur=unavailable');
}
