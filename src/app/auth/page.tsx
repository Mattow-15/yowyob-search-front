import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';

export const metadata: Metadata = {
  title: 'Connexion — Yowyob Search',
  description: 'Connectez-vous à Yowyob Search avec votre compte Yowyob.',
};

/** Message selon l'erreur renvoyée par le parcours de connexion. */
function explainError(code: string): string {
  switch (code) {
    case 'unavailable':
      return "La connexion n'est pas disponible pour le moment. Réessayez un peu plus tard.";
    case 'login_expired':
      return 'La connexion a pris trop de temps. Recommencez.';
    default:
      return "La connexion n'a pas pu être finalisée. Recommencez.";
  }
}

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  if (!erreur && (await auth())) redirect('/home');

  // Liens ordinaires : ces adresses sont des routes serveur qui redirigent vers YowAuth, pas des pages.
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Connexion à Yowyob Search</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Utilisez votre compte Yowyob, le même pour toutes les applications.
        </p>

        {erreur && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
          >
            {explainError(erreur)}
          </p>
        )}

        <div className="mt-8 flex flex-col gap-3 text-center font-semibold">
          <a
            href="/api/auth/sso/start"
            className="rounded-xl bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 transition-colors"
          >
            Se connecter avec Yowyob
          </a>
          <a
            href="/api/auth/sso/start?prompt=create"
            className="rounded-xl border border-gray-300 dark:border-gray-600 px-6 py-3 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Créer un compte
          </a>
        </div>
        <Link href="/" className="mt-6 block text-center text-sm text-blue-600 dark:text-blue-400 hover:underline">
          Continuer sans compte
        </Link>
      </div>
    </main>
  );
}
