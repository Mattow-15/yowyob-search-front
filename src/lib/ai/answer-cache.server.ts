/**
 * Mémoire des aperçus IA : la même recherche redonne la même réponse sans consommer de quota. Gardée
 * dans la mémoire du serveur, donc vidée à chaque redémarrage.
 */
const TTL_MS = 6 * 3600 * 1000;
const MAX_ANSWERS = 300;

const answers = new Map<string, { text: string; expiresAt: number }>();

export function getCachedAnswer(key: string): string | null {
  const cached = answers.get(key);
  return cached && cached.expiresAt > Date.now() ? cached.text : null;
}

export function cacheAnswer(key: string, text: string): void {
  answers.delete(key);
  answers.set(key, { text, expiresAt: Date.now() + TTL_MS });
  if (answers.size > MAX_ANSWERS) answers.delete(answers.keys().next().value!);
}
