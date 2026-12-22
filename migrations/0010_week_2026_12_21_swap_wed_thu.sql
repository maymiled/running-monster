-- Salle fermée jeudi 24 déc : séance Hyrox mercredi midi (TT), fractionné jeudi matin dehors.
UPDATE planned_sessions SET date = '2026-12-23', slot = 'midi' WHERE id = 'w21-4';
UPDATE planned_sessions SET date = '2026-12-24', slot = 'matin',
 details = '3 × 2 km à 5''15–5''18, récup 2''30 trottinée. Jambes lourdes après les sleds d''hier : passe à 4 × 1 km à la même allure.'
WHERE id = 'w21-3';
