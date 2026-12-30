# Consignes pour Claude — golf-midam (Carnet sportif : golf + tennis)

- Déploiement : push sur `main` (GitHub Pages). Jamais de clé ni de mot de passe dans le dépôt.
- Avant chaque push : `node --check js/app.js`, JSON valides, vérification en mode `?demo=1` (playwright), pas de débordement horizontal à 390 px.
- Incrémenter `APP_VERSION` (js/app.js) et les `?v=` d'index.html à chaque livraison.
- Plan et séances : `data/plan.json` = bibliothèque de séances (identifiants stables) + `practiceGoal` (objectif de séances, date butoir).
  Chaque séance faite = un document de la collection `completions` (session, date, status Faite/Partielle, blocksDone, rating, feedback) ;
  une séance se refait autant de fois que voulu. Les entraînements libres (`sessions`) comptent aussi dans l'objectif. `validations` = ancien modèle, lu en lecture seule.
  Exercices : `data/drills.json` ; toute séance ne référence que des `drill` existants. `measure` = champs de « Mes résultats »
  (collection `drillResults`). Après toute modification d'exercice, régénérer les fiches PDF : `node tools/fiches.mjs <node_modules avec @fontsource/fraunces et @fontsource/dm-sans>` → `data/fiches/`.
- Données et vidéos : pas d'accès réseau direct à Firebase depuis la session. Passer par le dépôt privé
  `Alexchantry86/golf-midam-data` : pousser `requests/<date>.json` → l'Action exporte `export/data.json` et
  `export/videos/<id>/` ; pousser `analyses/<id>.json` (summary, frames[{label,file,note}], good[], fix[{title,what,why}], compare{ref,better[],watch[]} (comparaison avec les vidéos précédentes, à toujours remplir), drills[{id,cue}], next, text) ; l'Action génère la synthèse PDF (scripts/pdf.mjs → analysis.pdf, bouton PDF de l'app) ; pousser analyses/_all.txt régénère toutes les analyses
  + images `analyses/<id>/<file>.jpg` → section « L'œil du coach » sous la vidéo (`analyses/<id>.md` reste accepté en texte simple).
  Questions sous les vidéos : collection `messages` (ref `video:<id>`, role user/coach, status open/answered), visible dans l'export ;
  Réponse en direct : Cloud Function `functions/index.js` (coachReply, europe-west9, secret ANTHROPIC_API_KEY dans Secret Manager,
  posé par l'Action « Déployer le coach en direct » depuis le secret GitHub du même nom). Secours : y répondre en poussant `answers/<idVideo>.json` = [{"reply_to": idMessage, "text": "…"}].
- Style : palette gris/noir, IBM Plex, pas de gras inutile. Texte en français, tutoiement.
- Parcours : `data/courses.json` (club → parcours → par, si, repères avec longueurs en m, cr/slope ou null, source).
  Vérifier par total, 18 SI distincts, longueurs = totaux publiés. Parcours absents saisis par Alexandre →
  collection Firestore `courseRequests` (visible dans l'export du dépôt data) : les rechercher, les ajouter au
  catalogue, puis passer la demande à `status: "done"` via l'export/Action.
- Import (Plus › Import) : modèle `data/modele-import.xlsx` généré par `python3 tools/modele-import.py` (onglets Parties = une ligne par trou, Entraînements).
  Lecture côté navigateur avec SheetJS embarqué (`js/vendor/xlsx.full.min.js`, chargé à la demande). Doublons (même date + parcours / même date + durée + contenu) écartés ; documents marqués `imported: true`.
  Historique sans carte (onglet Date, Trous, Golf, Notes) → `profile/main.playHistory` [{date, holes, course, notes}] : alimente seulement les trous joués de l'accueil (vue 12 mois / Tout), ignoré si une carte existe le même jour avec le même nombre de trous.
- Proposition d'ajout au plan : une réponse coach poussée avec `"ask": "plan", "drills": [ids]` dans `answers/<idVideo>.json` affiche sous la réponse « Oui, au plan » / « Non merci ».
  « Oui » crée un message user `planAdd: true, planReply: <idMessageCoach>, drills` (status open) : ajouter alors une séance à `data/plan.json`
  (nouvel id `pNNN`, `n` suivant, blocs bâtis sur ces exercices), pousser, puis confirmer en réponse. « Non » crée un message `planAdd: false` déjà `answered`.
  Toujours terminer une réponse qui propose des exercices par cette proposition.
- Lecteur vidéo (vaHtml / VA) : ralenti, image par image, glisser sur la vidéo = défilement fin (2 s sur la largeur), luminosité, formes et angles stockés en localStorage `golf-va-<id>`.
- Pense-bête golf (bouton ampoule, v2.4 maquette P1) : `data/pense-bete.json` = { updated, sources, partie{travail[], coach[], strategie[], avant}, entrainement{ "Long jeu"|"Petit jeu"|"Putting"|"Driving"|"Physique": {travail[], coach[]} } }. `travail` = points proposés par défaut ; `coach` = Conseil du coach, à réécrire d'après les derniers ressentis (notes de partie, d'entraînement, feedbacks de séance), analyses vidéo et stats, après chaque nouvelle analyse ou série de séances. Les listes « À travailler » d'Alexandre (classées, 3 premières = priorités) sont dans `profile/main.memo2` {partie[], train{<type>[]}, at} (ancien `profile.memo` lu si memo2 absent) : les lire dans l'export avant d'écrire les conseils, ne jamais les écraser. L'appli ajoute seule les 3 derniers ressentis.
- Multisport (v2.0) : `#/` = accueil à deux pictos (Golf → `#/tableau`, Tennis → `#/tennis`). Le golf reste dans `js/app.js` ; le tennis est dans `js/tennis.js` (window.TennisModule, branché par app.js : vues `#/tennis`, `#/tennis/note/<id>`, `#/tennis/match/<id>`, `#/tennis/bilan`, `#/tennis/adversaire/<nom>`). Incrémenter aussi le `?v=` de tennis.js.
- Tennis, collections Firestore : `tennisNotes` (date, type Entraînement/Cours/Match, duration min, themes[], rating 1-5, comment) et `tennisMatches` (date, opponent, venue, surface, kind, format `3s` | `2s+stb`, sets[{me, opp, tbMe, tbOpp, super}], outcome Terminé/Abandon adversaire/Abandon moi/Forfait adversaire/Forfait moi, won, themes, rating, comment). Simple uniquement. Visibles dans l'export du dépôt data.
- Pense-bête tennis (ampoule des écrans tennis) : `data/pense-bete-tennis.json` (updated, sources, match{jeu[], tactique[], avant}, entrainement{points[]}) rédigé par le coach à partir des notes et matchs tennis de l'export ; la version modifiée par Alexandre est dans `profile/main.memoTennis`. Le mettre à jour après chaque série de notes tennis ; l'appli ajoute seule les 3 derniers ressentis.
- Accueil golf (v2.1, maquette C1 v2) : bloc index (anneau) → période 4 sem. / 3 mois / 6 mois / 1 an / 2 ans / Tout (localStorage `golf-per`, défaut 4 sem.) qui pilote : forme (score moyen ramené à 18 t. vs période précédente), secteurs de jeu (SECT : fairways, GIR, putts, putts < 2 m, scrambling global/chipping/wedging/bunker, pénalités ; cibles `plan.targets`, défauts scrChip 65, scrWedge 55, scrBunker 50) en tableau aligné K1 (indicateur · toi · cible · écart : ✓ +marge si atteint, sinon ↑/↓ quantité à gagner), activité (tuiles + barres trous joués dont 18 t.), rythme (+ Démarrer), scores et 5 dernières cartes. Parties › Stats (`#/parties/stats`, vStats) : carte Scores, activité détaillée, trajectoire d'index, parcours jusqu'au Mid-Am, rythme des séances.
