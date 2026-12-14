<div align="center">

<img src="docs/hero.png" alt="Running Monster : trois écrans de l'app, Aujourd'hui, Semaine et Santé, sur un fond de peinture fluide rouille, denim et ocre" width="100%">

<h3>Mon planning sport, ma santé WHOOP et mes ressentis, avec Claude comme coach.</h3>

<p>
<img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white">
<img alt="D1 en UE" src="https://img.shields.io/badge/D1-juridiction%20UE-F38020?style=flat-square&logo=sqlite&logoColor=white">
<img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black">
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white">
<img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
<img alt="MCP" src="https://img.shields.io/badge/MCP-serveur%20distant-D4582C?style=flat-square">
<img alt="WHOOP API v2" src="https://img.shields.io/badge/WHOOP-API%20v2-1D1511?style=flat-square">
<img alt="Construit avec Claude Code" src="https://img.shields.io/badge/construit%20avec-Claude%20Code-D97757?style=flat-square&logo=anthropic&logoColor=white">
</p>

<a href="#-pourquoi">Pourquoi</a> ·
<a href="#-les-écrans">Écrans</a> ·
<a href="#-architecture">Architecture</a> ·
<a href="#-démarrer-en-local">Démarrer</a> ·
<a href="#-déployer">Déployer</a> ·
<a href="#-feuille-de-route">Feuille de route</a>

</div>

<br>

## ✦ Pourquoi

Je cours, je fais de l'Hyrox et de la muscu, et je travaille toute la journée. Les plans d'entraînement classiques ignorent mes vrais créneaux, mon WHOOP sait comment je récupère mais ne parle pas à mon planning, et mes ressentis après séance se perdent.

**Running Monster** met tout au même endroit :

- **un planning qui respecte mes dispos réelles** (matin tôt, midi en télétravail, soir après 19h), avec les créneaux fixes qui ne bougent pas : Hyrox le samedi à 16h puis le cours de balance ;
- **mes données WHOOP** (récup, VFC, FC au repos, sommeil, séances) synchronisées automatiquement, qui cochent toutes seules les séances faites ;
- **un journal de ressentis** après chaque séance, à l'écrit ou à la voix ;
- **Claude comme coach** : il lit tout ça via un serveur MCP, fait le bilan de la semaine et prépare la suivante.

Un objectif de fond guide l'ensemble : **faire baisser ma FC au repos**. L'app ne promet pas de cible magique, elle montre la tendance sur des mois et ce qui la fait bouger.

## ✦ Les écrans

<table>
<tr>
<td width="33%" align="center"><img src="docs/screenshots/aujourdhui.png" alt="Écran Aujourd'hui"><br><sub><b>Aujourd'hui</b><br>la séance du jour, la récup WHOOP et un conseil adapté</sub></td>
<td width="33%" align="center"><img src="docs/screenshots/semaine.png" alt="Écran Semaine"><br><sub><b>Semaine</b><br>la semaine en peinture : chaque strate se colore quand la séance est faite</sub></td>
<td width="33%" align="center"><img src="docs/screenshots/sante.png" alt="Écran Santé"><br><sub><b>Santé</b><br>FC au repos en tendance sur 3 mois, endurance facile, sommeil, VFC</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/seance-muscu.png" alt="Fiche d'une séance de muscu"><br><sub><b>Séance muscu</b><br>les exercices, séries × répétitions</sub></td>
<td align="center"><img src="docs/screenshots/seance-course.png" alt="Fiche d'une séance de course"><br><sub><b>Séance course</b><br>le déroulé, de l'échauffement au retour au calme</sub></td>
<td align="center"><img src="docs/screenshots/ressenti.png" alt="Saisie du ressenti"><br><sub><b>Ressenti</b><br>note 1–5, mots-clés, texte ou dictée vocale</sub></td>
</tr>
</table>

<sub>Les chiffres WHOOP et les notes visibles sur les captures sont des données de démonstration.</sub>

## ✦ Ce que fait l'app

| | |
|---|---|
| 🗓️ **Planning** | Semaine jour par jour, séances « core » et « bonus », créneaux fixes verrouillés, mise à jour instantanée quand on coche |
| 🎨 **La semaine en peinture** | Une strate de peinture marbrée par séance, qui prend la couleur de son sport quand elle est faite. Dessinée en SVG à partir des vraies données |
| ❤️ **Santé** | Récup du jour avec conseil (« récup basse : fais le fractionné en version facile »), FC au repos et sa pente sur 3 mois, minutes en zones 1–2 par semaine, sommeil, VFC |
| 📝 **Journal** | Ressenti après chaque séance : note, mots-clés (fatiguée, courbatures, fière…), texte ou dictée vocale |
| 🔄 **Synchro WHOOP** | En quasi temps réel par webhooks signés, avec une synchro de rattrapage toutes les 3 heures. Coche automatiquement la séance du plan qui correspond, sans jamais écraser ce que j'ai saisi moi-même |
| 🤖 **Claude coach** | Serveur MCP : Claude lit les données WHOOP et le planning, fait le bilan et prépare la semaine suivante |

