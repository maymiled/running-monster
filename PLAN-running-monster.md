# PLAN — « Running Monster » : app perso d'entraînement (planning + muscu + WHOOP)

> À coller en **plan mode** dans Claude Code, à la racine du repo `whoop-mcp` (déjà existant : serveur MCP WHOOP sur Cloudflare Workers, OAuth WHOOP v2, KV `OAUTH_KV`).
> **Consigne à Claude Code : lis d'abord tout le repo, installe les skills de la Phase 0, pose-moi les questions de la section 14, puis propose le plan détaillé fichier par fichier. N'écris aucun code avant ma validation.**

---

## 1. Contexte et objectif

Je suis May, je m'entraîne pour **la course à pied (10 km, base aérobie en Z2), l'Hyrox et la muscu**. Je travaille toute la journée, donc mon temps est très contraint.

Objectif : une **web app perso (PWA installable sur iPhone)** qui remplace ma Google/Claude Sheet de suivi et qui :
1. affiche le **planning de la semaine** et me laisse cocher chaque séance ;
2. **coche automatiquement** les séances détectées par mon WHOOP ;
3. me permet de **logger ma muscu série par série** (charges, reps) et de voir ma progression ;
4. affiche ma **récup / VFC / sommeil / strain** ;
5. expose tout ça à **Claude via MCP** (même Worker) pour que Claude fasse le bilan hebdo et écrive la semaine suivante dans l'app.

Utilisatrice unique : moi. Pas de multi-utilisateurs, pas de comptes.

---

## 2. Principes non négociables (données de santé)

