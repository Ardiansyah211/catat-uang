---
name: Catat Uang
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#404944'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#707973'
  outline-variant: '#bfc9c2'
  surface-tint: '#2d6951'
  primary: '#003625'
  on-primary: '#ffffff'
  primary-container: '#0b4e38'
  on-primary-container: '#81bea2'
  inverse-primary: '#96d3b6'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#64000f'
  on-tertiary: '#ffffff'
  tertiary-container: '#841b22'
  on-tertiary-container: '#ff9391'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#b1f0d1'
  primary-fixed-dim: '#96d3b6'
  on-primary-fixed: '#002115'
  on-primary-fixed-variant: '#0f513a'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdad8'
  tertiary-fixed-dim: '#ffb3b0'
  on-tertiary-fixed: '#410006'
  on-tertiary-fixed-variant: '#881d24'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '800'
    lineHeight: 36px
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 30px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '500'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 10px
    fontWeight: '700'
    lineHeight: 14px
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.25rem
  space-xl: 1.75rem
---

## Brand & Style

The design system is crafted for an offline-first, intuitive personal finance tracker designed to foster calm, mindful financial habits. The core philosophy centers on transparency, tactile simplicity, and approachable precision. Finance should feel rewarding and transparent rather than overwhelming or bureaucratic.

The design movement embodies Modern Soft-Clean Minimalism:
- Generous breathing room with crisp typographic hierarchy.
- Calm, refreshing natural emerald surfaces paired with soft white canvas containers.
- Curvilinear, comfortable forms (predominantly rounded-2xl to pill treatments) that reduce cognitive friction.
- Tactile, subtle ambient elevations without harsh visual noise.
- Direct, friendly, and non-judgmental tone with rapid micro-interactions suitable for fast offline logging.

## Colors

The palette leverages deep forest greens to ground security and trust, paired with luminous mint emeralds for positive momentum, gains, and key touchpoints. Warm pastel accents highlight expenses without evoking punitive anxiety.

### Core Roles
- **Primary (`#0B4E38`)**: Deep Forest Emerald. Anchor role used for hero balance cards, primary active buttons, key headings, and active bottom navigation anchors.
- **Secondary (`#10B981`)**: Vivid Mint Emerald. Used for positive trends, progress tracks, active indicators, and category highlights.
- **Tertiary (`#F87171`)**: Soft Coral/Expense Pink-Red. Accompanied by `#FEE2E2` tint for debit transactions, negative delta indicators, and warning badges.
- **Neutral (`#0F172A`)**: Slate Navy 900. High-contrast, sharp typography anchor for body, monetary figures, and crisp icons.

### Surface Tones
- **Canvas Base**: `#F8FAFC` (Slate 50) soft cool off-white background that prevents glare.
- **Surface Elevation**: `#FFFFFF` pure white for primary cards, balance sheets, and modal bottoms.
- **Muted Borders**: `#E2E8F0` for hairline dividers and inactive component boundaries.
- **Muted Text / Neutral Variant**: `#64748B` (Slate 500) for transaction timestamps, metadata, and category labels.

## Typography

The design system utilizes **Plus Jakarta Sans** across all roles to ensure geometric balance, open apertures, and an optimistic, friendly appearance essential for personal finance legibility.

### Hierarchy & Usage
- **Monetary Totals & Key Numbers**: Rendered in `headline-xl` or `headline-lg` with `fontWeight: 700` or `800`. Numerals must align uniformly with tabular spacing features enabled (`tnum`).
- **Section Headers & Card Titles**: Rendered in `headline-md` and `headline-sm` with tight line heights to maintain cohesion with surrounding modules.
- **Transaction Lists & Detail Content**: Handled by `body-lg` for merchant names and transaction entries, and `body-sm` in slate grey for category tags and timestamps.
- **Badges, Filter Tabs, and Metrics**: Employs `label-md` and `label-sm` with bold weight (`600` or `700`) to guarantee legibility inside pill capsules.

## Layout & Spacing

