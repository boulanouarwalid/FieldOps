# FieldOps mobile

The Expo app uses the FieldOps Spring Boot API. It has technician and supervisor layouts based on the supplied iPhone mockups. Administrators use the supervisor navigation.

## Run

1. Start the existing FieldOps backend.
2. From this directory run `npm ci`, then `npx expo start`. Use an Expo Go build that supports this app’s SDK or a development build.
3. For a physical phone, connect it to the same network as your computer. Open **Server settings** in the app and enter the backend’s LAN URL, such as `http://192.168.1.100:8080`. You can provide a default by copying `.env.example` to `.env` and editing `EXPO_PUBLIC_API_URL`.
4. Sign in with a FieldOps user. The default local development accounts are listed in the [backend README](../README.md#default-development-accounts).

For a browser preview run `npx expo start --web`. Metro forwards `/api/` requests to `http://127.0.0.1:8080` by default. Override that destination with `FIELDOPS_PROXY_TARGET` when the backend runs at a different address. A separately hosted web export needs its own same-origin API proxy.

## Field workflow

- Supervisors can create and assign missions, track progress, review photos and reports, validate completed missions, create technician accounts, and see dashboard statistics.
- Technicians see their assigned work, accept or start a mission, view its pin, open directions, and write a report with photos and GPS. Directions open an external navigation app.
- Submitted reports and photo attachments are queued locally when disconnected. The app caches mission data, stores the sign-in token in SecureStore on mobile, and retries queued entries using stable request and photo IDs. Reconnect and inspect **Profile → Sync & Activity** if an upload needs attention.
- The backend provides validation and technician creation. Its API currently has no report-rejection action, phone number on missions, password reset, or push-notification registration.

## Verify the build

Run `npx expo export --platform all` to compile the native and web bundles. Use a physical phone to check camera permissions, live GPS and maps, and disconnect/reconnect behavior.

See the [project README](../README.md#run-the-mobile-app) for the phone permission prompts and the sample missions and sample report.