- **Tout sur mon compte Cloudflare** (plan gratuit). Aucun service tiers ne stocke mes données.
- **D1 créée avec `--jurisdiction eu`** (choix uniquement possible à la création, à faire dès le départ). KV `OAUTH_KV` : jurisdiction `eu` aussi si on la recrée.
- **Cloudflare Access** devant l'UI et l'API (`/`, `/api/*`) : seul mon email peut entrer (code OTP email ou Google). Le Worker **vérifie aussi le JWT Access** (`Cf-Access-Jwt-Assertion`, audience + clés publiques de l'équipe) : défense en profondeur, pas de confiance aveugle dans l'en-tête.
- Les routes OAuth/MCP (`/mcp`, `/authorize`, `/callback`, `/token`, `/register`, `/.well-known/*`) sont **exclues d'Access** (politique « bypass ») car protégées par leur propre OAuth, avec la liste blanche `ALLOWED_WHOOP_USER_IDS` **obligatoire** (refuser tout si vide en prod).
- **WHOOP en lecture seule**. Jetons WHOOP uniquement côté serveur (KV), jamais envoyés au navigateur.
- **Aucun secret dans le code ni dans git** (`wrangler secret put`, `.dev.vars` ignoré).
- Minimisation : ne stocker que les champs utiles (pas de données brutes inutiles). Bouton « Supprimer toutes mes données » dans Réglages.
- En-têtes de sécurité : CSP stricte, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. Pas de scripts tiers, pas d'analytics, polices auto-hébergées.

---

## 3. Stack technique

- **Un seul Worker** (le repo existant) qui sert : l'UI statique (Workers Static Assets), l'API REST (`/api/*`, Hono), le serveur MCP (`/mcp`), l'OAuth WHOOP, un **Cron Trigger** de synchro.
- **D1** (SQLite) + **Drizzle ORM** + migrations versionnées (`wrangler d1 migrations`).
- **Front** : React + Vite + TypeScript strict, **Tailwind CSS v4**, **shadcn/ui** (composants copiés dans le repo), **Recharts** via les charts shadcn, **TanStack Query** pour le cache/optimistic updates, **Zod** partagé front/back, `vite-plugin-pwa` (manifest, icônes, offline basique de l'app shell).
- Météo : **Open-Meteo** (gratuit, sans clé) pour Paris 16e, appelée côté Worker.
- Tests : **Vitest + @cloudflare/vitest-pool-workers** (API, sync, matching), **Playwright** (screenshots mobile 390×844 en dark et light).

---

## 4. Phase 0 : skills à installer (avant tout code)

Installer en **scope projet** (commités dans le repo) avec la CLI skills.sh, **uniquement depuis les dépôts officiels**. ⚠️ skills.sh liste des copies au nom trompeur hébergées sur `*.surge.sh` (ex. « shadcn-tokens-ui.surge.sh », « vercel-react-kit.surge.sh », « cloudflare-edge-kit.surge.sh », « security-owasp-kit.surge.sh ») : **ne pas les installer**. Lire chaque `SKILL.md` avant installation.

```bash
# Découverte (méta-skill pour chercher d'autres skills au fil du projet)
npx skills add vercel-labs/skills --skill find-skills -a claude-code

# Cloudflare (officiel)
npx skills add cloudflare/skills --skill wrangler --skill workers-best-practices --skill cloudflare --skill web-perf -a claude-code

# UI / design
npx skills add anthropics/skills --skill frontend-design -a claude-code
npx skills add vercel-labs/agent-skills --skill web-design-guidelines --skill vercel-react-best-practices -a claude-code
npx skills add shadcn-ui/ui --skill shadcn -a claude-code
npx skills add emilkowalski/skills --skill apple-design -a claude-code        # finition, motion, détails « Apple »
npx skills add leonxlnx/taste-skill --skill design-taste-frontend -a claude-code  # anti « AI slop »
npx skills add designed-by-ai/skills --skill design-mobile-apps -a claude-code   # patterns mobile
```

Puis utiliser **find-skills** (`npx skills find <mot>`) pour chercher et me **proposer** (sans installer) : `pwa`, `d1`, `drizzle`, `recharts`, `accessibility`, `playwright`, `security audit`. Critères : dépôt officiel ou auteur reconnu, nombre d'installs, étoiles GitHub, contenu du SKILL.md relu.

Créer ensuite un **`DESIGN.md`** à la racine (tokens, typo, couleurs, règles) que tous les agents/skills suivent.

---

## 5. Direction de design (tendances 2026 appliquées à mon cas)

Références à étudier : l'app **WHOOP** (divulgation progressive : score en un coup d'œil, puis tendance, puis détail ; fond sombre fonctionnel), **Linear** (UI « barely-there », calme), **Runna/Strava** (plan de course lisible), **Apple Fitness** (anneaux).

Règles :
- **Dark par défaut** (salle de sport sombre, footing à 7h), light disponible. Tokens sémantiques (`--bg`, `--surface`, `--text`, `--accent-*`) pour générer les deux thèmes.
- **Glanceable** : gros chiffres en `tabular-nums`, une info principale par carte, lisible à bout de bras.
- **Une main, mid-set** : cibles tactiles ≥ 48 px, actions principales dans la moitié basse, navigation en tab bar en bas (Aujourd'hui / Semaine / Muscu / Progrès / Réglages).
- **Bento avec hiérarchie réelle** sur « Aujourd'hui » (la taille d'une tuile = son importance), pas un mur de cartes identiques.
- **Motion utile et discrète** : springs courts (cocher une séance, valider une série), `prefers-reduced-motion` respecté.
- **Couleur = type de séance**, identique partout (comme ma Sheet) : Course bleu, Muscu orange, Hyrox violet, Abcore teal, Balance vert, Pilates magenta, Repos gris. Récup WHOOP : vert / jaune / rouge.
- **Élément signature** : un « anneau de semaine » segmenté par séance (se remplit quand je coche).
- Typo : une seule famille sans-serif moderne auto-hébergée (ex. Geist ou Inter), échelle courte (4-5 tailles), titres généreux.
- **Anti AI-slop** : pas de dégradés violets génériques, pas d'emoji décoratifs, pas de glassmorphism partout, pas de texte de remplissage. Accessibilité **WCAG AA** (contrastes vérifiés dans les deux thèmes, focus visible, labels).
- Langue de l'UI : **français**, ton direct et court.

---

## 6. Modèle de données (D1)

- `availability` : créneaux types par jour (matin tôt / midi / soir, TT oui/non). Valeurs initiales : lun soir ; mar midi (+ soir à la rigueur) ; mer matin tôt (+ soir peut-être) ; jeu soir ; ven midi et soir (TT) ; sam Hyrox 16h + Balance (**créneaux fixes, champ `locked`** : jamais déplacés ni supprimés par Claude/MCP) ; dim pilates reformer + libre.
- `weeks` (`id`, `start_date` lundi, `notes`, `review` texte du bilan).
- `planned_sessions` (`id`, `week_id`, `date`, `slot`, `type` enum, `title`, `details` JSON, `priority` core/bonus, `status` todo/done/partial/skipped, `done_source` manual/whoop, `whoop_workout_id`, `feeling` 1-5, `note`).
- `strength_templates` + `template_exercises` (ordre, séries, reps cibles, repos).
- `set_logs` (`session_id`, `exercise`, `set_no`, `reps`, `weight_kg`, `rpe`, `created_at`).
- Cache WHOOP : `whoop_workouts`, `whoop_recovery`, `whoop_sleep`, `whoop_cycles` (champs formatés déjà présents dans `src/whoop.ts`, + `raw_updated_at`).
- `sync_state` (dernier sync, erreurs).

**Données de départ (seed)**, mes 3 séances muscu :
- **Jambes A, ischios/fessiers** : hip thrust 4×10, fente bulgare 4×10, sumo squat 4×12, leg curl 3×15, abduction 3×15.
- **Jambes B, quadris** : hack squat 4×10, leg press 4×10, goblet squat 4×12, leg extension 3×15, adduction 3×15.
- **Haut du corps** : chest press 4×10, tirage vertical 4×10, shoulder press 4×10, tirage horizontal 4×10, biceps curl 3×10, extension triceps 3×10.

Import des semaines « Sem. 7 déc » et « Sem. 14 déc » depuis un CSV exporté de ma Sheet.

---

## 7. Synchro WHOOP et matching automatique

- **Cron** toutes les 3 h + bouton « Synchroniser » : récupère les 3 derniers jours (workouts, recovery, sleep, cycles) et fait un upsert dans D1. Respecter les limites WHOOP, avec backoff sur 429.
- Les outils MCP WHOOP existants lisent **d'abord le cache D1** (et l'API en secours).
- **Matching** séance planifiée ↔ workout WHOOP : même date (fuseau Europe/Paris) + correspondance de sport (running → Course ; functional fitness/HIIT → Hyrox ; weightlifting/strength → Muscu ; pilates → Pilates…, table de correspondance éditable). Durée ≥ 60 % du prévu → `done` ; sinon → `partial`. Jamais d'écrasement d'un statut que j'ai mis à la main. Un workout WHOOP non planifié apparaît comme « séance bonus ».

