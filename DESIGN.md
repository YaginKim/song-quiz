---
name: 이멤버 리멤버 노래맞추기🎵
description: A karaoke-room scoreboard for one shared classroom screen.
colors:
  stage-navy: "#0f1b2d"
  panel-navy: "#182841"
  raised-navy: "#213456"
  lit-navy: "#2a4068"
  well-ink: "#0a1322"
  hairline: "rgba(201, 211, 227, 0.16)"
  hairline-strong: "rgba(201, 211, 227, 0.32)"
  cream: "#fff4e0"
  mist: "#c9d3e3"
  stage-orange: "#ff7a3d"
  stage-orange-hi: "#ff8f5c"
  on-bright: "#1a0e05"
  answer-mint: "#35d6b4"
  score-yellow: "#ffd23f"
  warning-red: "#ff5c6c"
  spotlight-coral: "#e8475f"
typography:
  display:
    fontFamily: "'Black Han Sans', 'Pretendard Variable', Pretendard, sans-serif"
    fontSize: "clamp(52px, min(13vw, 21vh), 168px)"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "'Black Han Sans', 'Pretendard Variable', Pretendard, sans-serif"
    fontSize: "clamp(30px, 6.4vh, 52px)"
    fontWeight: 400
    lineHeight: 1.1
  title:
    fontFamily: "'Black Han Sans', 'Pretendard Variable', Pretendard, sans-serif"
    fontSize: "clamp(26px, 5vh, 36px)"
    fontWeight: 400
    lineHeight: 1.15
  score:
    fontFamily: "'Black Han Sans', 'Pretendard Variable', Pretendard, sans-serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "tnum"
  body:
    fontFamily: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.5
  body-large:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "clamp(19px, 3.6vh, 28px)"
    fontWeight: 600
    lineHeight: 1.45
  label:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.1
  caption:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  chip: "999px"
  slice: "10px"
  field: "12px"
  button: "14px"
  button-lg: "16px"
  button-xl: "18px"
  frame: "22px"
  panel: "24px"
spacing:
  gap: "clamp(8px, 1.6vh, 16px)"
  pad: "clamp(12px, 2.4vh, 24px)"
  tight: "8px"
  row: "10px"
  group: "14px"
  topbar-h: "clamp(52px, 8vh, 68px)"
  btn-h: "52px"
  btn-lg-h: "clamp(52px, 8.4vh, 64px)"
  btn-xl-h: "clamp(56px, 10vh, 76px)"
components:
  button-primary:
    backgroundColor: "{colors.stage-orange}"
    textColor: "{colors.on-bright}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "{spacing.btn-h}"
  button-primary-hover:
    backgroundColor: "{colors.stage-orange-hi}"
  button-primary-xl:
    backgroundColor: "{colors.stage-orange}"
    textColor: "{colors.on-bright}"
    rounded: "{rounded.button-xl}"
    padding: "0 clamp(24px, 4vw, 40px)"
    height: "{spacing.btn-xl-h}"
  button-secondary:
    backgroundColor: "{colors.raised-navy}"
    textColor: "{colors.cream}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "{spacing.btn-h}"
  button-secondary-hover:
    backgroundColor: "{colors.lit-navy}"
  button-yellow:
    backgroundColor: "{colors.score-yellow}"
    textColor: "{colors.on-bright}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "{spacing.btn-h}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.mist}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "{spacing.btn-h}"
  button-ghost-hover:
    backgroundColor: "{colors.raised-navy}"
    textColor: "{colors.cream}"
  button-danger:
    backgroundColor: "{colors.warning-red}"
    textColor: "{colors.on-bright}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "{spacing.btn-h}"
  field:
    backgroundColor: "{colors.well-ink}"
    textColor: "{colors.cream}"
    rounded: "{rounded.field}"
    padding: "0 14px"
    height: "48px"
  chip-ok:
    backgroundColor: "rgba(53, 214, 180, 0.14)"
    textColor: "{colors.answer-mint}"
    typography: "{typography.caption}"
    rounded: "{rounded.chip}"
    padding: "3px 10px"
  pill-score:
    backgroundColor: "{colors.score-yellow}"
    textColor: "{colors.on-bright}"
    rounded: "{rounded.chip}"
    padding: "4px 12px"
  card-panel:
    backgroundColor: "{colors.panel-navy}"
    textColor: "{colors.cream}"
    rounded: "{rounded.panel}"
    padding: "20px"
  board-row:
    backgroundColor: "{colors.panel-navy}"
    textColor: "{colors.cream}"
    rounded: "{rounded.button}"
    padding: "6px 16px 6px 8px"
    height: "52px"
  modal:
    backgroundColor: "{colors.panel-navy}"
    textColor: "{colors.cream}"
    rounded: "{rounded.panel}"
    padding: "clamp(18px, 3.6vh, 28px)"
  toast:
    backgroundColor: "{colors.score-yellow}"
    textColor: "{colors.on-bright}"
    rounded: "{rounded.chip}"
    padding: "14px 28px"
