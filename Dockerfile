# Build Next.js du front de recherche, pour la chaîne yowyob (GitLab).
# Copie à la racine de .github/Dockerfile : la recopie mère -> miroir de la chaîne préserve le
# .github/ du miroir, un Dockerfile rangé là n'y arriverait donc jamais. Garder les deux identiques.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG NEXT_PUBLIC_API_URL
# IA activée (GROQ_API_KEY requise à l'exécution) ; --build-arg NEXT_PUBLIC_AI_ENABLED=false pour la couper
ARG NEXT_PUBLIC_AI_ENABLED=true
ENV NEXT_PUBLIC_AI_ENABLED=$NEXT_PUBLIC_AI_ENABLED
ARG NEXTAUTH_SECRET=build-time-placeholder-overridden-at-runtime
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXTAUTH_SECRET=$NEXTAUTH_SECRET
RUN npm run build

FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/next.config.mjs ./next.config.mjs
EXPOSE 3000
CMD ["npm","run","start","--","-p","3000","-H","0.0.0.0"]
