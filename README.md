# FieldOps backend

FieldOps is a Java 21 Spring Boot application for assigning field missions, recording technical reports, and reviewing completed work. PostgreSQL is the runtime database. Flyway owns the schema and Hibernate validates it at startup.

## Run locally

Run these commands from the project root in PowerShell. Set your own secrets for this environment.

```powershell
$env:FIELD_DB_PASSWORD = '<local PostgreSQL password>'
$env:FIELDOPS_JWT_SECRET = '<random signing secret of at least 32 bytes>'
docker compose up -d --wait
.\mvnw.cmd spring-boot:run
```

The Compose database is published on localhost port 5432. For an existing PostgreSQL installation, provide `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD`. Flyway migrations run on startup. If you already have a Hibernate-created schema, back it up and confirm its tables match V1 before baselining it at version 1. Use a fresh database if the old schema came from the unfinished photo mapping.

Open [Swagger UI](http://localhost:8080/swagger-ui/index.html) to explore the API. Log in, copy the returned token, and enter it under **Authorize**. Protected routes accept `Authorization: Bearer <token>`.

## Mission dashboard

Use `GET /api/dashboard` with a bearer token. It returns the mission count per status, overdue active missions, and the next five scheduled active missions. Supervisors and admins see all missions. Technicians see only their own assignments.

## Demo accounts

Use a local demo database and activate the `demo` profile. Set `FIELDOPS_DEMO_PASSWORD` to a password of at least 12 characters and at most 72 UTF-8 bytes.

```powershell
$env:FIELDOPS_DEMO_PASSWORD = '<local demo password>'
.\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=demo'
```

The profile creates `supervisor@fieldops.test` and `technician@fieldops.test` if they do not already exist. Both use the password you supplied. Use a controlled account-provisioning process for supervisors outside the demo profile. Public signup creates technician accounts.

## Demo workflow

1. Log in as the supervisor and use `GET /api/users` to find the technician ID.
2. Call `POST /api/missions` with a title and priority, then call `PUT /api/missions/{id}/assignment` with `{"technicianId": 1}`, using the actual technician ID.
3. Log in as that technician. Read `GET /api/missions` and send `{"status":"ACCEPTED"}` and then `{"status":"IN_PROGRESS"}` to `POST /api/missions/{id}/transitions`.
4. Submit to `POST /api/reports` with `clientRequestId`, `missionId`, `description`, and an ISO 8601 `createdAt`. Latitude and longitude are optional. The first accepted report completes the mission and returns a report ID. Reuse the same request ID and payload for an offline retry.
5. Upload photos before validation using `PUT /api/reports/{reportId}/photos/{photoId}` with multipart field `file`. Generate each photo ID once on the client and reuse it on retries. Each report accepts up to five JPEG or PNG files of up to 5 MiB each.
6. As the supervisor, read `GET /api/reports?missionId={id}` and validate the mission with `{"status":"VALIDATED"}` at `POST /api/missions/{id}/transitions`.

Technicians can access only their assigned missions and their reports. Supervisors can see all missions in the current single-organization deployment. The API returns 404 when a technician requests a mission outside their scope. Photos are downloaded through authenticated endpoints.

## Tests

Run `.\mvnw.cmd test`. The tests run the same migrations against H2 in PostgreSQL compatibility mode. They cover authentication, module boundaries, mission permissions and lifecycle, report retries, and photo access.