---

# Design System: 이멤버 리멤버 노래맞추기🎵

## Overview

**Creative North Star: "The Karaoke-Room Scoreboard"**

The whole app is one shared screen in a dark karaoke room: a deep navy ground, cream lettering set big like a Korean music-show caption, and one orange action that tells the room what happens next. It is read from the back of a classroom on a TV or a landscape tablet, so every screen is a single full-viewport stage (the body never scrolls), every control is at least 48px, and type is sized in viewport-height clamps rather than fixed steps.

Density is low and the hierarchy is blunt. Each screen has a topbar (home on the left, a Black Han Sans caption in the middle, a tool on the right), one stage in the middle, and a bottom row of big actions with the orange primary furthest right. Colour carries game meaning, not decoration: orange is "do this next", mint is "correct", yellow is "points", red is "warning". The one place the screen gets atmospheric is Home, where a slow orange/coral ShaderGradient bleeds in from two opposite corners over the navy; everywhere else is flat navy panels on navy ground.

The signature is the "정답!" stamp: a mint, double-ringed, inked circle rotated -12deg that drops in from 1.7x scale, presses to 0.92 and settles, with an ink ring that spreads and fades behind it.

**Key Characteristics:**
- Dark navy ground with tonal navy panels; cream text, never pure white.
- Black Han Sans for every caption, title, number and score; Pretendard for everything a person reads as a sentence or presses as a button label.
- One orange primary per screen, placed last in the action row.
- Semantic accents: mint = correct, yellow = score and highlight, red = warning, coral only inside the gradient and the equalizer.
- Fluid sizing by viewport height so 844x390 phones, 1024x768 / 1180x820 tablets and TVs all fit without scrolling.
- Motion is short and settles with a strong ease-out; reduced motion collapses everything to a 200ms fade.

## Colors

A night-time karaoke palette: deep navy layers lit by stage orange, with mint, yellow and red each owning one game meaning.

### Primary
- **Stage Orange** (stage-orange): the single next action on every screen (게임 시작하기, 정답확인, 부르기, N곡 시작, 다른 분류 하기), the active tutorial dot, the selected player count, category "N곡" meta, input focus border, selection highlight, caret and `accent-color`. Text on it is always On-Bright brown-black, never white.
- **Stage Orange Hi** (stage-orange-hi): hover state of the primary on fine pointers only.

### Secondary
- **Answer Mint** (answer-mint): correctness only. The 정답! stamp ring and lettering, verdict check icons, "played" marks on category cards, the singer icon, the saved-state indicator, ok chips.
- **Score Yellow** (score-yellow): points and highlighted information. Score numerals, the current question number, the first-place row tint, the reveal title, the 5초만 더! button, slice progress fill, catchphrase text, legends, the keyboard focus ring and toasts.

### Tertiary
- **Warning Red** (warning-red): wrong answers, destructive confirms, invalid fields and error icons.
- **Spotlight Coral** (spotlight-coral): atmosphere only. The second colour of the Home gradient and every third equalizer bar. Never a text or control colour.

