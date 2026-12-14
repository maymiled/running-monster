-- Données de départ : dispos, séances muscu, semaines du 7 et du 14 décembre 2026
INSERT INTO availability (weekday, slot, label, certainty) VALUES
 (0,'soir','Soir','sure'),
 (1,'midi','Midi','sure'), (1,'soir','Soir (à la rigueur)','maybe'),
 (2,'matin','Matin tôt','sure'), (2,'soir','Soir (pas sûr)','maybe'),
 (3,'soir','Soir','sure'),
 (4,'midi','Midi (TT)','sure'), (4,'soir','Soir','sure'),
 (5,'fixe','Hyrox 16h + Balance','sure'),
 (6,'libre','Pilates reformer + libre','sure');

INSERT INTO strength_templates (id, name, focus) VALUES
 ('legs_a','Jambes A','Ischios et fessiers'),
 ('legs_b','Jambes B','Quadriceps'),
 ('upper','Haut du corps','Poussée et tirage');

INSERT INTO template_exercises (template_id, position, name, sets, reps, rest_sec) VALUES
 ('legs_a',1,'Hip thrust',4,10,120), ('legs_a',2,'Fente bulgare',4,10,90), ('legs_a',3,'Sumo squat',4,12,90),
 ('legs_a',4,'Leg curl',3,15,60), ('legs_a',5,'Abduction',3,15,60),
 ('legs_b',1,'Hack squat',4,10,120), ('legs_b',2,'Leg press',4,10,90), ('legs_b',3,'Goblet squat',4,12,90),
 ('legs_b',4,'Leg extension',3,15,60), ('legs_b',5,'Adduction',3,15,60),
 ('upper',1,'Chest press',4,10,90), ('upper',2,'Tirage vertical',4,10,90), ('upper',3,'Shoulder press',4,10,90),
 ('upper',4,'Tirage horizontal',4,10,90), ('upper',5,'Biceps curl',3,10,60), ('upper',6,'Extension triceps',3,10,60);

INSERT INTO weeks (start_date, notes) VALUES
 ('2026-12-07','Semaine après le 10 km (non couru).'),
 ('2026-12-14','Semaine réaliste : séances core d''abord, bonus si possible.');

INSERT INTO planned_sessions (id, week_start, date, slot, sort, type, title, details, template_id, priority, locked, status, done_source, note) VALUES
 ('w07-1','2026-12-07','2026-12-07','soir',1,'course','Footing Z2 40''','~6 km à ~7''/km, reste vraiment en Z2.',NULL,'core',0,'skipped',NULL,'Pas fait'),
 ('w07-2','2026-12-07','2026-12-08','soir',1,'course','Course','À la place du haut du corps.',NULL,'core',0,'done','manual',NULL),
 ('w07-3','2026-12-07','2026-12-09','midi',1,'hyrox','HYROX Engine','Front de Seine, 13h15. Remplace le fractionné.',NULL,'core',0,'todo',NULL,NULL),
 ('w07-4','2026-12-07','2026-12-10','soir',1,'muscu','Jambes A','Charge modérée : Hyrox samedi.','legs_a','core',0,'todo',NULL,NULL),
 ('w07-5','2026-12-07','2026-12-11','midi',1,'course','Footing Z2 40''','~6 km.',NULL,'core',0,'todo',NULL,NULL),
 ('w07-6','2026-12-07','2026-12-11','soir',2,'muscu','Haut du corps','Ne fatigue pas les jambes avant l''Hyrox.','upper','core',0,'todo',NULL,NULL),
 ('w07-7','2026-12-07','2026-12-12','16:00',1,'hyrox','Hyrox','Cours Hyrox.',NULL,'core',1,'done','manual',NULL),
 ('w07-8','2026-12-07','2026-12-12','17:00',2,'balance','Balance','Juste après l''Hyrox.',NULL,'core',1,'todo',NULL,NULL),
 ('w07-11','2026-12-07','2026-12-11','soir',3,'muscu','Bas du corps','Ajouté : fait vendredi.',NULL,'core',0,'done','manual','Fait vendredi au lieu de jeudi'),
 ('w07-9','2026-12-07','2026-12-13','matin',1,'course','Sortie longue Z2','60–65'', ~9 km.',NULL,'core',0,'todo',NULL,NULL),
 ('w07-10','2026-12-07','2026-12-13','libre',2,'abcore','Abcore','Cours abcore.',NULL,'core',0,'todo',NULL,NULL),

 ('w14-1','2026-12-14','2026-12-14','soir',1,'muscu','Haut du corps','Les jambes se reposent (courbatures).','upper','core',0,'todo',NULL,NULL),
 ('w14-2','2026-12-14','2026-12-15','midi',1,'course','Footing Z2 35–40''','~5–6 km à ~7''/km. Vraiment cool. Le soir : repos.',NULL,'core',0,'todo',NULL,NULL),
 ('w14-3','2026-12-14','2026-12-16','matin',1,'course','Fractionné','12'' échauffement, 6×2''30 allure 10 km (5''15–5''20/km), récup 1''30 trot, 8'' retour au calme. Tapis : 11,3–11,5 km/h, pente 1 %.',NULL,'core',0,'todo',NULL,NULL),
 ('w14-4','2026-12-14','2026-12-17','soir',1,'muscu','Jambes A','Charge modérée : Hyrox samedi.','legs_a','core',0,'todo',NULL,NULL),
 ('w14-5','2026-12-14','2026-12-18','midi',1,'course','Footing très cool 30''','À sauter sans culpabiliser si ça ne rentre pas.',NULL,'bonus',0,'todo',NULL,NULL),
 ('w14-6','2026-12-14','2026-12-19','16:00',1,'hyrox','Hyrox','Cours Hyrox.',NULL,'core',1,'todo',NULL,NULL),
 ('w14-7','2026-12-14','2026-12-19','17:00',2,'balance','Balance','Juste après l''Hyrox.',NULL,'core',1,'todo',NULL,NULL),
 ('w14-8','2026-12-14','2026-12-20','matin',1,'course','Sortie longue Z2','55–60'', ~8 km. Vraiment lent, c''est le but.',NULL,'core',0,'todo',NULL,NULL),
 ('w14-9','2026-12-14','2026-12-20','libre',2,'pilates','Pilates reformer',NULL,NULL,'core',0,'todo',NULL,NULL);
