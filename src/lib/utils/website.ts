/**
 * Adresse web saisie librement → URL http(s) complète, ou `undefined` si elle est inutilisable.
 * Accepte « exemple.com » comme « https://exemple.com/page » ; refuse les e-mails, les autres
 * protocoles (`javascript:`…) et les textes comme « aucun ».
 */
export function normalizeWebsite(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  // Plusieurs adresses dans le même champ : on garde la première.
  const first = value.trim().split(/[\s;,]+/)[0];
  if (!first || /^[^/]+@[^/]+$/.test(first)) return undefined;

  const hasHttpScheme = /^https?:\/\//i.test(first);
  if (!hasHttpScheme && /^[a-z][a-z0-9+-]*:/i.test(first)) return undefined;
  try {
    const url = new URL(hasHttpScheme ? first : `https://${first.replace(/^\/+/, '')}`);
    const hasRealDomain = /^[^.]+.*\.(xn--[a-z0-9-]+|[a-z]{2,})\.?$/i.test(url.hostname);
    return hasRealDomain && !url.username ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Première adresse utilisable parmi plusieurs champs possibles. */
export function firstWebsite(...values: unknown[]): string | undefined {
  for (const value of values) {
    const website = normalizeWebsite(value);
    if (website) return website;
  }
  return undefined;
}

/** Première adresse d'image complète (http ou https) parmi plusieurs champs possibles. */
export function firstImageUrl(...values: unknown[]): string | undefined {
  return firstWebsite(...values.filter((value) => typeof value === 'string' && /^\s*https?:\/\//i.test(value)));
}