### Neutral
- **Stage Navy** (stage-navy): the page ground, topbars, the portrait rotate notice and the browser theme colour.
- **Panel Navy** (panel-navy): first-level raised surfaces: modals, category cards, tutorial card, board rows, song items, the sing panel, the player cover.
- **Raised Navy** (raised-navy): second level: secondary buttons, buttons inside panels, verdict rows, reveal card.
- **Lit Navy** (lit-navy): hover for secondary surfaces, inactive dots, scrollbar thumb.
- **Well Ink** (well-ink): the recessed inside of text inputs, darker than the ground so fields read as wells.
- **Hairline / Hairline Strong** (hairline, hairline-strong): 1px panel and divider borders, using Mist at 16% and 32%.
- **Cream** (cream): all primary text and display type.
- **Mist** (mist): secondary text, ghost button labels, topbar meta, field labels and modal body copy.
- **On-Bright** (on-bright): text on every bright fill (orange, yellow, mint pills, red).

### Named Rules
**The One Orange Rule.** A screen has exactly one Stage Orange filled control at a time, and it is the action that moves the game forward. Secondary paths are Raised Navy; skips and escapes are ghost.

**The Colour-Means-Something Rule.** Mint only ever says "correct", yellow only ever says "points or highlight", red only ever says "warning". Do not borrow them for decoration.

**The Cream-Not-White Rule.** Text is Cream on navy and On-Bright on bright fills. Pure #fff does not appear.

## Typography

**Display Font:** Black Han Sans (with Pretendard Variable fallback), self-hosted via @fontsource, Korean and Latin subsets, weight 400 only.
**Body Font:** Pretendard Variable (with Apple SD Gothic Neo, Noto Sans KR, system-ui fallback), dynamic subset.

**Character:** A heavy, condensed broadcast-caption face for anything the room should read at a glance, against a clean, neutral Korean grotesque for instructions and button labels. Text uses `word-break: keep-all` so Korean words never split mid-word.

### Hierarchy
- **Display** (400, clamp(52px, min(13vw, 21vh), 168px), 0.98): the Home title only, with the yellow "이멤버 리멤버" line above it at clamp(30px, min(7vw, 10vh), 72px).
- **Headline** (400, clamp(30px, 6.4vh, 52px), 1.1): tutorial step titles, category names, the 정답! stamp name (up to 72px), winner line, reveal title. Oversized numerals (tutorial step number up to 240px, stamp lettering up to 120px) are the same face.
- **Title** (400, clamp(22px–36px), 1–1.15): topbar captions, modal titles, cover labels such as "듣는 중".
- **Score** (400, 24–34px, tabular): ranks, scores and counts on boards, set in Black Han Sans with tabular numerals; the "점" unit drops to Pretendard 15px Mist.
- **Body** (500–600, 17px, 1.5): default text; modal body 17px/1.55 in Mist. Tutorial body steps up to clamp(19px, 3.6vh, 28px) at 600 with a 34ch measure.
- **Label** (700, 18px; 16px on small buttons, up to 26px on XL): every button label, in Pretendard, never in the display face (count and number keys excepted).
- **Caption** (600–700, 13–15px): chips, slice labels, field labels, admin hints. 14px is the floor for anything students might read.

### Named Rules
**The Caption Face Rule.** Black Han Sans is for captions, names, titles and numbers. Sentences and button labels are Pretendard. Never set a paragraph in the display face.

**The Tabular Score Rule.** Every number that changes during play (question count, scores, ranks, timer slices, steppers) uses tabular numerals so the board does not jitter.

## Layout

Every screen is a fixed 100dvh flex column with `overflow: hidden` on the body: a topbar (clamp(52px, 8vh, 68px), three-column grid of home / centred caption / tool), a flexible stage that takes the remaining height, and a bottom action row separated by a 1px hairline. Only inner lists (names, admin category and song lists, boards) scroll.

Spacing is two fluid tokens, `pad` clamp(12px, 2.4vh, 24px) for screen edges and `gap` clamp(8px, 1.6vh, 16px) between blocks, plus fixed 8 / 10 / 14px steps inside components. Heights are tied to viewport height (vh) because the limiting dimension on landscape devices is height.

