# Integrasi Pengukuran Pembelian Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (recommended) or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate the measurement session into purchase detail, improve camera capture reliability, and make offline measurement comfortable on desktop and mobile.

**Architecture:** Keep the existing `/purchasing/ukur` measurement app, IndexedDB stores, service worker, and sync API. Change its purchase entry point and embedded presentation, add a reusable live-camera capture component with native file-input fallback, and preserve the existing measurement/photo persistence path.

**Tech Stack:** AdonisJS, Inertia React, React 19, Ant Design, TypeScript, CSS, IndexedDB, browser MediaDevices API, Japa tests.

**Spec:** `docs/superpowers/specs/2026-12-09-purchase-measurement-camera-design.md`

## Global Constraints

- The purchase list must not show the primary `Ukur Barang` action.
- The purchase detail must open measurement with the current purchase ID and number.
- Use `getUserMedia` only after an explicit `Buka Kamera` action.
- Keep `<input type="file" accept="image/*" capture="environment">` as the camera fallback.
- Stop all camera tracks when capture ends, the session closes, or the component unmounts.
- Preserve offline IndexedDB storage, sync behavior, measurement algorithms, exports, and existing API contracts.
- Use existing React/Ant Design and measurement CSS patterns; do not add a camera dependency.

## Review Focus

- Camera permission denied or unavailable: the user still sees a usable native camera fallback.
- Camera stream lifecycle: no active tracks remain after closing, retaking, or switching items.
- Offline reload: locally captured photos and measurements remain available.
- Mobile viewport: the embedded session uses the full available screen without nested awkward scrolling.
- Wrong purchase context: the measurement iframe receives the selected purchase ID/number and does not silently attach to another purchase.

---

### Task 1: Normalize purchase navigation and labels

**Files:**
- Modify: `inertia/pages/purchase-canonical/index.tsx`
- Modify: `inertia/components/purchase-ai/purchase-ai-page.tsx`
- Modify: `inertia/components/purchase-ai/measure-capture-modal.tsx`
- Modify: `inertia/measure/main.tsx`

**Interfaces:**
- Consumes: existing `SupplierPurchase` props and `MeasureCaptureModal` purchase context.
- Produces: list without measurement CTA, detail-only measurement CTA, and consistent user-facing `Pembelian` naming.

- [ ] **Step 1: Remove the list action and normalize copy**

  Remove the `Ruler` button and import from the canonical purchase list. Change
  the create button and related measurement copy to `Pembelian`, while retaining
  `AI` only for process/status wording where it describes analysis.

- [ ] **Step 2: Keep measurement entry in purchase detail**

  Ensure the detail page's `Ukur barang` button opens the modal only for an
  editable draft and that `MeasureCaptureModal` continues to pass the exact
  purchase ID and number.

- [ ] **Step 3: Update embedded copy**

  Replace the embedded measurement text that says the header comes from
  “Pembelian AI” with “Pembelian”.

- [ ] **Step 4: Commit**

  ```bash
  git add inertia/pages/purchase-canonical/index.tsx inertia/components/purchase-ai/purchase-ai-page.tsx inertia/components/purchase-ai/measure-capture-modal.tsx inertia/measure/main.tsx tests/unit/purchasing_measurement_navigation.spec.ts
  git commit -m "feat: move measurement entry into purchase detail"
  ```

### Task 2: Add live camera capture with native fallback

**Files:**
- Create: `inertia/measure/camera_capture.tsx`
- Create: `inertia/measure/camera_capture_utils.ts`
- Modify: `inertia/measure/main.tsx`
- Modify: `inertia/measure/measure.css`
- Test: `tests/unit/purchasing_camera_capture.spec.ts`

**Interfaces:**
- Consumes: existing `savePhoto(file, side)` callback and selected measurement side.
- Produces: `CameraCapture` component with props
  `onCapture(file: File): void`, `onMessage(message: string): void`, and
  `disabled?: boolean`; pure helpers `cameraConstraints()` and
  `stopCameraTracks(stream: MediaStream | null): void`.

- [ ] **Step 1: Write failing camera helper tests**

  Add Japa tests for the rear-camera constraints returned by
  `cameraConstraints()` and for `stopCameraTracks()` stopping every track while
  safely accepting `null`. Browser-only component behavior will be verified
  manually because this repository's unit runner has no DOM/media environment.

- [ ] **Step 2: Run focused tests and verify they fail**

  Run: `npm test -- tests/unit/purchasing_camera_capture.spec.ts`

  Expected: FAIL because the camera helper module does not exist.

- [ ] **Step 3: Implement camera helpers**

  Add `cameraConstraints()` and `stopCameraTracks()` to the pure helper module
  so lifecycle and device-facing choices remain testable without a browser.

