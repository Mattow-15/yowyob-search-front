/**
 * Session du site. La connexion se fait sur YowAuth ; ici, on échange seulement le code de retour.
 *
 * Les jetons du Kernel restent dans le cookie de session, chiffré et illisible par le navigateur : la
 * session envoyée aux pages ne contient que l'identité.
 */
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { cookies } from 'next/headers';
import { decodePending, getSsoConfig, PENDING_COOKIE } from '@/lib/sso/config.server';
import { fetchProfile } from '@/lib/sso/kernel-user.server';
import { handleCallback, SsoError } from '@/lib/sso/yowauth-sso';

export const SSO_PROVIDER = 'yowauth';
/** Durée maximale d'une session : celle du jeton de renouvellement du Kernel. */
const SESSION_SECONDS = 14 * 24 * 3600;

class SsoSignInError extends CredentialsSignin {
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      id: SSO_PROVIDER,
      credentials: { code: {}, state: {} },
      // L'échange se fait ici, et non avant : cette route est publique, on n'y accepte donc jamais une
      // identité ou des jetons tout faits, seulement un code à usage unique lié au cookie du départ.
      async authorize(credentials) {
        const config = getSsoConfig();
        if (!config) throw new SsoSignInError('unavailable');
        const params = new URLSearchParams({
          code: String(credentials?.code ?? ''),
          state: String(credentials?.state ?? ''),
        });
        const pending = decodePending((await cookies()).get(PENDING_COOKIE)?.value);
        try {
          const tokens = await handleCallback(config, params, pending);
          const profile = await fetchProfile(config, tokens);
          return {
            id: tokens.userId,
            name: profile.name ?? profile.email ?? 'Mon compte',
            email: profile.email,
            kernel: {
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken,
              tenantId: tokens.tenantId,
              organizationId: tokens.organizationId,
              agencyId: tokens.agencyId,
            },
            endsAt: Date.now() + Math.min(tokens.refreshExpiresIn ?? SESSION_SECONDS, SESSION_SECONDS) * 1000,
          };
        } catch (error) {
          const code = error instanceof SsoError ? error.code : 'unavailable';
          console.warn('[SSO] Connexion refusée :', code, error instanceof Error ? error.message : '');
          throw new SsoSignInError(code);
        }
      },
    }),
  ],
  session: { strategy: 'jwt', maxAge: SESSION_SECONDS },
  pages: { signIn: '/auth', error: '/auth' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const { id, kernel, endsAt } = user as typeof user & { kernel: unknown; endsAt: number };
        return { ...token, id, kernel, endsAt };
      }
      return typeof token.endsAt === 'number' && token.endsAt > Date.now() ? token : null;
    },
    async session({ session, token }) {
      session.user.id = String(token.id);
      return session;
    },
  },
  // AUTH_SECRET/NEXTAUTH_SECRET sont des vars serveur — jamais exposées au client
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'dev-secret-only',
});