Action rows read left to right from escape to commit: ghost escapes on the left (정답 공개하고 넘어가기, 유튜브에서 보기), then secondary, then yellow, then the orange primary on the far right. Home and Results centre their actions instead.

Responsive behaviour is by height, not width: at `max-height: 560px` (landscape phones, about 844x390) the tokens shrink (topbar 50px, buttons 48/50/54px, pad 10px, gap 8px), labels drop to 16px and the admin tip hides. Width breakpoints at 900px and 720px only tighten labels and stack the admin password form. Portrait phones under 760px wide get a full-screen "가로로 돌려 주세요" notice instead of a layout. Safe-area insets pad the sides and the bottom row.

## Elevation & Depth

Depth is tonal first: ground, Panel Navy, Raised Navy and Lit Navy step up in lightness, and every raised surface carries a 1px hairline border. Shadows are reserved for two jobs: a soft coloured glow under bright action buttons, and a large dark drop under things that float above the page (modals, the preview player, toasts). Overlays dim the page with a navy scrim rather than blur.

### Shadow Vocabulary
- **Orange glow** (`box-shadow: 0 8px 20px -10px rgba(255, 122, 61, 0.7)`): under the primary button only.
- **Yellow glow** (`box-shadow: 0 8px 20px -10px rgba(255, 210, 63, 0.6)`): under the yellow button only.
- **Float** (`box-shadow: 0 24px 64px -20px rgba(0, 0, 0, 0.7)`): modals. The preview player uses `0 20px 48px -16px rgba(0,0,0,0.6)` and toasts `0 14px 32px -12px rgba(0,0,0,0.6)`.
- **Scrim** (`rgba(8, 14, 26, 0.78)`, stamp layer 0.84): behind modals and the stamp.

### Named Rules
**The Flat Panel Rule.** Panels, cards and rows never cast shadows. They separate by tone and hairline. Shadows belong to bright buttons and floating layers only.

## Shapes

Soft, rounded rectangles throughout, scaled with size: 10px slices, 12px fields and icon buttons, 14px buttons and board rows, 16px large buttons and song items, 18px XL buttons and count keys, 22px player frame and sing panel, 24px modals, tutorial card and category cards. Chips, pills, toasts and the tap hint are full capsules (999px). Equalizer bars are 6px-rounded columns. The only circle is the stamp, and the only rotated element is the stamp at -12deg.

Borders are 1px hairlines (Mist at 16% or 32%); selected states swap the hairline for a coloured 1px border (orange for selection, yellow for the current slice, red for invalid). The stamp alone uses thick strokes: an outer ring of clamp(8px, 1.6vh, 14px) plus a 3px inner ring.

## Components

### Buttons
Big, warm and blunt: a press scales to 0.97 over 160ms with the strong ease-out; hovers only exist on fine pointers.
- **Shape:** rounded rectangle (14px; 16px large; 18px extra large), heights 52 / clamp(52–64px) / clamp(56–76px), minimum 48px everywhere.
- **Primary:** Stage Orange with On-Bright label, orange glow beneath, lucide icon at 20–24px leading the label.
- **Secondary:** Raised Navy with a hairline border, Cream label; on Home it sits on Panel Navy with a cream 28% border to hold against the gradient.
- **Yellow:** Score Yellow with On-Bright label and yellow glow, for "more of the clip" style boosts (5초만 더!).
- **Ghost:** transparent, Mist label, fills Raised Navy on hover. Used for 처음으로, skips and cancels.
- **Danger / Danger ghost:** Warning Red fill for destructive confirms; red text with a 40% red border for destructive entry points.
- **Disabled:** 40% opacity, not-allowed cursor.
- **Focus:** global 3px Score Yellow outline with a 3px offset.

### Chips and Pills
- **Chips** (13px, 700, capsule, 3px 10px): tinted 14% fills of mint (ok), mist (soft) or red (missing) with matching text, used for song status in admin.
- **Pills** (800, capsule, 4px 12px): solid mint or yellow with On-Bright text for point values (+3, +2, +1).