A fluid vertical column model structured around an 8pt mathematical rhythm, prioritizing mobile safe areas and single-handed thumb reachability:
- **Mobile Canvas Margins**: `1.25rem` (20px) horizontal outer margin, keeping card arrays and balance blocks clear of bezel distortion.
- **Section Spacing**: `space-xl` (28px) between major functional zones (e.g., between Hero Balance and Quick Action Tiles; between Quick Actions and Recent Transactions).
- **Component Padding**: Standard card internal padding is `space-lg` (20px) to give numbers room to breathe; compact list rows utilize `space-md` (16px) vertical spacing.
- **Gutter Rhythm**: `gutter` (16px) separating multi-column grids such as the 4-column quick actions or 2-column breakdown summaries.

## Elevation & Depth

Visual hierarchy combines stacked tonal surfaces with soft ambient drop shadows tinted with subtle forest undertones rather than stark grey alpha layers.

- **Level 0 (Flat Canvas)**: `#F8FAFC` flat surface.
- **Level 1 (Card & Modular Surfaces)**: `#FFFFFF` containers with ambient drop shadow: `0 6px 20px -4px rgba(15, 23, 42, 0.05)`. Crisp hairline borders (`1px solid #F1F5F9`) can accompany cards to ensure definition on low-brightness displays.
- **Level 2 (Hero Accent Cards & Floats)**: Deep forest gradients (`linear-gradient(145deg, #0B4E38 0%, #063525 100%)`) or floating modal bars with ambient cast: `0 12px 28px -6px rgba(11, 78, 56, 0.25)`.
- **Level 3 (Sticky Nav & Bottom Action Bar)**: `#FFFFFF` with upper edge ambient blur: `0 -4px 18px rgba(15, 23, 42, 0.04)`.

## Shapes

The design system embraces high-curvature, friendly organic shapes:
- **Primary Hero & Overview Containers**: `rounded-3xl` (24px to 28px) for primary balance modules and analytics cards.
- **Cards & Category Tiles**: `rounded-2xl` (16px to 20px) providing approachable softness.
- **Action Buttons & Micro Badges**: Fully pill-shaped (`rounded-full`, 9999px) for search bars, action buttons, progress bars, and status capsules.
- **Category Icon Avatars**: Soft squircles or rounded circles (`rounded-2xl` / `rounded-full`) that cradle category vectors seamlessly.

## Components

### Buttons & Interactive CTAs
- **Primary CTA**: Pill-shaped (`rounded-full`), deep forest green `#0B4E38` background, white text (`label-lg`), with generous horizontal padding (24px) and height of 52px. Hover/pressed states deepen to `#063525`.
- **Secondary / Action Pills**: Soft mint tinted background (`rgba(16, 185, 129, 0.12)`), `#0B4E38` or `#10B981` typography.
- **Floating Quick Actions**: Square-rounded (16px) or circular buttons with subtle tinted backgrounds (e.g. mint `#ECFDF5`, pale emerald) with vibrant green or dark forest icons.

### Transaction Row Lists
- **Structure**: Horizontal flex row with full width, clean separation without thick borders (separated by `space-sm` gap or transparent dividers).
- **Icon Pod**: 44x44px rounded-2xl container tinted to the category theme (e.g., coral for dining, blue for transit, emerald for income) housing an 18-20px simplified icon.
- **Typography Layout**: Title in `body-lg` bold, timestamp/category subtext in `body-sm` muted slate.
- **Monetary Indication**: Bold right-aligned figures; positive inflows displayed with `+` in `#10B981`, outflows with `-` in `#0F172A`.

### Filter Chips & Segments
- **Tab Segments**: Contained inside an off-white background cradle (`#F1F5F9`) with full-pill geometry.
- **Active State**: Inset pill background in `#0B4E38` (or pure white depending on card level) with bold contrasting text. Inactive tabs inherit muted slate `#64748B`.

### Hero Balance Card
- Rich emerald linear gradient (`#0B4E38` to `#063525`), containing white monetary figures, small icon eye toggles for privacy, and subtle glowing decorative overlays or organic geometric curves. Sub-metrics feature mint pill badges (`+8.2% this month`).

### Progress Bars & Budget Meters
- Track: 8px to 10px height, full pill radius, track filled with `#E2E8F0`.
- Indicator: Dynamic gradient fill (`#10B981` transitioning to primary green) with rounded caps; turns to coral `#F87171` when approaching limit thresholds.