---

## 8. Écrans v1

1. **Aujourd'hui** : récup du jour (grand chiffre + couleur), VFC et FC repos vs moyenne 7 j, sommeil, séance(s) prévue(s) avec météo du créneau (si course dehors) et bouton « C'est fait », anneau de semaine.
2. **Semaine** : liste par jour, puces colorées par type, cases à cocher (optimistic UI), indicateur « auto WHOOP », compteurs (séances faites / muscu / course / km), navigation semaine précédente/suivante, réorganiser une séance d'un jour à l'autre.
3. **Séance muscu (logger)** : exercices du template, séries pré-remplies avec les charges de la dernière fois, +/− gros boutons, minuteur de repos, validation série par série, résumé de fin (volume total, records).
4. **Progrès** : km de course / semaine, temps en Z2, volume muscu par séance-type, meilleure série par exercice, VFC et récup sur 30/90 j, taux de respect du plan par semaine.
5. **Réglages** : disponibilités, templates muscu, correspondance des sports, thème, export JSON/CSV, suppression totale des données, état de la synchro.

États vides, états de chargement (skeletons) et erreurs soignés partout.

---

## 9. API REST (`/api/*`, derrière Access)

`GET/PUT /api/weeks/:start`, `PATCH /api/sessions/:id`, `POST /api/sessions`, `GET /api/today`, `GET/POST /api/strength/:sessionId/sets`, `GET /api/progress?range=`, `POST /api/sync`, `GET /api/export`, `DELETE /api/data`. Validation Zod sur toutes les entrées.

---

## 10. Outils MCP à ajouter (pour Claude coach)