### Cards / Containers
- **Corner Style:** 24px for modals, tutorial card and category cards; 22px for the player frame and sing panel; 14–16px for list rows.
- **Background:** Panel Navy; nested items in Raised Navy.
- **Shadow Strategy:** none (Flat Panel Rule); modals float with the Float shadow.
- **Border:** 1px hairline; playable category cards get a 50% orange border.
- **Internal Padding:** 20px on cards, clamp(18px, 3.6vh, 28px) on modals, fluid clamp padding on the tutorial card.

### Inputs / Fields
- **Style:** a recessed Well Ink fill, 1px hairline-strong border, 12px radius, 48px minimum (60px large), 17px/600 text, orange caret.
- **Focus:** border turns Stage Orange and the fill darkens slightly; no outline ring.
- **Error:** border turns Warning Red, message below in a lighter red at 14px/600; the admin password field also shakes.

### Navigation
- **Topbar:** stage-navy bar with a bottom hairline; left ghost 처음으로 button with a house icon, centred Black Han Sans caption plus a Mist meta or the "3 / 10" count with the current number in yellow, right-hand tool (점수판 with a trophy).
- **Tutorial dots:** 12px circles in Lit Navy inside 32x48 hit areas; the current one is orange and scaled 1.35.

### Scoreboard
Rows of Panel Navy with hairline borders: rank in Black Han Sans Mist, name in Pretendard 700, score in Black Han Sans yellow with a small Mist "점". First place gets a 14% yellow tint, a 60% yellow border, a yellow crown and a larger score. The same rows serve the in-game scoreboard modal and the Results screen.

### Covered Player and Equalizer
The YouTube player is always covered by a Panel Navy surface with soft Raised/Lit Navy radial glows, so the answer never shows. Inside, nine rounded bars in orange, yellow and coral bounce from the bottom at staggered tempos while the clip plays, over a Black Han Sans state label. Below the frame, the 5-second slice strip fills left to right in yellow, with the current slice outlined in yellow.

### The 정답! Stamp (signature)
A full-screen dimmed layer centres a mint double-ring circle (clamp(180px, 52vh, 380px)) with "정답!" in Black Han Sans, rotated -12deg. It lands in 520ms: from 1.7x and -4deg, accelerating in, overshooting to 0.92, then settling to 1 with the strong ease-out; a 4px mint ink ring spreads to 1.28x and fades. The winner's name, the yellow answer line and the orange next action rise in beside it 300ms later. Under reduced motion the stamp simply fades and the ink ring is removed.

### Home Gradient
A static CSS radial gradient (orange bottom-left, coral top-right, orange bottom-centre over navy) always sits underneath; a ShaderGradient plane (orange / coral / navy, very slow, no grain) fades in on top only when WebGL is available, the page is visible and motion is allowed, masked to the two corners so the centre stays navy, under a navy scrim that keeps the title readable.

## Do's and Don'ts

### Do:
- **Do** give each screen one Stage Orange action and place it last (rightmost) in the action row.
- **Do** keep text Cream on navy and On-Bright (#1a0e05) on orange, yellow, mint and red fills.
- **Do** set captions, names, titles and all scores in Black Han Sans, and button labels and sentences in Pretendard.
- **Do** use tabular numerals for every number that changes during play.
- **Do** size type and controls with vh-based clamps and keep every control at least 48px tall.
- **Do** separate surfaces by navy tone plus a 1px hairline; reserve shadows for bright buttons and floating layers.
- **Do** use lucide-react line icons at 16–24px (up to 48px for hero states) beside labels.
- **Do** collapse animation to a 200ms fade under prefers-reduced-motion and show the static gradient on Home.

### Don't:
- **Don't** use purple anywhere in the palette (a brand commitment).
- **Don't** use mint, yellow or red as decoration; each one carries a single game meaning.
- **Don't** add emoji beyond the 🎵 in the title; icons are lucide-react.
- **Don't** put shadows on panels, cards or list rows.
- **Don't** show the YouTube video while a clip is being guessed; the cover is always on.
- **Don't** let the page body scroll; only inner lists may.
- **Don't** reuse the stamp's rotation, circle or ink-ring motion for anything except a correct answer.
