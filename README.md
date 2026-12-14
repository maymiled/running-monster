# Running Monster

App perso d'entraînement (course, Hyrox, muscu) : planning de la semaine, séances à cocher, carnet de muscu, données WHOOP, et un serveur **MCP** pour que Claude fasse le coach.

Un seul Cloudflare Worker sert tout :

| Adresse | Rôle | Protégé par |
| --- | --- | --- |
| `/` | l'app (React, installable sur iPhone) | Cloudflare Access |
| `/api/*` | l'API de l'app | Cloudflare Access + vérification du JWT dans le code |
| `/mcp` | outils pour Claude (WHOOP, bientôt le planning) | OAuth WHOOP + liste blanche `ALLOWED_WHOOP_USER_IDS` |

Données : base **D1 en juridiction UE** (planning, muscu, cache WHOOP : récup, VFC, FC au repos, sommeil, séances), **KV** (jetons WHOOP). Une synchro tourne toutes les 3 h (Cron Trigger) et coche automatiquement les séances du plan qu'un entraînement WHOOP correspond. Voir `DESIGN.md` (design) et `PLAN-running-monster.md` (feuille de route).

## Structure

```
migrations/        schéma SQL de la base + données de départ
src/               le Worker (serveur)
  api.ts           l'API de l'app
  access.ts        contrôle du badge Cloudflare Access
  index.ts         serveur MCP + routage
  whoop.ts         client WHOOP (jetons, rafraîchissement)
  whoop-handler.ts connexion OAuth WHOOP
  shared/types.ts  types communs serveur + app
web/               l'app (React + Vite + Tailwind)
.claude/skills/    fiches méthode pour Claude Code (installées depuis skills.sh)
```

## En local

```bash
npm install
npm run db:migrate:local   # crée la base de test avec tes données de départ
npm run db:demo            # optionnel : 90 jours de fausses données WHOOP pour voir l'onglet Santé
npm run dev                # construit l'app puis lance tout sur http://localhost:8788
```

`npm run dev` désactive Cloudflare Access (uniquement sur `localhost`, refusé ailleurs).

## Déploiement (sur ton ordi perso, ~30 min)

1. `npx wrangler login`
2. `npx wrangler kv namespace create OAUTH_KV` → copier l'id dans `wrangler.jsonc`
3. `npx wrangler d1 create running-monster --jurisdiction eu` → copier l'id dans `wrangler.jsonc` (la juridiction ne peut plus être changée ensuite)
4. `npm run db:migrate:remote`
5. `npm run deploy` → note l'URL `https://running-monster.<toi>.workers.dev`, mets `MCP_RESOURCE` à `…/mcp`
6. App WHOOP sur developer.whoop.com : redirect `…/callback`, scopes `read:recovery read:cycles read:workout read:sleep read:profile read:body_measurement`
7. Secrets : `npx wrangler secret put WHOOP_CLIENT_ID`, `WHOOP_CLIENT_SECRET`, `COOKIE_ENCRYPTION_KEY` (`openssl rand -hex 32`)
8. **Cloudflare Access** (Zero Trust, gratuit) : application sur ton domaine `workers.dev`, politique « Allow » limitée à ton e-mail ; une 2ᵉ application en « Bypass » pour `/mcp`, `/authorize`, `/callback`, `/token`, `/register`, `/.well-known/*`. Copier le **team domain** et l'**AUD** dans `ACCESS_TEAM_DOMAIN` et `ACCESS_AUD`, ton e-mail dans `ACCESS_ALLOWED_EMAIL`.
9. `npm run deploy`, connecter le connecteur dans Claude (`…/mcp`), puis remplir `ALLOWED_WHOOP_USER_IDS` (demande ton `user_id` à Claude via `get_profile`) et redéployer.

Sans `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD`, l'API refuse tout (elle échoue « fermée »).

## Sécurité

- WHOOP en lecture seule ; jetons uniquement côté serveur.
- Aucun secret dans git (`.dev.vars` est ignoré).
- En-têtes de sécurité sur l'app (`web/public/_headers`), validation Zod de chaque requête, créneaux fixes (Hyrox, Balance) non déplaçables.
