---
type: project-brain-report
project: "012"
status: "m4-a3r-real-visual-tempo-correction-automated-pass"
---

# M4-A.3R Real Visual Tempo Correction Verification

## Baseline and scope

- Start branch: `codex/m4-a3-procedural-silk-background`.
- Start HEAD: `3121758fba1fbff2a471e38bef71bef13160b5c4`.
- New branch: `codex/m4-a3r-real-visual-tempo-correction`.
- Scope: remove the visible first-level `电商智能助手` label, strengthen black silk shape presence without speeding it up, slow the pink/purple/silk reveal, slow module text reveal, and slow Workbench route push.
- Out of scope: M4-B, new modules, module renaming, brand/logo/slogan creation, image discovery/classification/dedupe/selection/preview/download, product-data selectors, Manifest permissions, optional hosts, real ecommerce sites, and real Chrome control.

## User real Chrome feedback evidence

- User screenshot was readable:
  - File: `C:\Users\25308\AppData\Local\Temp\codex-clipboard-bc30bbb6-baa2-43b3-9a4b-e3f18bfd0d88.png`
  - Size: `342946` bytes
  - SHA-256: `93E29A00512B4FC5C7E4521D64984454BE99626C7763088C2DBB375BC14324CD`
- User screen recording was readable:
  - File: `D:\25308\Videos\屏幕录制\屏幕录制 2026-08-11 133328.mp4`
  - Size: `11141177` bytes
  - SHA-256: `98A30A8C73B7795B59D76238508E42D570D70A02117479DAC0A6571AE11634C3`
- Recorded status entering the round: `M4-A.3 USER REAL CHROME REVIEW = FAIL_VISUAL_TEMPO_AND_SILK_PRESENCE`.
- The recording starts after the initial pink/purple opening, so it is evidence for the stable background, hover, Workbench entry/return, and user visual tempo feedback, not proof that the first reveal had already passed in real Chrome.

## Implementation facts

- The visible first-level top-left `电商智能助手` label was removed from the production home page.
- No replacement generic slogan, brand name, logo, capsule, decorative line, or hidden placeholder was added.
- The accessibility/navigation uses that remain outside the first-level visible home label were not used to reintroduce the removed visual slogan.
- Reveal layer timing is now:
  - Duration: `1360ms`
  - Pink delay: `0ms`
  - Purple delay: `180ms`
  - Silk home delay: `360ms`
  - Easing: `cubic-bezier(0.22, 1, 0.36, 1)`
- Module label reveal timing is now:
  - Start: `1000/1170/1340ms`
  - Duration: `1000ms`
  - Motion: independent clipped windows with `translateY(112%) -> 0`
  - Easing: `cubic-bezier(0.22, 1, 0.36, 1)`
- Workbench route push is now `900ms` with the same easing and direction:
  - Enter Workbench: home `0 -> -100%`, Workbench `100% -> 0`
  - Return home: home `-100% -> 0`, Workbench `0 -> 100%`
- Hover/focus remains `140ms` with no artificial delay.
- Planned modules still fail closed and do not enter blank feature pages.

## Shader parameter changes

- Background time speed was not increased; production still uses `float t = u_time * 0.038`.
- The previous M4-A.3R interim shader already slowed time from `0.055` to `0.038`; this round kept that speed and increased shape presence through spatial fields.
- Main axis changed from mostly diagonal `p.x * 0.96 + p.y * 0.76` to a softer axis `p.x * 0.78 + p.y * 0.68`.
- Cross axis changed from `p.x * -0.48 + p.y * 1.14` to `p.x * -0.64 + p.y * 1.08`.
- Added and strengthened low-frequency bending fields:
  - `sheetBend` at amplitude `0.36`
  - `broadCurve` at amplitude `0.42`
  - `lateralWarp` at amplitude `0.20`
  - `crossWarp` at amplitude `0.15`
- Main fold ridge frequencies/widths changed to broader surfaces:
  - `4.6 / width 0.58 / weight 0.52`
  - `6.3 / width 0.50 / weight 0.32`
  - `3.2 / width 0.64 / weight 0.27`
