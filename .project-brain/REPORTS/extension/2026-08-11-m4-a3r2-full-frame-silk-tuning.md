---
type: project-brain-report
project: "012"
status: "m4-a3r2-full-frame-silk-tuning-automated-pass"
---

# M4-A.3R2 Full-Frame Silk Tuning Verification

## Baseline and scope

- Start branch before this round: `codex/m4-a3r-real-visual-tempo-correction`.
- Start HEAD: `e256b9e8658091cd58414e03b42661b1652a54d3`.
- Working branch: `codex/m4-a3r2-full-frame-silk-tuning`.
- Scope: tune only the first-level home black silk background spatial coverage, fold visibility, continuous motion speed, and black/black-purple depth.
- Out of scope: M4-A.4, M4-B, module names/layout, text/nav/reveal/hover timings, image workbench, discovery/classification/dedupe/selection/preview/download, product-data selectors, adapters, Manifest, permissions, real ecommerce sites, and real Chrome control.

## User real Chrome feedback evidence

- User recording was readable in this round:
  - File: `D:\25308\Videos\屏幕录制\屏幕录制 2026-08-11 142543.mp4`
  - Size: `13609980` bytes
  - SHA-256: `9D0081FF3EC6666FA445F23D4E28ED20CCACDD4EB02B8B279C679EAFF84D3808`
- User-provided recording metadata: resolution `1184 x 1288`, `30fps`, duration `23.765s`.
- Recorded status entering the round: `M4-A.3R REAL CHROME REVIEW = FAIL_SILK_COVERAGE_MOTION_PRESENCE`.
- User feedback: the silk should be more obvious, should cover the full first-level background instead of mainly the right/right-bottom, can move slightly faster, and should be darker.
- This report does not record a real Chrome pass for M4-A.3R2. `M4-A.3R2 REAL CHROME RETEST = NOT_RUN` until the user reloads the extension and checks the real Side Panel.

## Root cause of right-side/right-bottom bias

- The production shader still used `rightLight = smoothstep(-0.15, 1.0, uv.x)`, so fold highlights and top-soft light were stronger on the right side.
- The production shader used `textSafeShadow = 1.0 - smoothstep(0.04, 0.58, uv.x)`, subtracting luminance from the left text area.
- The production shader multiplied luminance by `0.72 + 0.28 * smoothstep(0.0, 0.95, uv.x)`, adding a second left-to-right attenuation.
- The production CSS readability veil used a strong left overlay: `rgba(2, 2, 4, .78)` radial veil and `rgba(2, 2, 4, .86) -> .70` left-side linear veil.
- Together these made the left text region look close to black while motion and ridges remained most visible on the right and lower-right.

## Implementation facts

- Base home color changed from `#020204` to `#010103`.
- Time progression changed from `u_time * 0.038` to `u_time * 0.054`, within the required `0.052-0.056` range.
- The strong right-side light variable and left text-area darkening variable were removed from the shader.
- The left-to-right luminance attenuation based on `smoothstep(0.0, 0.95, uv.x)` was removed.
- A low-frequency `wideUndulation` field was added to connect folds across the full canvas.
- A balanced `fieldLight` term now modulates folds without anchoring the highlight to the right side.
- The readability veil was reworked into a low-opacity full-frame tonal overlay instead of a strong left-side mask.
- Canvas remains behind the menu text and remains non-interactive: `pointer-events:none`, `aria-hidden=true`, `role=presentation`, `tabIndex=-1`.

## Shader parameter changes

- Time multiplier: `0.038 -> 0.054`.
- `sheetBend`: amplitude `0.36 -> 0.46`; inner displacement `0.90 -> 1.08`.
- `broadCurve`: amplitude `0.42 -> 0.53`.
- `lateralWarp`: amplitude `0.20 -> 0.26`; sheet influence `1.40 -> 1.74`.
- `crossWarp`: amplitude `0.15 -> 0.19`; cross-wave influence `1.20 -> 1.50`.
- Added `wideUndulation`: amplitude `0.16`.
- Fold ridges:
  - Main ridge width/weight: `0.58 / 0.52 -> 0.62 / 0.64`.
  - Secondary ridge width/weight: `0.50 / 0.32 -> 0.54 / 0.40`.
  - Broad shoulder width/weight: `0.64 / 0.27 -> 0.68 / 0.34`.
- Troughs:
  - Main trough width/weight: `0.54 / 0.38 -> 0.58 / 0.47`.
  - Secondary trough width/weight: `0.44 / 0.22 -> 0.48 / 0.27`.
