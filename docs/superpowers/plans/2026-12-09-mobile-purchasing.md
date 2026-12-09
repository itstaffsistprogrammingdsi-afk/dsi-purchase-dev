# Mobile Purchasing Implementation Plan

> **For agentic workers:** Implement this plan task-by-task in the current session. Keep each change small and verify it before continuing.

**Goal:** Make purchasing workflows practical on small mobile screens while preserving desktop layouts and supporting multiple reference photos per product.

**Architecture:** Keep the current React/Ant Design stack. Apply responsive changes at the existing layout and page components; extend the capture-photo model/API only where its current one-photo-per-side constraint prevents the requested workflow.

**Tech Stack:** AdonisJS, Inertia, React, Ant Design, TypeScript, PostgreSQL, IndexedDB, CSS.

**Spec:** User request in this conversation (mobile audit, mobile-specific purchasing UX, resilient measurement, accessibility, and desktop verification).

## Global Constraints

- Use mobile-first breakpoints and leave desktop presentation intact.
- Keep the current framework and business workflow.
- Minimum 44×44px tap targets and 16px mobile form inputs.
- Support ordinary cameras and locally stored drafts/photos without requiring AR/LiDAR.
- Preserve offline data and existing server data during migration.

## Review Focus

- Smallest viewport and landscape: detect horizontal overflow and clipped controls.
- Keyboard and touch: ensure mobile fields remain usable and primary actions stay reachable.
- Offline photo capture: preserve local data and synchronization semantics.
- Existing photo rows: migrate without losing measurements or stored files.
- Desktop: verify the wider layout remains unchanged.

---

### Task 1: Shared mobile layout and legacy purchase list

**Files:**
- Modify: `inertia/pages/layout/app.layout.tsx`
- Modify: `inertia/pages/purchase/purchase-list.tsx`
- Modify: `inertia/css/app.css`
- Test: browser viewport checks at 360, 375, 390, 412, and landscape; desktop at 1296px.

- [ ] Add a compact mobile navigation/action pattern while retaining the desktop sidebar.
- [ ] Replace the legacy purchase table with a narrow card presentation below the mobile breakpoint.
- [ ] Verify there is no horizontal overflow at the five requested mobile viewports.

### Task 2: Purchase AI form and detail controls

**Files:**
- Modify: `inertia/components/purchase-ai/create-purchase-form.tsx`
- Modify: `inertia/components/purchase-ai/purchase-ai-page.tsx`
- Modify: `inertia/components/purchase-ai/purchase-header.tsx`
- Modify: `inertia/css/app.css`
- Test: mobile viewport checks and TypeScript/lint.

- [ ] Raise mobile form input text to 16px and actionable controls to at least 44px.
- [ ] Keep the primary draft/save action reachable on narrow screens without changing desktop spacing.
- [ ] Verify existing responsive card list and detail tables do not overflow.

### Task 3: Multiple capture photos per product

**Files:**
- Modify: `inertia/measure/main.tsx`
- Modify: `inertia/measure/store.ts`
- Modify: `app/controllers/purchasing_capture_controller.ts`
- Add: a forward migration for `purchasing_capture_photos` allowing multiple photos for one item/side.
- Test: `tests/unit/purchasing_measure_geometry.spec.ts` or a focused capture-photo test.

- [ ] Remove the client-side replacement behavior for an existing same-side photo; create a distinct photo row for each capture.
- [ ] Preserve six named measurement sides and allow additional photos without a measurement side.
- [ ] Remove the database uniqueness constraint on `(item_id, side)` without deleting existing photo or measurement rows.
- [ ] Verify sync, retries, and measurement references still use each photo's stable ID.

### Task 4: Capture mobile ergonomics and verification

**Files:**
- Modify: `inertia/measure/measure.css`
- Modify: `inertia/measure/guidance.tsx` only if control sizing requires it.
- Verify: capture page, guide, offline indicators, and desktop rendering.

- [ ] Use dynamic viewport and safe-area insets for the capture shell and sticky save action.
- [ ] Raise undersized mobile actions to 44px minimum and mobile inputs to 16px.
- [ ] Verify standard camera capture, reference-card choices, and existing offline draft behavior.
- [ ] Recheck console/network, overflow, mobile screenshots where Chrome capture succeeds, and desktop viewport.
