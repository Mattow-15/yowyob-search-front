/**
 * Proxy serveur vers le backend YowYob (gateway distante).
 *
 * Le navigateur appelle sa PROPRE origine (`/api/gateway/...`) → cette route relaie
 * la requête vers `BACKEND_API_URL` en injectant les clés `X-Client-Id` / `X-Api-Key`
 * côté serveur. Avantages :
 *   - les clés API ne sont JAMAIS exposées au navigateur ;
 *   - pas de problème de CORS (appel same-origin) ;
 *   - point unique d'injection d'auth.
 *
 * Mapping : `/api/gateway/api/search?q=x` → `${BACKEND_API_URL}/api/search?q=x`
 *
 * Variables d'environnement (côté serveur, NON `NEXT_PUBLIC_`) :
 *   - BACKEND_API_URL        (défaut http://localhost:8080)
 *   - BACKEND_API_CLIENT_ID  → en-tête X-Client-Id
 *   - BACKEND_API_KEY        → en-tête X-Api-Key
 *   - BACKEND_API_TENANT_ID  → en-tête X-Tenant-Id (optionnel, schéma Kernel)
 */

import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const BACKEND_URL = (process.env.BACKEND_API_URL || 'http://localhost:8080').replace(/\/$/, '');
const AUTH_BACKEND_URL = (process.env.AUTH_BACKEND_URL || BACKEND_URL).replace(/\/$/, '');
const CLIENT_ID = process.env.BACKEND_API_CLIENT_ID || '';
const API_KEY = process.env.BACKEND_API_KEY || '';
const TENANT_ID = process.env.BACKEND_API_TENANT_ID || '';

// En-têtes entrants relayés tels quels vers le backend.
// x-forwarded-for / x-real-ip : indispensables pour que le backend géolocalise
// l'IP réelle de l'utilisateur (ex. position à la connexion).
const FORWARDED_HEADERS = ['authorization', 'content-type', 'accept', 'x-user-id', 'x-forwarded-for', 'x-real-ip'];

// Seules routes ouvertes au navigateur : le proxy ajoute la clé d'API du serveur, donc tout ce qui
// est autorisé ici l'est pour n'importe quel visiteur. Jamais /api/index (écriture dans l'index)
// ni /api/crawler. Toute nouvelle route utilisée par le front doit être ajoutée à cette liste.
const ALLOWED_ROUTES: Array<{ method: string; path: RegExp }> = [
  { method: 'GET', path: /^\/api\/search(\/[^/]+(\/details)?)?$/ },
  { method: 'GET', path: /^\/api\/geo\/(geocode|distance|ip-location)$/ },
  { method: 'POST', path: /^\/api\/auth\/(login|register|logout|refresh)$/ },
  { method: 'PUT', path: /^\/api\/auth\/change-password$/ },
];

/** Chemin backend normalisé et ré-encodé (« .. » résolus), ou null s'il n'est pas autorisé. */
function resolveAllowedPath(method: string, segments: string[]): string | null {
  let pathname: string;
  try {
    const encoded = segments.map((segment) => encodeURIComponent(decodeURIComponent(segment)));
    pathname = new URL(`/${encoded.join('/')}`, 'http://proxy').pathname;
  } catch {
    return null;
  }
  // Un « / », « \\ » ou « ; » encodé pourrait être réinterprété par le backend.
  if (/%2f|%5c|%3b|%25/i.test(pathname)) return null;
  return ALLOWED_ROUTES.some((route) => route.method === method && route.path.test(pathname)) ? pathname : null;
}

async function proxy(
  req: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> }
): Promise<NextResponse> {
  const { path } = await ctx.params;
  const allowedPath = resolveAllowedPath(req.method, path || []);
  if (!allowedPath) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
  const isKernelLogin = allowedPath === '/api/auth/login';
  const targetBase = allowedPath.startsWith('/api/auth/') ? AUTH_BACKEND_URL : BACKEND_URL;
  const target = `${targetBase}${allowedPath}${req.nextUrl.search}`;

  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Injection des clés d'API (côté serveur uniquement).
  if (CLIENT_ID) headers.set('X-Client-Id', CLIENT_ID);
  if (API_KEY) headers.set('X-Api-Key', API_KEY);
  if (TENANT_ID) headers.set('X-Tenant-Id', TENANT_ID);

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  let body = hasBody ? await req.arrayBuffer() : undefined;
  if (isKernelLogin && body && body.byteLength > 0) {
    try {
      const credentials = JSON.parse(new TextDecoder().decode(body));
      body = new TextEncoder().encode(JSON.stringify({
        principal: credentials.principal || credentials.email,
        password: credentials.password,
      })).buffer;
    } catch {
      return NextResponse.json({ error: 'Invalid login payload' }, { status: 400 });
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: req.method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch (err) {
    console.error('[gateway] Backend injoignable :', target, err);
    return NextResponse.json(
      { error: 'Backend injoignable via le proxy' },
      { status: 502 }
    );
  }

  const resHeaders = new Headers();
  const contentType = upstream.headers.get('content-type');
  if (contentType) resHeaders.set('content-type', contentType);

  if (isKernelLogin && contentType?.includes('application/json')) {
    const kernelResponse = await upstream.json();
    const login = kernelResponse?.data;
    if (upstream.ok && kernelResponse?.success && login?.accessToken) {
      return NextResponse.json({
        success: true,
        user: {
          id: login.id,
          email: login.email,
          name: login.username || login.email,
        },
        accessToken: login.accessToken,
        refreshToken: login.sessionToken,
      }, { status: upstream.status });
    }
    return NextResponse.json(kernelResponse, { status: upstream.status });
  }

  const payload = await upstream.arrayBuffer();
  return new NextResponse(payload, { status: upstream.status, headers: resHeaders });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
