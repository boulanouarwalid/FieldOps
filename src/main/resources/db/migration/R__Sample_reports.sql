INSERT INTO missions (title, description, status, priority, latitude, longitude, assigned_user_id, scheduled_date)
SELECT 'Sample: Pump Pressure Check', 'Record pump pressure and inspect the equipment for leaks.',
       'COMPLETED', 'MEDIUM', 33.58230, -7.61170, technician.id, CURRENT_TIMESTAMP - INTERVAL '1' DAY
FROM users technician
WHERE technician.email = 'technician@fieldops.test' AND technician.role = 'TECHNICIAN'
  AND NOT EXISTS (SELECT 1 FROM missions existing WHERE existing.title = 'Sample: Pump Pressure Check');

INSERT INTO reports (id, client_request_id, mission_id, description, created_at, latitude, longitude, submitted_by, received_at)
SELECT CAST('dc9d00b2-83a5-40e7-9b28-4dc4519d6001' AS UUID), 'sample-pump-pressure-report-v1', mission.id,
       'Pressure readings were stable. Inspected fittings and found no leaks. Equipment remains in service.',
       CURRENT_TIMESTAMP, mission.latitude, mission.longitude, technician.email, CURRENT_TIMESTAMP
FROM missions mission
JOIN users technician ON technician.id = mission.assigned_user_id AND technician.email = 'technician@fieldops.test'
WHERE mission.title = 'Sample: Pump Pressure Check' AND mission.status IN ('COMPLETED', 'VALIDATED')
  AND NOT EXISTS (SELECT 1 FROM reports existing WHERE existing.client_request_id = 'sample-pump-pressure-report-v1')
ORDER BY mission.id
FETCH FIRST 1 ROW ONLY;
