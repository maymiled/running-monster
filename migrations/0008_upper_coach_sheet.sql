-- Séance Haut du corps : reprise exacte de la fiche du coach (colonnes Série × Répétition).
UPDATE template_exercises SET reps = 12 WHERE template_id = 'upper' AND position = 3;
UPDATE template_exercises SET name = 'Tirage poulie front', sets = 3, reps = 15 WHERE template_id = 'upper' AND position = 4;
UPDATE template_exercises SET reps = 15 WHERE template_id = 'upper' AND position = 5;
