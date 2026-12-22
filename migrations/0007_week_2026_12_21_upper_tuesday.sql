-- Semaine du 21 déc : la muscu de lundi n'a pas été faite. Mardi midi = séance Haut du corps du coach,
-- et le footing de mardi devient un bonus après la salle.
DELETE FROM planned_sessions WHERE id IN ('w21-1','w21-2');

INSERT INTO planned_sessions (id, week_start, date, slot, sort, type, title, details, template_id, priority, locked, blocks) VALUES
 ('w21-8','2026-12-21','2026-12-22','midi',1,'muscu','Haut du corps','La séance du coach. Commence par les deux tirages (sled pull) : tirage vertical et tirage poulie front. Bonus : 3×10 rowing haltère.','upper','core',0,NULL),
 ('w21-9','2026-12-21','2026-12-22','midi',2,'course','Footing cool 15–20''','Seulement si t''as le temps après la salle.',NULL,'bonus',0,
  '[{"label":"Footing","detail":"15–20 min très facile"}]');
