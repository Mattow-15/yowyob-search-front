# Déploiement du frontend Yowyob Search — serveur du Kernel

Ce dossier déploie le frontend Next.js (`search-front`). Le backend et le service d'embeddings
sont déployés depuis le dépôt **yowyob-search-back** (dossier `deploy/`), à lancer **en premier**.

Les deux projets partagent le réseau Docker `yowyob` : le front joint le backend à
`http://yowyob-search:8080`, et Traefik sert les deux sur le même domaine (le backend prend
`/api/search`, `/api/index`, `/api/geo`, `/api/crawler`, `/actuator` ; le front prend le reste).

## Prérequis

- Le backend `yowyob-search` est démarré sur le réseau `yowyob`.
- **Kernel** : tenant officiel et client application (`clientId` + `apiKey`).
- **Groq** : clé de production et nom du modèle actif (le même que pour le backend).
- **Serveur** : Traefik (`websecure`, `letsencrypt`), DNS du domaine, accès à l'image GHCR.

## Mise en route

```bash
mkdir -p ~/yowyob-search-front && cd ~/yowyob-search-front
# copier docker-compose.core.yml et .env.core.example
cp .env.core.example .env && nano .env

docker compose -f docker-compose.core.yml config >/dev/null && echo OK
docker compose -f docker-compose.core.yml up -d
docker compose -f docker-compose.core.yml ps
```

## Vérifications

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://search.yowyob.com     # 200
docker compose -f docker-compose.core.yml logs search-front | tail
```

## Retour arrière

Remettre le tag d'image précédent dans `.env` (`SEARCH_FRONTEND_IMAGE`), puis
`docker compose -f docker-compose.core.yml up -d`.
