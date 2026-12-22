-- Jeudi 24 déc : vraie séance spécifique Hyrox (sleds lourds + wall balls + enchaînements course/stations).
DELETE FROM template_exercises WHERE template_id = 'legs_hyrox';
INSERT INTO template_exercises (template_id, position, name, sets, reps, rest_sec) VALUES
 ('legs_hyrox',1,'Sled push lourd (12,5 m)',5,1,90),
 ('legs_hyrox',2,'Sled pull lourd (12,5 m)',5,1,90),
 ('legs_hyrox',3,'Goblet squat lourd',3,8,90),
 ('legs_hyrox',4,'Wall balls (EMOM)',6,12,0);
UPDATE strength_templates SET name = 'Hyrox sleds + wall balls', focus = 'Sleds lourds, wall balls, enchaînements' WHERE id = 'legs_hyrox';

UPDATE planned_sessions SET
 title = 'Hyrox spé : sleds + wall balls',
 details = '~65 min. Sleds femme Open en course : push 102 kg, pull 78 kg (sled compris). Ce jour : 70–80 % au début, monte si la technique tient.',
 blocks = '[{"label":"Échauffement (10'')","detail":"5'' rameur ou ski facile, mobilité hanches/chevilles, 10 air squats + 10 wall balls légères, 2 longueurs de sled push et pull à vide"},{"label":"Sled push lourd","detail":"5 × 12,5 m, 90'''' de repos. Bras tendus, corps penché à 45°, petits pas rapides sur l''avant du pied, ne t''arrête jamais"},{"label":"Sled pull lourd","detail":"5 × 12,5 m, 90'''' de repos. Recule en marchant pendant que tu tires : poussée des hanches vers l''arrière, la corde passe main sur main près du corps. Laisse la corde au sol derrière toi"},{"label":"Force","detail":"Goblet squat lourd 3 × 8, 90'''' de repos : squat complet, remontée explosive"},{"label":"Wall balls EMOM 6''","detail":"12 wall balls (balle 4 kg) au début de chaque minute, repos le reste. Inspire en descendant, souffle en lançant, rattrape la balle dans l''élan du squat suivant"},{"label":"Enchaînement x3","detail":"500 m à allure course Hyrox (~5''30/km) + 12,5 m sled push + 12,5 m sled pull + 15 wall balls, 2'' de repos entre les tours. Transitions rapides : c''est ta Roxzone"},{"label":"Retour au calme (5'')","detail":"Marche ou vélo très facile, étirements hanches et quadris"}]'
WHERE id = 'w21-4';
