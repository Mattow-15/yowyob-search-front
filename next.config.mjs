/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Empêche next dev de créer un AGENTS.md dans le dépôt.
  agentRules: false,
  experimental: { agentUpgrade: false },

  // Redirige les appels backend vers le gateway Next.js (qui ajoute les auth headers).
  // Permet au frontend local de taper sur le backend déployé sans exposer les clés API.
  async rewrites() {
    return [
      { source: '/api/search/:path*', destination: '/api/gateway/api/search/:path*' },
      { source: '/api/users/:path*',  destination: '/api/gateway/api/users/:path*' },
      { source: '/api/index/:path*',  destination: '/api/gateway/api/index/:path*' },
      { source: '/api/geo/:path*',    destination: '/api/gateway/api/geo/:path*' },
    ];
  },
  
  // Images
  images: {
    remotePatterns: [
      { hostname: 'localhost' },
      { hostname: 'api-services.yowyob.com' },
      { hostname: 'maps.googleapis.com' },
      { hostname: 'lh3.googleusercontent.com' },
    ],
    formats: ['image/avif', 'image/webp'],
  },

  // Variables d'environnement
  env: {
    API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    WS_URL: process.env.NEXT_PUBLIC_WS_URL,
  },
};

export default nextConfig;