## ✦ Architecture

Un seul Cloudflare Worker fait tout tourner, sur un compte gratuit.

```mermaid
flowchart LR
    phone["📱 App<br/>(React, PWA)"]
    claude["🤖 Claude<br/>(claude.ai)"]
    whoop[("WHOOP<br/>API v2")]

    subgraph cf["Cloudflare (mon compte)"]
        access{{"Cloudflare Access<br/>seul mon e-mail"}}
        subgraph worker["Worker running-monster"]
            api["/api<br/>planning · santé · journal"]
            mcp["/mcp<br/>outils pour Claude"]
            hook["/webhooks/whoop<br/>signature HMAC"]
            cron["Cron 3 h<br/>rattrapage"]
        end
        vault[["TokenVault<br/>Durable Object · UE<br/>jetons chiffrés"]]
        d1[("D1 · UE<br/>planning, journal,<br/>cache WHOOP")]
    end

    phone -- HTTPS --> access --> api
    claude -- OAuth --> mcp
    whoop -- "événement signé" --> hook
    api -- "lit / écrit" --> d1
    hook --> d1
    cron --> d1
    mcp -- lit --> d1
    hook & cron & mcp -- "jeton valide" --> vault
    vault -- "rafraîchit, un seul à la fois" --> whoop
```

**Pourquoi un Durable Object pour les jetons ?** WHOOP donne des jetons de rafraîchissement **à usage unique**. Si la synchro et Claude rafraîchissent en même temps, l'un des deux utilise un jeton déjà consommé et la connexion casse. KV est « cohérent à terme » et sans verrou : il ne protège pas de ça. Un Durable Object est une instance unique et fortement cohérente : toutes les demandes partagent un seul rafraîchissement, et le nouveau jeton est **enregistré avant d'être utilisé**.

**Le trajet d'un clic sur « C'est fait »** : l'écran se met à jour tout de suite (mise à jour optimiste) → la requête `PATCH /api/sessions/:id` passe Cloudflare Access → le Worker revérifie le badge signé (JWT) → Zod valide le message et les règles (on ne déplace pas l'Hyrox du samedi) → D1 enregistre → si le serveur refuse, l'écran revient en arrière et affiche l'erreur.

### Sécurité : des données de santé

| Couche | Ce qu'elle fait |
|---|---|
| Cloudflare Access | Personne n'atteint l'app sans se connecter avec mon e-mail |
| Vérification JWT dans le code | Même une requête qui contournerait Access est refusée ; sans configuration, l'API refuse tout (elle échoue « fermée ») |
| Liste blanche WHOOP | Seul mon compte WHOOP peut se connecter au serveur MCP ; liste vide = personne |
| Jetons chiffrés | Jetons WHOOP chiffrés en AES-GCM dans un Durable Object restreint à l'UE |
| Webhooks signés | Signature HMAC vérifiée en temps constant, horodatage de moins de 10 min, dédoublonnage par `trace_id` |
| Anti-CSRF | Toute écriture sur l'API doit venir de l'app elle-même (en-tête `Origin`) |
| Lecture seule | Aucun droit d'écriture demandé à WHOOP |
| Données en Europe | Base D1 créée avec la juridiction `eu` |
| Secrets hors du code | Identifiants WHOOP en secrets Cloudflare, jamais dans git |
| Validation partout | Chaque requête passe par Zod ; tout champ inattendu est rejeté |
| Chaîne d'approvisionnement | CI GitHub (types, tests, build, audit) et Dependabot chaque semaine |
| En-têtes | CSP stricte, `nosniff`, pas de framing, micro autorisé seulement pour la dictée |

## ✦ Le design

Direction **« peinture fluide »**, d'après la palette *Colormix 2026 Anthology* : espresso, rouille, cuivre, ocre, argile, sable, denim, crème. Une couleur par sport, la même partout.

