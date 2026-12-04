INSERT INTO missions (title, description, status, priority, latitude, longitude, assigned_user_id, scheduled_date)
SELECT sample.title, sample.description, sample.status, sample.priority, sample.latitude, sample.longitude,
       CASE WHEN sample.status <> 'CREATED' THEN technician.id END,
       CURRENT_TIMESTAMP + INTERVAL '1' DAY
FROM (VALUES
    ('Sample: Pump Station Inspection', 'Inspect the pump, take an equipment photo, and submit a report.',
        'ASSIGNED', 'HIGH', 33.58990, -7.60310),
    ('Sample: Generator Service', 'Record the work completed and optionally attach your GPS position.',
        'IN_PROGRESS', 'MEDIUM', 33.57540, -7.62040),
    ('Sample: Valve Inspection', 'Assign this mission to a technician to test the full workflow.',
        'CREATED', 'LOW', 33.59930, -7.58980)
) AS sample(title, description, status, priority, latitude, longitude)
JOIN users technician ON technician.email = 'technician@fieldops.test' AND technician.role = 'TECHNICIAN'
WHERE NOT EXISTS (SELECT 1 FROM missions existing WHERE existing.title = sample.title);
