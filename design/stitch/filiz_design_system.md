---
name: "Filiz — Botanical Editorial Design System"
description: "Warm, organic, editorial botanical design system for Filiz, a Turkish houseplant brand tailored for first-time plant owners."
---

## Overview

Filiz embodies a calm, organic, editorial botanical aesthetic built to make first-time plant ownership feel approachable, unhurried, and joyful. Rather than a cold e-commerce catalog or a corporate nursery, the interface reads like an independent botanical journal: warm cream paper surfaces, deep forest green typography, sun-baked terracotta accents, and soft sage resting zones.

The target audience is urban, Turkish-speaking beginners bringing their first living plant into an apartment. Every visual decision—from generous whitespace and soft 20–24px rounded cards to natural-light interior photography—reinforces warmth, clarity, and low-stress care. Light mode only.

## Colors

The palette is anchored by four brand colors: **Warm Cream** (`#FAF7F0`) as the primary page canvas, **Deep Forest Green** (`#1F3D2B`) for primary actions and high-contrast typography, **Terracotta** (`#D96C47`) as a sun-baked clay accent, and **Soft Sage** (`#DCE5D5`) for calm feature highlights and quiz zones.

- **Primary (`#1F3D2B`):** Deep forest green used for primary buttons, headings, and brand wordmarks. Paired with crisp white (`#FFFFFF`) for high contrast.
- **Terracotta (`#D96C47`):** Warm clay accent used for highlights, active filter indicators, and decorative warmth. Paired with deep espresso (`#1C1C18`) when carrying text.
- **Soft Sage (`#DCE5D5`):** Muted botanical green used for the plant-finder quiz section, trust pills, and gentle surface contrast.
- **Warm Cream (`#FAF7F0`):** Paper-like neutral ground that eliminates harsh digital glare.

```yaml
colors:
  primary: "#1F3D2B"
  on-primary: "#FFFFFF"
  primary-hover: "#2F4D3A"
  primary-container: "#DCE5D5"
  on-primary-container: "#161E14"
  terracotta: "#D96C47"
  on-terracotta: "#1C1C18"
  terracotta-soft: "#FFEDE8"
  on-terracotta-soft: "#390B00"
  soft-sage: "#DCE5D5"
  on-soft-sage: "#1F3D2B"
  surface: "#FAF7F0"
  on-surface: "#1C1C18"
  on-surface-variant: "#474742"
  surface-container-low: "#F3F0EA"
  surface-container: "#FFFFFF"
  surface-container-high: "#E5E2DB"
  outline: "#787772"
  outline-variant: "#E5E2DB"
  success: "#2F4D3A"
  on-success: "#FFFFFF"
  warning: "#9F4120"
  on-warning: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
```

## Typography

Filiz pairs **Fraunces** (an expressive, soft-serif editorial typeface) for display and section headings with **Manrope** (a clean, humanist geometric sans-serif) for navigation, body copy, prices, and form controls. All numeric values such as prices (`₺649`) and statistics use `tabular-nums` for crisp alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Fraunces"
    fontSize: 56px
    fontWeight: 500
    lineHeight: 62px
    letterSpacing: -1.1px
  display-lg-mobile:
    fontFamily: "Fraunces"
    fontSize: 32px
    fontWeight: 500
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Fraunces"
    fontSize: 40px
    fontWeight: 500
    lineHeight: 48px
    letterSpacing: -0.6px
  headline-lg-mobile:
    fontFamily: "Fraunces"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Fraunces"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 36px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Fraunces"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

The layout is desktop-first (`1440px` target canvas with a `1280px` max-width inner container) and collapses gracefully to single-column stacks on tablet and mobile viewports. Generous vertical breathing room separates editorial sections without heavy horizontal dividers.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 88px
  page-margin: 48px
```

## Elevation & Depth

Hierarchy is established primarily through warm tonal contrast (`#FAF7F0` cream ground, `#FFFFFF` elevated cards, `#DCE5D5` soft sage zones) and subtle 1px hairline borders (`#E5E2DB`). Cards use extra-diffused, low-opacity warm shadows rather than harsh drop shadows. A subtle paper grain texture overlay reinforces the tactile botanical print feel. No backdrop blur or glassmorphism on cards; the sticky header uses a solid warm cream surface with a subtle bottom hairline.

## Shapes

Organic, welcoming curvature defines every interactive and containment surface. Cards use `20px` to `24px` corners, buttons and filter chips use full pill radii (`9999px`), and form inputs use `16px` rounded corners.

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  md: 20px
  lg: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is unhurried and organic, like leaves settling in a breeze. Interactive hover states (pill buttons, plant cards, filter chips) respond smoothly over `200ms` with subtle color shifts and gentle upward lift (`-2px`) on cards. No looping animations or distracting bounces.

```yaml
motion:
  state-change:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  card-hover:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

All copy is written in warm, natural, everyday Turkish—never stiff, translated, or corporate.

- **Tone of voice:** Friendly, reassuring, and plain-spoken. Speaks directly to the reader using informal singular ("sen" / "evine", "senin için") to feel like a knowledgeable friend helping you pick your first plant.
- **Capitalisation:** Sentence case across headings, buttons, and navigation links (e.g., "İlk bitkinle başla, yeşili evine taşı.", "Koleksiyonu Keşfet").
- **Terminology:** Plants are referred to as living companions ("dost", "bitki") and acquiring one as adoption ("sahiplenme"). Prices always use the Turkish Lira prefix (`₺649`).
- **Button labels:** Clear, action-oriented Turkish verb phrases ("Bitki Seç", "Koleksiyonu Keşfet", "Testi Başlat", "Talebi Gönder").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