- [ ] **Step 4: Implement `CameraCapture`**

  Implement the live preview with a `<video>` and hidden `<canvas>`. Request
  `{ video: { facingMode: { ideal: 'environment' } }, audio: false }` only from
  `Buka Kamera`. Handle `NotAllowedError`, missing `navigator.mediaDevices`, and
  stream errors by showing the native file-input fallback.

- [ ] **Step 5: Implement lifecycle cleanup**

  Store the active `MediaStream` in a ref and stop all tracks from close,
  successful capture, retake, and `useEffect` cleanup. Revoke any temporary
  object URL created for preview.

- [ ] **Step 6: Integrate camera and fallback into the photo actions**

  Replace the current single camera label in `main.tsx` with
  `CameraCapture`, while keeping a native input with
  `accept="image/*"` and `capture="environment"` for fallback and a separate
  gallery input. Route all successful files through the existing `savePhoto`.

- [ ] **Step 7: Add accessible camera styles**

  Add responsive preview, action, and fallback styles in `measure.css`. Keep
  controls keyboard reachable and ensure the preview does not exceed the
  available mobile width.

- [ ] **Step 8: Run focused tests**

  Run: `npm test -- tests/unit/purchasing_camera_capture.spec.ts`

  Expected: PASS.

- [ ] **Step 9: Commit**

  ```bash
  git add inertia/measure/camera_capture.tsx inertia/measure/main.tsx inertia/measure/measure.css tests/unit/purchasing_camera_capture.spec.ts
  git commit -m "feat: add live camera capture fallback"
  ```

### Task 3: Make the embedded offline session full-screen and responsive

**Files:**
- Modify: `inertia/components/purchase-ai/measure-capture-modal.tsx`
- Modify: `inertia/measure/main.tsx`
- Modify: `inertia/measure/measure.css`

**Interfaces:**
- Consumes: existing `embedded` mode and `measure:done` postMessage flow.
- Produces: a full-screen mobile/panel desktop measurement session with a
  persistent context/status header and a single scrollable work area.

- [ ] **Step 1: Update the host modal**

  Configure the Ant Design modal as a responsive full-screen dialog on mobile
  and a wide, near-full-height panel on desktop. Keep `destroyOnHidden`,
  `allow="camera; microphone; fullscreen"`, and body padding reset.

- [ ] **Step 2: Refine embedded session chrome**

  Keep the purchase number, online/offline status, sync count, and `Selesai`
  action in one compact sticky bar. Remove duplicate branding/header density
  when `embedded` is true so the work area is not presented as a popup inside
  another popup.

- [ ] **Step 3: Add responsive CSS**

  Add embedded-specific rules for viewport height, sticky controls, item
  capture/detail columns, mobile stacking, and safe-area padding. Ensure
  offline notices and conflicts remain visible without covering the camera or
  measurement editor.

- [ ] **Step 4: Commit**

  ```bash
  git add inertia/components/purchase-ai/measure-capture-modal.tsx inertia/measure/main.tsx inertia/measure/measure.css tests/unit/purchasing_measurement_layout.spec.ts
  git commit -m "feat: improve embedded measurement session layout"
  ```

### Task 4: Verify the complete purchase measurement flow

**Files:**
- Modify: `tests/unit/purchasing_camera_capture.spec.ts` if helper coverage needs final adjustments

**Interfaces:**
- Consumes: all implementation from Tasks 1–3.
- Produces: verified build, lint, typecheck, focused helper tests, and manual browser verification.

- [ ] **Step 1: Run camera helper tests**

  Run: `npm test -- tests/unit/purchasing_camera_capture.spec.ts`

  Expected: PASS.

- [ ] **Step 2: Run existing measurement tests**

  Run: `npm test -- tests/unit/purchasing_measure_geometry.spec.ts tests/unit/purchasing_measure_export.spec.ts`

  Expected: PASS, confirming camera/layout changes did not alter measurement math or export output.

- [ ] **Step 3: Run typecheck and lint**

  Run: `npm run typecheck`

  Expected: PASS with no TypeScript errors.

  Run: `npm run lint`

  Expected: PASS with no new lint errors.

- [ ] **Step 4: Run the production build**

  Run: `npm run build`

  Expected: PASS and the measurement and purchase bundles compile.

- [ ] **Step 5: Manually verify browser behavior**

  Verify the purchase list has no measure button; open a draft purchase, launch
  `Ukur barang`, test live camera permission and native fallback, switch offline,
  capture a photo, reload, and confirm the local item/photo/measurement remains.
  Also verify mobile and desktop modal dimensions, sticky status/header, and
  that closing the session releases the camera.

- [ ] **Step 6: Commit final verification adjustments**

  ```bash
  git add tests
  git commit -m "test: verify integrated purchase measurement flow"
  ```