En plus des outils WHOOP existants :
- `get_week_plan(week_start)` : plan + statuts + notes/ressentis.
- `set_week_plan(week_start, sessions[])` : crée ou remplace le plan d'une semaine (refuse d'écraser des séances déjà `done` et ne touche jamais aux séances `locked` : Hyrox samedi 16h, Balance).
- `update_session(id, …)` : statut, note, déplacement.
- `get_strength_history(exercise?, weeks?)`.
- `get_availability()` / `set_availability()`.
- `weekly_review(week_start)` : un seul appel qui regroupe plan vs réalisé + données WHOOP + muscu (pour économiser les tours).

---

## 11. Règles de coaching (à documenter dans `COACHING.md`, utilisées par Claude via MCP)

- Minimum **2 muscu/semaine** (idéalement 2 jambes + 1 haut ; à défaut 1 jambes + 1 haut), **alterner jambes A / B** d'une semaine à l'autre.
- **Créneaux fixes (immuables, toujours planifiés en premier)** : **Hyrox le samedi à 16h** puis **Balance** juste après. Tout le reste se place autour.
- **1 fractionné/semaine, jour flexible** selon les dispos et la récup (tapis si nuit/pluie), jamais la veille de l'Hyrox ; **sortie longue le week-end** ; footings en Z2 (~7'/km, 149-160 bpm).
- Pas de jambes lourdes la veille de l'Hyrox ; pas deux séances jambes lourdes d'affilée.
- Course : +10 % de volume maximum d'une semaine à l'autre ; semaine allégée après une course ou une mauvaise semaine.
- Pluie ≥ 50 % ou > 3 mm → pas de course dehors ce créneau.
- Récup WHOOP < 34 % → transformer la séance intense en facile ; 3 nuits < 6 h → alléger.
- Plans **réalistes** : séances « core » vs « bonus », mieux vaut 5 séances faites que 8 prévues.

---

## 12. Phases et critères d'acceptation

0. **Setup** : skills (§4), `DESIGN.md`, `COACHING.md`, D1 `--jurisdiction eu`, Drizzle, structure monorepo `src/worker` + `src/web`. ✅ `npm run dev` sert UI + API + MCP en local.
1. **Données** : schéma, migrations, seed (templates + dispos). ✅ migrations rejouables, tests Vitest verts.
2. **Synchro WHOOP + matching** : cron, cache, matching. ✅ tests sur des workouts fictifs (run, Hyrox, muscu, non planifié, statut manuel préservé).
3. **API** : routes §9 + vérification JWT Access. ✅ toute requête sans JWT valide → 401 (testé).
4. **Design system** : tokens dark/light, typo, composants shadcn thémés, anneau de semaine. ✅ page « kitchen sink » + screenshots Playwright, contrastes AA vérifiés.
5. **Écrans** §8, mobile-first. ✅ parcours complet au doigt sur iPhone (PWA installée), Lighthouse ≥ 90 (perf, a11y, best practices).
6. **MCP coach** §10. ✅ depuis claude.ai : « fais le bilan de ma semaine et prépare la suivante » écrit bien le plan dans l'app.
7. **Sécurité et déploiement** : Access (UI/API) + bypass routes OAuth/MCP, `ALLOWED_WHOOP_USER_IDS` rempli, en-têtes de sécurité, revue avec le skill `workers-best-practices`. ✅ checklist §2 cochée, test d'accès depuis une navigation privée refusé.
8. **Migration** : import CSV de la Sheet. ✅ mes 2 semaines apparaissent avec leurs statuts.

---

## 13. Hors périmètre v1 (v2 possible)

Coach IA **dans l'app** (via l'API Claude/Mistral ou Azure Foundry, pour que les données ne passent pas par une conversation claude.ai) ; notifications push (rappel la veille d'une séance) ; Strava ; partage ; multi-utilisateurs.

---

## 14. Questions à me poser avant de coder

1. Nom de domaine : `*.workers.dev` suffit, ou domaine perso ?
2. Connexion Access : code par email ou Google ?
3. Unités et format : kg, km, allure en min/km, semaine du lundi au dimanche : OK ?
4. Ressenti après séance : échelle 1-5 + note libre, ça me va ?
5. Faut-il garder la Google/Claude Sheet en parallèle quelques semaines ?
