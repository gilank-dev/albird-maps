# Design System: Albird Maps

Reading this as: Android commuter navigation application for urban commuters (ages 18-40), in a **Warm Tactile Cartography** visual language, `Dial: ENERGY 2 / RHYTHM 2 / MOTION 1`.

**Tagline:** "Mampir tanpa telat."
**Scope:** Single-purpose commuter navigation with 4 steps ("Mau ke mana?" -> "Albird lagi nyari..." -> "Setuju sama rutenya?" -> "Jalan" -> "Tiba"). No login wall, no social feed, no journal tab, no payment screen, no bottom navigation bar.

---

## 1. Visual Theme & Atmosphere

Albird Maps feels like a dependable daylight co-pilot built on warm ivory paper and crisp cartographic lines. The bottom sheet rises cleanly over an OpenFreeMap daylight vector map, keeping the route corridor legible at a glance while commuting. Every decision is grounded in trust and deterministic clarity: locked destination chips look solid and immovable, budget meters split route delay from stop dwell time transparently, and the flat geometric red Albird parrot only appears when its presence explains an agent state, guard outcome, or route handoff.

---

## 2. Color Palette & Roles

All color pairings below have been verified against WCAG 2.2 AA contrast thresholds.

- **Ivory Paper** (`#F7F7F2`) : Primary bottom-sheet surface and full-screen canvas (derived from mascot reference backdrop).
- **Clean White** (`#FFFFFF`) : Elevated cards, search inputs, stop cards, and floating simulation controls.
- **Warm Stone** (`#EEECE4`) : Unselected chips, mode track background, and remaining budget segment in Meteran Budget.
- **Structural Sand Border** (`#E5E3DC`) : 1px borders separating elevated cards and controls without heavy drop shadows.
- **Charcoal Plum** (`#3A2F3A`) : Primary ink, active turn-by-turn navigation banner background, mascot eye ink (contrast 11.86:1 on Ivory Paper, WCAG AAA). Pure black `#000000` is strictly banned.
- **Muted Plum-Slate** (`#645864`) : Secondary text, addresses, metadata, audit timestamps (contrast 6.26:1 on Ivory Paper, WCAG AA+).
- **Albird Crimson** (`#C92A25`) : Single primary accent for the one primary CTA per screen (white `#FFFFFF` text on `#C92A25` yields 5.47:1 WCAG AA+), active proposed/approved route polyline, and locked destination emblem.
- **Albird Mascot Red** (`#FF4F4A`) : Graphic illustration body of the Albird mascot and large map pin fills ONLY. Never used behind small white text (contrast is 3.25:1).
- **Beak Gold** (`#FFC81E` with `#3A2F3A` ink, contrast 8.21:1) : Dwell-time segment in Meteran Budget and off-route warning header border.
- **Warning Amber** (`#8F5100` text on `#FFF7E0` surface, contrast 5.87:1) : Unverified opening hours ("Jam buka belum terverifikasi"), fallback route notices, zero-stop budget recommendations, and off-route alert banner background.
- **Wing Forest** (`#2E7D17` text on `#FFFFFF`, contrast 5.17:1; `#ECFDF3` soft surface; `#5FC41A` graphic wing accent) : Passed guard checks, on-budget confirmation, and completed arrival route highlight.
- **Guard Reject Crimson** (`#B42318` text on `#FEF2F2` surface, contrast 6.01:1) : `OVER_BUDGET` guard rejection rows in the live Audit Log and error callouts.
- **Base Route Slate** (`#7D777D`) : Dashed baseline route polyline contrasted against the bold solid Albird Crimson proposed route.

---

## 3. Typography Rules

- **Headline & Body:** `Plus Jakarta Sans` : Clean geometric clarity tuned for fast scanning in Bahasa Indonesia. Headlines use tight tracking (`-0.02em`), strong weight contrast (`600`-`700`), and concise phrasing. Body text minimum `14px` (`0.875rem`) with `1.45` line-height and `65ch` max width.
- **Tabular Metrics, Distances, Durations & Audit Logs:** `JetBrains Mono` (`tabular-nums`) : Used strictly for numeric telemetry (`+17 mnt`, `650 m`, `00:06`, `08:49`, `240 m`), tool names (`get_base_route`, `OVER_BUDGET`), and timestamps.
- **Banned:** `Inter`, generic system serifs (`Times New Roman`, `Georgia`), decorative oversized monospace headings, wide-tracked ALL-CAPS labels (`HOW IT WORKS`), emojis, and em dashes (`—`).

---

## 4. Component Stylings

- **Primary & Secondary Buttons:** Flat, zero outer glow, minimum height `48dp` (`52dp` for primary sticky CTA). Maximum one primary `#C92A25` CTA per screen. Secondary actions use crisp 1px `#3A2F3A` or `#E5E3DC` outline buttons. Tactile `-1px` active press response.
- **Chip Gembok Tujuan Terkunci:** Compact solid pill or card header displaying a padlock icon, `"Tujuan Terkunci: [Nama Tujuan]"`, and optional `"Ubah"` action on the plan form. Conveys deterministic destination lock at a glance.
- **Meteran Budget:** One unified horizontal segmented bar (`12px` height, `6px` radius) dividing total detour budget into three segments: route detour (`#C92A25`), estimated dwell time (`#FFC81E`), and remaining budget (`#EEECE4`). Always paired with separated numeric labels (`+X mnt rute + ~Y mnt perkiraan mampir`).
- **Cards & Hierarchy:** Generous `16px` corner radius (`ROUND_TWELVE` token scale) on bottom sheets and primary cards, `1px` `#E5E3DC` border, minimal whisper shadow reserved exclusively for floating map overlays (turn-by-turn banner, GPS simulation bar, bottom sheet edge).
- **Inputs & Chips:** Rectangular inputs with `12px` radius, label above input, helper text below, focus ring in `#C92A25`. Mode selector and budget/intent chips meet `48dp` minimum tap target.
- **Functional Albird Mascot (4 Poses):** Flat geometric red parrot (capsule torso, two large round eyes, yellow-orange beak, two-feather red crest, green-tipped red wings) used strictly on informative states:
  1. Empty greeting beside "Mau ke mana?"
  2. Scanning/searching pose beside live Audit Log
  3. Presenting/alert pose on Approval Gate & zero-stop guard explanation
  4. Happy pose on Arrival / confused pose on Error State
  App mark and locked destination map pin use the single-eye red bird-pin silhouette.
