# Showcase Interlude Audit

## Audit scope

- Surface: homepage closing coda after the three live demos
- Route: `http://localhost:4173/zh`
- State: statement centered in the viewport during the scroll-driven sequence
- Screenshot: `audit/showcase-interlude/01-current.png`

## Step 1: View the shared-principle statement

General health: needs adjustment.

### Strengths

- The statement is concise and provides a clear closing thought after the three demos.
- The large display type and restrained composition create a useful pause before the archive projects.

### UX and visual risks

1. **P1: Two animation systems can disagree.**
   - `ScrollTrigger` controls the parent opacity, translation, scale, rule width, and letter spacing.
   - A separate `IntersectionObserver` controls whether every character has entered.
   - In the captured state, the characters have `opacity: 1`, while the parent is at `opacity: 0.48` and `translateY(-34px)`.
   - The result looks like a character reveal that finished inside a section that is already leaving.

2. **P1: The opacity floor prevents a real release.**
   - `Math.max(0.48, ...)` forces the coda to stay at least 48% opaque, including after `fadeOut` reaches 1.
   - The first phrase also uses `rgba(255,255,255,0.72)`, giving it an effective alpha of roughly 0.35 in the captured state.
   - The section therefore remains visibly washed out instead of reaching a clear peak and then disappearing.

3. **P2: Letter spacing becomes too loose for mixed Latin and Chinese text.**
   - During the hold, tracking reaches `0.14em`, measured at `11.55px` with the current 82.5px type.
   - The comma, spaces, and Chinese characters separate unevenly, weakening the relationship between “AI 起草” and “人定稿”.

4. **P2: The two-tone hierarchy is amplified by the parent fade.**
   - The first phrase is intentionally dimmer than the second, but the parent opacity multiplies both values.
   - At the current frame, both phrases are low contrast and the first phrase is especially faint.

### Accessibility risk

- Reduced-motion mode disables the character transitions but still follows the scroll progress for opacity, translation, scale, and tracking. Users who request reduced motion still receive the main scroll-driven movement.

## Recommendations

1. Use one progress source for the whole sequence. Derive character reveal, parent opacity, movement, and the rule from the same scroll timeline.
2. Keep the 48% first frame if needed, but apply fade-out after it without a minimum clamp:
   `op = (0.48 + fadeIn * 0.52) * (1 - fadeOut)`.
3. Reduce maximum tracking to about `0.10em`, and keep the first phrase closer to full white during the hold.
4. In reduced-motion mode, render a static final composition with full opacity, no translation, no scale change, and fixed tracking.

## Implementation follow-up

Status: removed on 2026-07-29 after browser review showed that the coda still created an empty state.

- The single-timeline implementation was completed, but the live page still exposed an empty state at the transition boundary.
- The coda and its `ShowcaseInterlude` component have therefore been removed from the homepage. The three live demos now flow directly into the archive projects.

## Verification after fix

- `npx tsc -b`, `npm run lint`, and `git diff --check` pass.
- The former exit-state check confirmed the animation calculations, but the decisive browser review exposed an unacceptable blank visual state; removal is the accepted outcome.

## Evidence limits

- This audit covers the selected desktop state and its current code path.
- Keyboard behavior is not relevant to this non-interactive section.
- Mobile wrapping and reduced-motion rendering still need a dedicated visual capture.
