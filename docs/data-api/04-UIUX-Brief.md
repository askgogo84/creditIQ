# CreditIQ Card Data API — UI/UX Brief

**Source of truth for look:** the approved mock, https://claude.ai/artifact/8g4iBTfYNrqPzeT3sGYa62. Build to match it; do not redesign during build.
**Design system:** the white/copper light system in `CLAUDE.md`. Gold `[data-ciq]` is retired and must not appear.

## 1. Principles
1. **Show the source.** Every card value on these pages shows its check date; the three states (verified, stale, unknown) are visible wherever data is shown.
2. **No invented numbers.** Sample responses use real connector output (Magnus for Burgundy, 16 Dec 2026). Usage shows real counters or an honest empty state.
3. **Developer-plain.** Short sentences, code first, no marketing adjectives.
4. **Mobile-first, 375 px minimum.** Developers read docs on phones; every page must work there.

## 2. Tokens
| Use | Value |
|---|---|
| Page background | `#FFFFFF`; soft sections `#FBF8F3` |
| Text | `#142335` (body `#33404F`, muted `#5E5A52`) |
| Lines | `#E6E2DA` |
| Primary button | `#142335` fill, white text |
| Accent / copper CTA | `#D89B2A` fill with `#142335` text, used once per page at most |
| Copper text accents | `#8A5A0B` (passes 4.5:1 on white) |
| Verified | dot `#4FBF87`, label text `#1F6E46` |
| Stale / estimate | dot `#8A857B`, label `#5E5A52` |
| Unknown | ring `#CA7344`, label `#8A3A1F` |
| Code block | `#142335` background, `#F4C774` request, `#C9D3E0` response |

Fonts: Fraunces 300 for display headings, Inter for UI and body, JetBrains Mono for code, endpoints and figures. **No italics anywhere.** Emphasis by weight and colour only.

## 3. Components
| Component | Notes |
|---|---|
| Top nav | Logo + "for developers", Docs, Pricing, "Get an API key" button. Wraps at 375 px; tap targets ≥ 44 px |
| Code sample with language tabs | curl / JavaScript / Python; tabs are real buttons; horizontal scroll inside the block, never the page |
| State legend cards | Verified / Stale / Unknown, three columns → one column under 700 px |
| Endpoint list | Mono path left, plain description right; stacks on mobile |
| Plan cards | Four columns → two under 900 px → one under 560 px. Builder has the 2 px dark border. Unset price renders `₹[TO BE SET]` in copper only in draft builds |
| Billing toggle | Monthly / Yearly segmented control, `role="group"`, each a button |
| Comparison table | Inside an `overflow-x: auto` box, min-width 640 px |
| FAQ | Native `<details>`/`<summary>` |
| Docs side menu | Stacks above content on mobile (flex wrap), never sticky |
| Params table | Name in mono, type, meaning |
| Try it box | Forex chips + lounge checkbox build the request string live |
| Console stepper | 1 Sign up · 2 Your key · 3 Usage. Pills are buttons |
| Key reveal | Mono key, Copy button that flips to "Copied", warning line "We show it once" |
| Usage tiles | Calls used / Plan / Data last checked. Auto-fit grid |
| Keys table | Prefix only (`ciq_test_…XXXX`), type, created, last used, Revoke (outlined, orange border) |

## 4. Copy rules
- Never say "real-time", "complete", "every card in India" or "accurate". Say what we check and when.
- Coverage line: "Issuer-verified terms currently cover 18 cards, checked on 16 Dec 2026." Update the number from data, not by hand.
- The no-paid-placement line appears on home, pricing FAQ and terms.
- Sample people in examples are Divya and Nithin.

## 5. Accessibility
Text contrast 4.5:1 minimum, including 13 px muted labels. Real `<button>`, `<a href>`, `<label>` for every control. Status is never colour-only: each state dot has its word next to it. Code blocks are selectable text, not images. Respect `prefers-reduced-motion` (there is no motion beyond hover colour).

## 6. What the mock shows that v1 will not do
- Docs "Try it" does not call the live API in v1 (it builds the request only).
- The pricing table's change-alert row shows "Planned" for every plan until a scheduled issuer re-check exists (PRD D2). **The mock currently shows Email/Webhook; the build must show "Planned".**
- `api.creditiq.app` in code samples becomes `www.creditiq.app/api/v1` until the subdomain is added (PRD D4).
