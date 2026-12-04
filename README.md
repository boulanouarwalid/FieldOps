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

## Default development accounts

Flyway creates these accounts when the backend starts normally. No Spring profile is required. Use the email below in the Expo app or in Swagger.

| Email | Role | Password |
|---|---|---|
| `admin@fieldops.test` | Administrator | `nimda` |
| `supervisor@fieldops.test` | Supervisor | `nimda` |
| `technician@fieldops.test` | Technician | `nimda` |

These credentials are public and intended for local development only. Replace or disable these accounts before exposing the backend to other users.

## Run the mobile app

With the backend running, open a new PowerShell window in the project root.

```powershell
cd mobile
npm ci
npx expo start
```

Press **w** for a browser preview. For the phone, join the same Wi-Fi as your computer and scan the Expo QR code using a compatible Expo Go build. Use **Server settings** in FieldOps to enter `http://<computer-Wi-Fi-IP>:8080`. Run `ipconfig` on Windows to find the Wi-Fi IPv4 address. Then sign in with one of the development accounts above.

### Camera and GPS permissions

- **Camera.** From an in-progress mission, open **Create Report → Add photo**. FieldOps requests camera access the first time the capture screen opens on a phone. Choose **Allow** to take a photo. If access is denied, you can still use **Library** or submit without a photo. Use **Open Settings** if the OS has blocked further prompts.
- **GPS.** Tap **Use current location** in the report, the location icon on the map, or **Use My Location** when creating a mission. FieldOps requests location while the app is in use. You can submit a report without GPS or select mission coordinates manually. After denying access permanently, re-enable it in the phone’s settings.
- On a first device test, try both **Allow** and **Don’t Allow**. Revoke an existing permission in device settings to see the prompt again where the OS permits it. Test on a real phone for the native camera and GPS behavior.

## Sample missions

Flyway adds four sample missions on a normal backend startup. Existing missions are preserved. The valve inspection is unassigned. The other three are assigned to `technician@fieldops.test`.

| Mission | Initial status | What to try |
|---|---|---|
| Sample: Pump Station Inspection | Assigned | Accept, start, take a photo, and submit a report |
| Sample: Generator Service | In Progress | Test camera and GPS or submit without granting permissions |
| Sample: Valve Inspection | Created | Assign it from the supervisor or admin account |
| Sample: Pump Pressure Check | Completed | Open **Reports to Review** and validate the seeded report |

To test permissions and review together, use **Generator Service** as the technician, submit a report, then switch to the supervisor to review and validate it. To test offline sync, open the mission while online, disconnect, save the report, then reconnect with FieldOps open.

## What a clone or pull includes

The Flyway migrations are source files in `src/main/resources/db/migration` and `src/main/java/db/migration`. Commit and push them with the backend code. After cloning or pulling that commit, developers configure their own PostgreSQL connection and start the backend. Flyway applies missing migrations to their local database and creates the documented sample data. The local database, credentials, and new records created by other users are separate from the repository.

## API walkthrough

1. Log in as the supervisor and use `GET /api/users` to find the technician ID.
2. Call `POST /api/missions` with a title and priority, then call `PUT /api/missions/{id}/assignment` with `{"technicianId": 1}`, using the actual technician ID.
3. Log in as that technician. Read `GET /api/missions` and send `{"status":"ACCEPTED"}` and then `{"status":"IN_PROGRESS"}` to `POST /api/missions/{id}/transitions`.
4. Submit to `POST /api/reports` with `clientRequestId`, `missionId`, `description`, and an ISO 8601 `createdAt`. Latitude and longitude are optional. The first accepted report completes the mission and returns a report ID. Reuse the same request ID and payload for an offline retry.
5. Upload photos before validation using `PUT /api/reports/{reportId}/photos/{photoId}` with multipart field `file`. Generate each photo ID once on the client and reuse it on retries. Each report accepts up to five JPEG or PNG files of up to 5 MiB each.
6. As the supervisor, read `GET /api/reports?missionId={id}` and validate the mission with `{"status":"VALIDATED"}` at `POST /api/missions/{id}/transitions`.

Technicians can access only their assigned missions and their reports. Supervisors can see all missions in the current single-organization deployment. The API returns 404 when a technician requests a mission outside their scope. Photos are downloaded through authenticated endpoints.

## Tests

Run `.\mvnw.cmd test`. The tests run the same migrations against H2 in PostgreSQL compatibility mode. They cover authentication, module boundaries, mission permissions and lifecycle, report retries, and photo access.
