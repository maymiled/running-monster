-- Début de la prépa HYROX Paris Grand Palais (8–12 avril 2027) : semaine du 21 décembre 2026.
-- Istanbul du vendredi au dimanche : pas de salle, course seulement. Pas d'Hyrox ni de Balance samedi.
-- Progression complète : docs/plan-hyrox-grand-palais-2027.md

INSERT INTO strength_templates (id, name, focus) VALUES
 ('upper_pull','Haut du corps – tirage','Tirage, pour le sled pull'),
 ('legs_hyrox','Bas du corps + Hyrox','Force jambes, sleds et wall balls');

INSERT INTO template_exercises (template_id, position, name, sets, reps, rest_sec) VALUES
 ('upper_pull',1,'Tirage horizontal',4,10,90), ('upper_pull',2,'Tirage vertical',4,10,90),
 ('upper_pull',3,'Rowing haltère (par bras)',3,10,60), ('upper_pull',4,'Gainage planche (s)',3,45,45),
 ('legs_hyrox',1,'Goblet squat',4,8,90), ('legs_hyrox',2,'Fente bulgare (par jambe)',3,8,90),
 ('legs_hyrox',3,'Hip thrust',3,10,90), ('legs_hyrox',4,'Wall balls',5,10,60),
 ('legs_hyrox',5,'Sled push (m)',4,15,90), ('legs_hyrox',6,'Sled pull (m)',4,15,90);

INSERT INTO weeks (start_date, notes) VALUES
 ('2026-12-21','Semaine 0 de la prépa Grand Palais. Reprise après le 1er Hyrox (18 déc, 1h53). Istanbul ven–dim : course seulement.');

INSERT INTO planned_sessions (id, week_start, date, slot, sort, type, title, details, template_id, priority, locked, blocks) VALUES
 ('w21-1','2026-12-21','2026-12-21','soir',1,'muscu','Haut du corps – tirage','La base pour progresser au sled pull. Si t''es encore cassée de vendredi : repos.','upper_pull','bonus',0,NULL),
 ('w21-2','2026-12-21','2026-12-22','midi',1,'course','Footing Z2 6–7 km','Avec les collègues si ça tombe.',NULL,'core',0,
  '[{"label":"Footing","detail":"6–7 km en zone 2. Tu dois pouvoir parler."}]'),
 ('w21-3','2026-12-21','2026-12-23','matin',1,'course','Fractionné 3 × 2 km','3 × 2 km à 5''15–5''18, récup 2''30 trottinée.',NULL,'core',0,
  '[{"label":"Échauffement","detail":"10 min très facile"},{"label":"Corps de séance","detail":"3 × 2 km à 5''15–5''18/km, récup 2''30 en trottinant"},{"label":"Retour au calme","detail":"10 min très facile"}]'),
 ('w21-4','2026-12-21','2026-12-24','matin',1,'muscu','Bas du corps + sleds + wall balls','Sleds charge légère : on travaille la technique.','legs_hyrox','core',0,
  '[{"label":"Force","detail":"Goblet squat 4×8, fente bulgare 3×8 par jambe, hip thrust 3×10"},{"label":"Wall balls","detail":"5×10 : squat complet, tu lances dans l''élan de la remontée"},{"label":"Sleds","detail":"4 × 15 m push et 4 × 15 m pull, charge légère, technique"}]'),
 ('w21-5','2026-12-21','2026-12-25','libre',1,'repos','Voyage Istanbul','Repos.',NULL,'core',0,NULL),
 ('w21-6','2026-12-21','2026-12-26','matin',1,'course','Sortie longue Z2 10–12 km','Istanbul : vraiment en zone 2.',NULL,'core',0,
  '[{"label":"Sortie longue","detail":"10–12 km en zone 2"},{"label":"Fin","detail":"5 min de marche et étirements légers"}]'),
 ('w21-7','2026-12-21','2026-12-27','matin',1,'course','Footing + circuit poids du corps','5 km facile, puis circuit sans matériel.',NULL,'core',0,
  '[{"label":"Footing","detail":"5 km facile"},{"label":"Circuit","detail":"3 tours : 20 fentes marchées, 15 squats, 10 burpees broad jumps"}]');
