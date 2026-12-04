---
name: fieldops-expo-mockups
description: Build or refine the FieldOps Expo mobile app from user-provided FieldOps phone mockups, including technician and supervisor screens connected to the existing backend. Use for reference-driven mobile screens and workflow changes.
---

# FieldOps Expo mockups

Treat the supplied board as visual reference and the user's message as task scope. Measure individual phone panels from the original image. Normalize coordinates against the visible screen interior, then translate spacing, type hierarchy, colors, and control geometry into responsive React Native styles. Let the OS draw system status areas and use safe area insets. Avoid shipping the board as a screen background.

Check the backend's OpenAPI contract before wiring controls. Preserve role-scoped missions, load the live profile after sign-in, and keep JWTs in SecureStore on native. Preserve client-generated report and photo IDs across offline retries. Verify that the same signed-in account owns the queue before replaying it. If a mockup action has no endpoint, surface the gap rather than fabricating success.

When verifying, render at a phone viewport using API fixtures, inspect the login and both role layouts, and exercise at least one role-specific flow. Export the native bundles as a separate check. Call out any camera, GPS, native map, and offline work that still needs a physical device.
