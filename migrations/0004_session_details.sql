-- Structured session content (warm-up / main set / cool-down) and post-session tags.
ALTER TABLE planned_sessions ADD COLUMN blocks TEXT;   -- JSON: [{"label": "...", "detail": "..."}]
ALTER TABLE planned_sessions ADD COLUMN tags TEXT;     -- JSON: ["fatiguee", "courbatures", ...]

UPDATE planned_sessions SET blocks = '[{"label":"Footing","detail":"35–40 min en zone 2, ~7''/km, FC 149–160. Tu dois pouvoir parler."}]' WHERE id = 'w14-2';
UPDATE planned_sessions SET blocks = '[{"label":"Échauffement","detail":"12 min très facile, puis 3 accélérations de 15 s"},{"label":"Corps de séance","detail":"6 × 2''30 à allure 10 km (5''15–5''20/km), récup 1''30 en trottinant"},{"label":"Retour au calme","detail":"8 min très facile"},{"label":"Sur tapis","detail":"11,3–11,5 km/h, pente 1 %"}]' WHERE id = 'w14-3';
UPDATE planned_sessions SET blocks = '[{"label":"Footing","detail":"30 min très facile. À sauter sans culpabiliser si ça ne rentre pas."}]' WHERE id = 'w14-5';
UPDATE planned_sessions SET blocks = '[{"label":"Sortie longue","detail":"55–60 min en zone 2, ~8 km. Vraiment lent : c''est le but."},{"label":"Fin","detail":"5 min de marche et étirements légers"}]' WHERE id = 'w14-8';
UPDATE planned_sessions SET blocks = '[{"label":"Footing","detail":"40 min en zone 2, ~6 km à ~7''/km"}]' WHERE id IN ('w07-1','w07-5');
UPDATE planned_sessions SET blocks = '[{"label":"Sortie longue","detail":"60–65 min en zone 2, ~9 km"}]' WHERE id = 'w07-9';
UPDATE planned_sessions SET details = 'Cours avec coach.' WHERE type = 'hyrox' AND locked = 1;
UPDATE planned_sessions SET details = 'Cours, juste après l''Hyrox.' WHERE type = 'balance' AND locked = 1;
