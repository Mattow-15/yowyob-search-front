# Déploiement du frontend Yowyob Search — serveur du Kernel

Ce dossier déploie le frontend Next.js (`search-front`). Le backend et le service d'embeddings
sont déployés depuis le dépôt **yowyob-search-back** (dossier `deploy/`), à lancer **en premier**.

Les deux projets partagent le réseau Docker `yowyob` : le front joint le backend à
`http://yowyob-search:8080`, et Traefik sert les deux sur le même domaine (le backend prend
`/api/search`, `/api/index`, `/api/geo`, `/api/crawler`, `/actuator` ; le front prend le reste).

## Prérequis

- Le backend `yowyob-search` est démarré sur le réseau `yowyob`.
- **Kernel** : tenant officiel et client application (`clientId` + `apiKey`).
- L'IA est désactivée dans l'image (`NEXT_PUBLIC_AI_ENABLED=false`) : aucune clé Groq n'est nécessaire.
- **Serveur** : Traefik (`websecure`, `letsencrypt`), DNS du domaine, Docker et accès Internet (l'image est construite sur le serveur).

## Mise en route

```bash
git clone https://github.com/Mattow-15/yowyob-search-front.git ~/yowyob-search-front
cd ~/yowyob-search-front/deploy
cp .env.core.example .env && nano .env

docker compose -f docker-compose.core.yml config >/dev/null && echo OK
docker compose -f docker-compose.core.yml up -d --build
docker compose -f docker-compose.core.yml ps
```

## Vérifications

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://search.yowyob.com     # 200
docker compose -f docker-compose.core.yml logs search-front | tail
```

## Retour arrière

Revenir au commit précédent (`git checkout <commit>`), puis
`docker compose -f docker-compose.core.yml up -d --build`.