- **Loading, Empty & Error States:** Never use generic circular spinners or empty "No data" labels. Loading shows the live step-by-step Audit Log with elapsed timer and cancel button. Empty and zero-stop states explain why and offer a concrete next action (such as raising budget to `suggestedBudgetMin` or proceeding on the base route). Error states explain the failure in plain Bahasa Indonesia and offer `"Coba Lagi"`, `"Ubah Rencana"`, or manual map origin selection.

---

## 5. Layout Principles

- **Map-First Mobile Ergonomics:** Every route screen pairs an OpenFreeMap daylight vector map (`© OpenStreetMap · OpenFreeMap` attribution always visible at map corner) in the upper `30%-55%` viewport with a single focused bottom sheet (`#F7F7F2`) below.
- **No Overlapping Text or Controls:** All map badges, legends, turn banners, and simulation bars occupy clean, non-colliding spatial zones.
- **Strict 48dp Touch Targets:** Every chip, icon button, toggle, and CTA respects `>= 48dp` touch area and zero horizontal overflow on narrow Android phones (`360px` width).

---

## 6. Motion & Interaction

- **DIAL MOTION 1 (Restrained & Purposeful):** No endless bouncing, floating, or pulsing loops. Subtle press states (`-1px` tactile translate), smooth sheet transitions, and skeletal shimmer solely on the active in-flight Audit Log row while `planning` is in progress.

---

## 7. Anti-Patterns (Strictly Banned)

- No login walls, no social feeds, no journal tabs, no profile/account bottom navigation bars.
- No emojis anywhere in headings, bullets, chips, or buttons.
- No em dash character (`—`) anywhere in UI copy; use commas, periods, colons, or parentheses.
- No `Inter` font, no pure `#000000`, no blue-purple/neon gradients, no outer button glows, no multi-layer glassmorphism.
- No white text on `#FF4F4A` mascot red (fails WCAG AA); always use `#C92A25` for white-text primary buttons.
- No AI marketing buzzwords ("AI Powered", "Next-Gen", "Seamless", "Revolutionary") or generic CTAs ("Get Started", "Learn More").
- No fabricated user data, real PII coordinates, or fake opening hours (display `"Jam buka belum terverifikasi"` when OSM `opening_hours` is absent; use synthetic corridor names like `Bubur Ayam Pak Contoh`, `SPBU Contoh 34.000`, `Kampus IPB Dramaga`).

---

## 8. Stitch Project Reference

- **Stitch Project URL:** [Albird Maps - Android Commuter Navigation](https://stitch.withgoogle.com/projects/16373864696952141788)
- **Project ID:** `16373864696952141788`
- **Design System Asset ID:** `assets/7921633654262535137` (`Albird Maps - Warm Tactile Cartography`)

| # | Screen Title | Screen ID | Role |
|---|---|---|---|
| 01 | `01 - Layar Utama & Empty State (Mau ke mana?)` | `575067d66189466b9bab333d8205ebd1` | Empty state, origin & destination picker |
| 02 | `02 - Layar Rencana Terisi (Tujuan Terkunci & Form Niat)` | `2c7dc8466a724140bbc8f0489575358f` | Locked destination chip, mode, budget, intent form |
| 03 | `03 - Layar Agen Bekerja (Live Audit Log & Guard Correction)` | `dd7efc8802c143d2902ca10be752d00b` | Live audit log & deterministic `OVER_BUDGET` retry |
| 04 | `04 - Layar Persetujuan HITL (Setuju sama rutenya?)` | `09f2efc6543f48bf8a83d036c8cec000` | Hero HITL gate, dashed vs solid route, Meteran Budget |
| 05 | `05 - Sheet Tolak & Revisi (HITL Feedback)` | `910ce505213047009494e8daf0d537a7` | Rejection chips & revision notes (`0..300` chars) |
| 06 | `06 - Persetujuan 0 Singgahan (Saran Budget Guard)` | `4bc335ab6e7c49bd8500c159561e6755` | Zero-stop fallback & server `suggestedBudgetMin` CTA |
| 07 | `07 - Navigasi Aktif & Mode Simulasi GPS (Jalan)` | `90cca116dbd545649d502af5b108973e` | Turn-by-turn banner, GPS simulation bar (`1x/5x/15x`) |
| 08 | `08 - Deteksi Keluar Jalur (Off-Route Reroute HITL Gate)` | `406f5c9bf0f44a35b6cd23d10929970f` | Non-destructive off-route reroute approval gate |
| 09 | `09 - Layar Tiba di Tujuan & Ringkasan Perjalanan (Tiba)` | `8bc76ca0edeb45d0b7209816cb50130c` | Arrival confirmation & Destination Lock summary |
| 10 | `10 - Layar Error State (Gangguan Jaringan & Fallback GPS Manual)` | `f998b8680b454a099d68ef12c37ed0ef` | Network error recovery & manual map origin fallback |