| Course | Muscu | Hyrox | Pilates | Balance | Abcore |
|:-:|:-:|:-:|:-:|:-:|:-:|
| ![#5B8CC0](https://img.shields.io/badge/-%235B8CC0-5B8CC0?style=flat-square) | ![#D4582C](https://img.shields.io/badge/-%23D4582C-D4582C?style=flat-square) | ![#E3A043](https://img.shields.io/badge/-%23E3A043-E3A043?style=flat-square) | ![#DC8F7B](https://img.shields.io/badge/-%23DC8F7B-DC8F7B?style=flat-square) | ![#CDB393](https://img.shields.io/badge/-%23CDB393-CDB393?style=flat-square) | ![#8FA0B2](https://img.shields.io/badge/-%238FA0B2-8FA0B2?style=flat-square) |

Titres en Archivo élargie, extra-grasse et italique, comme une affiche de course ; chiffres en Archivo étroite, comme un dossard. Toutes les règles sont dans [`DESIGN.md`](DESIGN.md).

## ✦ Démarrer en local

Prérequis : Node.js 20 ou plus.

```bash
git clone https://github.com/maymiled/running-monster.git
cd running-monster
npm install
npm run db:migrate:local   # crée la base de test (planning et séances muscu de départ)
npm run db:demo            # optionnel : 90 jours de fausses données WHOOP pour l'onglet Santé
npm run dev                # http://localhost:8788
```

En local, Cloudflare Access est désactivé (uniquement sur `localhost`, refusé partout ailleurs).

| Commande | Rôle |
|---|---|
| `npm run dev` | Construit l'app et lance le Worker en local |
| `npm run dev:web` | Lance seulement l'interface avec rechargement à chaud |
| `npm test` | Tests unitaires (Vitest) |
| `npm run type-check` | Vérifie les types du serveur et de l'app |
| `npm run deploy` | Construit et déploie sur Cloudflare |

## ✦ Déployer

<details>
<summary><b>Les 10 étapes (environ 30 min, depuis un ordinateur perso)</b></summary>

<br>

1. `npx wrangler login`
2. `npx wrangler kv namespace create OAUTH_KV` → copier l'id dans `wrangler.jsonc` (KV ne garde que l'état temporaire de connexion de Claude, aucune donnée de santé)
3. `npx wrangler d1 create running-monster --jurisdiction eu` → copier l'id dans `wrangler.jsonc` (la juridiction ne peut plus changer ensuite)
4. `npm run db:migrate:remote`
5. `npm run deploy` → noter l'URL `https://running-monster.<sous-domaine>.workers.dev` et mettre `MCP_RESOURCE` à `…/mcp`
6. Sur [developer.whoop.com](https://developer.whoop.com), créer une app : redirect `…/callback`, webhook `…/webhooks/whoop` (modèle v2), scopes `read:recovery read:cycles read:workout read:sleep read:profile read:body_measurement`
7. Secrets : `npx wrangler secret put` pour `WHOOP_CLIENT_ID`, `WHOOP_CLIENT_SECRET`, `COOKIE_ENCRYPTION_KEY` (`openssl rand -hex 32`) et `TOKEN_ENCRYPTION_KEY` (`openssl rand -base64 32`)
8. **Cloudflare Access** (Zero Trust, gratuit) : une application sur le domaine `workers.dev` limitée à mon e-mail, et une seconde en « Bypass » pour `/mcp`, `/authorize`, `/callback`, `/token`, `/register`, `/.well-known/*`, `/webhooks/*`. Reporter le *team domain* et l'*AUD* dans `ACCESS_TEAM_DOMAIN` et `ACCESS_AUD`, et l'e-mail dans `ACCESS_ALLOWED_EMAIL`
9. `npm run deploy`, puis ajouter le connecteur dans Claude (`…/mcp`). La première connexion est refusée et affiche mon `user_id` WHOOP : c'est voulu, la liste blanche est vide
10. Mettre ce `user_id` dans `ALLOWED_WHOOP_USER_IDS`, `npm run deploy`, et reconnecter

</details>

## ✦ Les outils MCP pour Claude

| Outil | Ce que Claude obtient |
|---|---|
| `weekly_summary` | Le bilan d'une semaine en un appel : séances, km de course, récup, VFC, sommeil et strain moyens |
| `get_workouts` | Les séances WHOOP : sport, durée, strain, FC moyenne et max, distance, allure, minutes par zone |
| `get_recovery` | La récup par jour : %, VFC, FC au repos, SpO2, température |
| `get_sleep` | Les nuits : heures dormies, sommeil profond, REM, performance |
| `get_cycles` | Le strain du jour |
| `get_profile` | Le profil WHOOP et les mensurations |

## ✦ Structure du projet

```
running-monster/
├── src/                  # le Worker (serveur)
│   ├── index.ts          # routage, serveur MCP, tâche planifiée
│   ├── api.ts            # API de l'app : semaine, séances, journal
│   ├── health.ts         # API santé : tendance FC au repos, VFC, sommeil
│   ├── sync.ts           # synchro WHOOP + coche automatique des séances
│   ├── token-vault.ts    # Durable Object : jetons WHOOP chiffrés, un seul rafraîchissement
│   ├── crypto.ts         # AES-GCM et vérification HMAC des webhooks
│   ├── access.ts         # vérification du badge Cloudflare Access
│   ├── whoop.ts          # client WHOOP : jetons, rafraîchissement, formatage
│   ├── whoop-handler.ts  # connexion OAuth WHOOP
│   └── shared/types.ts   # types communs au serveur et à l'app
├── web/src/              # l'app React
│   ├── screens/          # Aujourd'hui, Semaine, Santé
│   └── components/       # peinture de la semaine, fiche séance, journal…
├── migrations/           # schéma SQL de la base et données de départ
├── scripts/demo-whoop.sql
├── tests/
├── .claude/skills/       # fiches méthode pour Claude Code
├── DESIGN.md             # règles visuelles
└── PLAN-running-monster.md
```

## ✦ Construit avec Claude Code et des skills

Le projet a été conçu et codé avec Claude, en s'appuyant sur des **skills** de l'annuaire [skills.sh](https://skills.sh), installées dans [`.claude/skills`](.claude/skills) et relues avant usage. Seules des sources officielles ou reconnues ont été retenues.

| Skill | Source | Pour quoi |
|---|---|---|
| `find-skills` | vercel-labs/skills | Trouver d'autres skills |
| `wrangler`, `workers-best-practices`, `cloudflare`, `web-perf` | cloudflare/skills | Le serveur et le déploiement |
| `frontend-design` | anthropics/skills | Un design qui ne ressemble pas à un modèle générique |
| `web-design-guidelines`, `vercel-react-best-practices` | vercel-labs/agent-skills | Qualité d'interface et performance React |
| `shadcn` | shadcn-ui/ui | Composants accessibles |
| `apple-design` | emilkowalski/skills | Animations fluides |
| `crafting-effective-readmes` | softaworks/agent-toolkit | Ce README |

## ✦ Feuille de route

- [x] Planning de la semaine, créneaux fixes verrouillés
- [x] Design « peinture fluide », thèmes sombre et clair
- [x] Données WHOOP, synchro toutes les 3 h, coche automatique
- [x] Onglet Santé centré sur la FC au repos
- [x] Détail des séances et journal de ressentis avec dictée
- [x] Serveur MCP WHOOP pour Claude
- [x] Revue d'architecture : jetons dans un Durable Object chiffré, webhooks signés, anti-CSRF, CI et Dependabot
- [ ] Carnet de muscu : série par série, charges pré-remplies, minuteur de repos
- [ ] Outils MCP pour lire et écrire le planning (le bilan du dimanche écrit directement la semaine suivante)
- [ ] Outils MCP qui lisent le cache D1 plutôt que l'API WHOOP (plus rapide, moins d'appels)
- [ ] Tests d'intégration dans le vrai runtime (`@cloudflare/vitest-pool-workers`)
- [ ] App installable sur iPhone (PWA) et rappel la veille des séances
- [ ] Déploiement en production
- [ ] Base prête pour plusieurs utilisateurs, puis ouverture à quelques amis

## ✦ Ce que j'apprends

- Découper une app en **front-end** et **back-end**, et faire passer chaque action par une API.
- **OAuth** : donner un accès limité à WHOOP sans jamais partager mon mot de passe, et rafraîchir les jetons tout seul.
- La **concurrence** : deux traitements qui touchent la même donnée en même temps peuvent la casser ; un Durable Object les met en file.
- **Webhooks vs polling** : être prévenue d'un changement plutôt que de demander sans cesse, avec une synchro de rattrapage parce que des événements peuvent se perdre.
- La **défense en profondeur** : plusieurs protections empilées, et un serveur qui refuse tout quand il est mal configuré.
- Les **migrations SQL** : faire évoluer une base de données de façon reproductible.
- Un design **guidé par les données** : la peinture de la semaine n'est pas une décoration, c'est un graphique.

---

<div align="center">
<sub>Projet personnel · données de santé hébergées sur mon propre compte Cloudflare, en Europe · ne remplace pas un avis médical</sub>
</div>
