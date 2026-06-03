# CamPosAi

CamPosAi is a mobile app (Expo) for camera-based human pose detection, matching, and simple scene analysis. It demonstrates real-time pose detection, pose matching against a library of poses, and visualization overlays.

## Quick start

Prerequisites: Node.js (14+), npm, and Expo CLI (optional).

1. Install dependencies

```bash
npm install
```

2. Start the development server

```bash
npx expo start
```

Use the Expo dev tools to run on an Android emulator, iOS simulator, or a physical device.

## Project layout

- `app/` – File-based routes and UI screens (camera, gallery, tabs).
- `src/engine/` – Pose engine and vision integrations (e.g. `geminiVision.ts`, `poseDetection.ts`).
- `src/components/` – Reusable UI components and helpers.
- `src/utils/` – Utilities for rendering, keypoint processing, and color analysis.

## Development notes

- The main camera + pose logic lives in `src/engine` and the hooks `usePoseDetection` / `usePoseEngine`.
- Edit screens inside `app/` to change routes or UI. The app uses Expo's router and TypeScript.

## Resetting the starter template

If you need to restore the starter state, run:

```bash
npm run reset-project
```

## Learn more

This project is built with Expo. For general Expo guides and troubleshooting, see the official docs: https://docs.expo.dev

---
If you'd like, I can also add a short usage example, contribution guide, or run/test commands. What should I include next?