- Trough frequencies/widths changed to deeper, broader shadows:
  - `4.2 / width 0.54 / weight 0.38`
  - `6.6 / width 0.44 / weight 0.22`
- Fold highlight contribution changed to `folds * (0.29 + rightLight * 0.15)`.
- Trough subtraction changed to `troughs * 0.24`.
- Overall black base remains near `#020204`; the left text area remains protected by the readability veil.

## Local visual QA

- Local controlled Chrome fixture was used; no real ecommerce site or user Chrome was accessed.
- Temporary screenshots and comparison sheets stayed outside the repository:
  - `C:\Users\25308\AppData\Local\Temp\project012-m4-a3r-visual-qa-final-91hytO`
- Captured V1-V20 states:
  - V1 initial black
  - V2 pink mid
  - V3 purple mid
  - V4 silk mid
  - V5 first text mid
  - V6 second text mid
  - V7 third text mid
  - V8 stable
  - V9 stable plus 4s
  - V10 stable plus 8s
  - V11 stable plus 12s
  - V12 hover Workbench
  - V13 entering Workbench mid
  - V14 Workbench stable
  - V15 return mid
  - V16 return stable
  - V17 320px
  - V18 805px
  - V19 reduced-motion
  - V20 forced WebGL fallback
- T+0/T+4/T+8/T+12 comparison used the stable first-level page.
- Background region pixel comparison:
  - T+0 -> T+4 mean absolute difference: `2.37`
  - T+0 -> T+8 mean absolute difference: `4.85`
  - T+0 -> T+12 mean absolute difference: `7.30`
  - Signed mean delta stayed small relative to mean absolute difference, so the evidence indicates moving shape variation rather than only global brightness breathing.
- Local visual QA result: `M4-A.3R LOCAL VISUAL QA = PASS`.

## Validation

- Focused Side Panel/M4-A and animation validation: `91/91 PASS`.
- Full automation: `175/175 PASS` via `node --test tests\*.js`.
- JavaScript syntax check: PASS for all `extension/*.js` and `tests/*.js` via per-file `node --check`.
- Reduced-motion behavior: PASS; reveal and labels settle immediately, the silk draws static frames only, and no continuous RAF loop remains active.
- Canvas lifecycle: PASS; single RAF/throttled render path remains, target is `30fps`, DPR cap remains `1.5`, hidden-document pause remains, Workbench-stable pause remains, and return-home resume remains.
- Workbench behavior: PASS; route push direction remains unchanged and Workbench state is preserved by regression tests.
- Image preview/download/business paths: PASS through existing `175/175` regression coverage; this round did not modify those code paths.
- `M4-A.3R REAL CHROME RETEST = NOT_RUN`; the user still needs to reload the extension and check the real Side Panel.

## Security and permissions

- Manifest was not changed.
- No `permissions`, `host_permissions`, or `optional_host_permissions` changes were made.
- Current required permission set remains `activeTab`, `scripting`, `downloads`, `sidePanel`; optional hosts remain `*://*.taobao.com/*`, `*://*.tmall.com/*`, and `https://item.jd.com/*`.
- No video, GIF, bitmap texture, Base64 frame, remote shader, remote font, CDN asset, remote AI, telemetry, or new runtime dependency was added.
- No Cookie, Token, LocalStorage, SessionStorage, browser Profile, full DOM, full HTML, or full URL export was added.
- The user screenshot, recording, extracted frames, temporary visual QA screenshots, and comparison sheets were not added to the repository.

## Next manual check

- Reload the extension in Chrome.
- Open the native Side Panel.
- Confirm the first-level page no longer shows the visible `电商智能助手` label.
- Confirm the pink -> purple -> black silk reveal is slower and continuous.
- Confirm the three module labels rise more slowly but without a long blank wait.
- Confirm the silk background now reads as wider, more curved folds rather than mostly straight diagonal light bands.
- Confirm the background still moves slowly and does not fast-scroll.
- Hover `商品页工作台` and confirm the hover/focus response is still immediate.
- Enter and return from `商品页工作台`, then confirm scan/filter/selection/preview/download state remains preserved.