- Luminance contribution changed from `folds * (0.29 + rightLight * 0.15)` and `troughs * 0.24` to `folds * (0.36 * fieldLight)` and `troughs * 0.30`.
- Shader base changed from `vec3(0.008, 0.008, 0.014)` to `vec3(0.004, 0.004, 0.010)`.
- Ridge material changed from cool grey `vec3(0.58, 0.55, 0.63)` to deep purple graphite `vec3(0.40, 0.36, 0.50)` plus a restrained purple fold highlight `vec3(0.020, 0.014, 0.040) * folds * 0.42`.
- Luminance clamp changed from `0.006-0.34` to `0.004-0.30`, preserving a darker base and deeper troughs.

## Preserved timings and lifecycle

- Three-layer reveal remains `1360ms`, with delays `0 / 180 / 360ms`.
- Module text reveal remains `1000 / 1170 / 1340ms`, duration `1000ms`.
- Workbench route push remains `900ms`.
- Hover/focus remains `140ms` with no delay.
- Canvas lifecycle remains: target `30fps`, DPR cap `1.5`, single RAF path, `document.hidden` pause, Workbench-stable pause, return-home resume and pre-draw, reduced-motion static draw only.

## Local visual QA

- Local controlled Chrome fixture was used; no real ecommerce site or user Chrome was controlled.
- User recording hash was used only as feedback evidence. The local QA frames were generated from the production Side Panel in a temporary local fixture.
- Temporary screenshots and summaries stayed outside the repository:
  - `C:\Users\25308\AppData\Local\Temp\project012-m4-a3r2-visual-qa-GToKR8`
- Normal screenshot at T+6s confirmed visible dark silk folds across the full first-level page while the white module labels remain readable.
- Stable screenshot pixel QA used T+0/T+3/T+6/T+9/T+12 after the opening reveal completed.
- Region mean absolute differences from T+0 to T+12:
  - Left top: `5.03`
  - Left middle: `11.802`
  - Center: `16.463`
  - Right middle: `15.167`
  - Right bottom: `10.275`
- Region mean absolute differences from T+0 to T+6:
  - Left top: `2.971`
  - Left middle: `6.328`
  - Center: `8.073`
  - Right middle: `7.501`
  - Right bottom: `4.922`
- Signed mean deltas were mixed by region rather than globally same-direction, supporting shape movement rather than a full-screen brightness breathing effect.
- Coverage result: `left-top / left-middle / center / right-middle / right-bottom = PASS_LOCAL_SCREENSHOT_QA`.
- 320px and 805px controlled Chrome layouts remained stable through existing browser-level tests.
- Subjective drift target remains approximately `12-16s` for a clear non-looping shape drift; the final time multiplier is `0.054`.

## Validation

- JavaScript syntax check: PASS for all `extension/*.js` and `tests/*.js` via per-file `node --check`.
- Full automation: `175/175 PASS` via `node --test tests\*.js`.
- Focused production assertions now verify the final shader time multiplier is `0.054`, within `0.052-0.056`, and verify the removed `rightLight`, `textSafeShadow`, and old left-to-right attenuation.
- Reduced-motion behavior: PASS through existing browser-level tests.
- WebGL fallback/context lifecycle: PASS through existing tests.
- Image preview, selection, download, product data, activeTab bridge, optional host permission, JD, Taobao, and Tmall regression coverage remained PASS.
- `M4-A.3R2 LOCAL VISUAL QA = PASS`.
- `M4-A.3R2 AUTOMATED QA = 175/175 PASS`.
- `M4-A.3R2 REAL CHROME RETEST = NOT_RUN`.

## Security and permissions

- Manifest was not changed.
- No `permissions`, `host_permissions`, or `optional_host_permissions` changes were made.
- Current required permission set remains `activeTab`, `scripting`, `downloads`, `sidePanel`; optional hosts remain `*://*.taobao.com/*`, `*://*.tmall.com/*`, and `https://item.jd.com/*`.
- No video, GIF, bitmap texture, Base64 frame, remote shader, remote font, CDN asset, remote AI, telemetry, or new runtime dependency was added.
- No Cookie, Token, LocalStorage, SessionStorage, browser Profile, full DOM, full HTML, or full URL export was added.
- User recording and local QA frames were not added to the repository.

## Next manual check

- Reload the extension in Chrome.
- Open the native Side Panel.
- Confirm the first-level black silk covers the full page, including behind the left-side module text.
- Confirm the folds are more visible, wider, darker, and black-purple rather than grey or neon purple.
- Confirm the continuous motion is slightly faster than M4-A.3R, visible within a few seconds, but not fast scrolling.
- Confirm text remains readable.
- Enter and return from `商品页工作台` to confirm the Workbench remains unchanged.