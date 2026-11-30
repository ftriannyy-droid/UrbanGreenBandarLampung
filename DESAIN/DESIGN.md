---
name: UrbanGreen Civic RTH
colors:
  surface: '#f7f9ff'
  surface-dim: '#d1dbe8'
  surface-bright: '#f7f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#edf4ff'
  surface-container: '#e4effd'
  surface-container-high: '#dfe9f7'
  surface-container-highest: '#d9e3f1'
  on-surface: '#121d26'
  on-surface-variant: '#40493d'
  inverse-surface: '#27313c'
  inverse-on-surface: '#e8f2ff'
  outline: '#707a6c'
  outline-variant: '#bfcaba'
  surface-tint: '#1b6d24'
  primary: '#0d631b'
  on-primary: '#ffffff'
  primary-container: '#2e7d32'
  on-primary-container: '#cbffc2'
  inverse-primary: '#88d982'
  secondary: '#835400'
  on-secondary: '#ffffff'
  secondary-container: '#fcab28'
  on-secondary-container: '#694300'
  tertiary: '#00569f'
  on-tertiary: '#ffffff'
  tertiary-container: '#006eca'
  on-tertiary-container: '#ebf1ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#a3f69c'
  primary-fixed-dim: '#88d982'
  on-primary-fixed: '#002204'
  on-primary-fixed-variant: '#005312'
  secondary-fixed: '#ffddb5'
  secondary-fixed-dim: '#ffb957'
  on-secondary-fixed: '#2a1800'
  on-secondary-fixed-variant: '#643f00'
  tertiary-fixed: '#d4e3ff'
  tertiary-fixed-dim: '#a5c8ff'
  on-tertiary-fixed: '#001c3a'
  on-tertiary-fixed-variant: '#004786'
  background: '#f7f9ff'
  on-background: '#121d26'
  surface-variant: '#d9e3f1'
typography:
  headline-lg:
    fontFamily: Poppins
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
  headline-lg-mobile:
    fontFamily: Poppins
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
  headline-md:
    fontFamily: Poppins
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Poppins
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system supports UrbanGreen, a civic-tech platform for mapping and reporting Green Open Spaces (Ruang Terbuka Hijau / RTH) in Bandar Lampung, Indonesia. The target audience includes local residents, community volunteers, and municipal park officers who need a reliable, approachable tool to inspect park conditions and submit field reports.

The aesthetic combines **Corporate / Modern** clarity with **Minimalism** and nature-inspired warmth. Generous whitespace, crisp 1px borders, and soft rounded corners create a trustworthy, friendly, and uncluttered experience. All interface copy, labels, and status indicators are written in clear, natural Indonesian.

## Colors

The palette is anchored in a light mode (`#FFFFFF` primary surface and `#F5F7F5` secondary canvas) to maximize legibility outdoors on mobile devices.

- **Primary (`#2E7D32`)**: Represents healthy green spaces, primary actions, and active navigation states. Hover states deepen to `#1B5E20`, while `#E8F5E9` serves as a soft tint for active badges, selected list items, and callout backgrounds.
- **Secondary (`#F9A825`)**: Used for moderate condition statuses (*Sedang*) and in-progress reports (*Diproses*).
- **Tertiary / Info (`#1976D2`)**: Reserved for verified reports (*Terverifikasi*) and informational banners.
- **Semantic Alert (`#C00000`)**: Used sparingly for critical alerts, damaged park conditions (*Rusak*), and destructive actions.
- **Neutrals**: Primary text uses `#1F2933`, muted/secondary text uses `#5F6B76`, and structural dividers/borders use `#E0E6E0`.

## Typography

**Poppins** (SemiBold, 600) is used for all headings (`H1` 32/40, `H2` 24/32, `H3` 20/28) to establish a friendly, modern civic identity. **Inter** (Regular 400 and Medium 500) handles body copy (`16/24`), secondary text (`14/20`), and captions (`12/16`) for high legibility across map overlays, data tables, and forms.

On mobile viewports, `headline-lg` scales down to `26px/34px` to prevent awkward line wrapping on smaller screens.

## Layout & Spacing

The layout uses a **12-column fixed-max-width grid** (`max-width: 1200px`) on desktop with `24px` (`1.5rem`) gutters and outer margins, built on an **8px spacing grid**.

- **Desktop (>= 1024px)**: 12 columns, `1200px` max-width container, `24px` gutters. Map views may use a split-pane layout (e.g., 4-column list sidebar + 8-column interactive map).
- **Tablet (640px – 1023px)**: 8 columns with `16px` gutters and `24px` margins.
- **Mobile (< 640px)**: 4 columns with `16px` gutters and `16px` margins; split-pane map views stack vertically or use a bottom sheet.

## Elevation & Depth

Hierarchy is achieved through a combination of **low-contrast outlines** (`1px solid #E0E6E0`) and **ambient shadows** (`0 2px 8px rgba(0, 0, 0, 0.06)`).

- **Flat / Base**: Page backgrounds (`#F5F7F5`) and inline list items sit flat with `#E0E6E0` borders.
- **Raised Cards & Map Overlays**: Cards, floating map controls, and dropdowns use `#FFFFFF` surfaces with the soft ambient shadow (`0 2px 8px rgba(0, 0, 0, 0.06)`) and a subtle `1px solid #E0E6E0` border for crisp separation.

## Shapes

The shape language is **Rounded** (`roundedness: 2`), balancing approachability with civic structure.

- **Cards & Modals**: `12px` border radius.
- **Inputs, Buttons & Form Controls**: `8px` border radius.
- **Status Badges & Filter Chips**: Pill-shaped (`9999px`) or `8px` roundedness to clearly distinguish interactive tags from primary containers.

## Components

- **Buttons**: `8px` radius, `14px` Medium Inter text. Primary buttons use `#2E7D32` fill with `#FFFFFF` text (`#1B5E20` on hover). Secondary buttons use `#FFFFFF` fill with `#2E7D32` text and `#E0E6E0` border. Destructive actions use `#C00000`.
- **Chips & Status Badges**: Used for RTH condition (*Baik* in `#E8F5E9` / `#2E7D32`, *Sedang* in `#FFF8E1` / `#F9A825`, *Rusak* in `#FFEBEE` / `#C00000`, *Terverifikasi* in `#E3F2FD` / `#1976D2`).
- **Input Fields**: `8px` radius, `1px solid #E0E6E0` border, `#FFFFFF` background, `16px` Inter text. Focus states highlight with `#2E7D32` border.
- **Cards**: `12px` radius, `#FFFFFF` background, `1px solid #E0E6E0` border, `0 2px 8px rgba(0,0,0,0.06)` shadow, and `16px`–`24px` internal padding.
- **Lists**: Clean rows separated by `1px solid #E0E6E0` dividers, with `12px`–`16px` vertical padding and `#E8F5E9` background tint on hover or selection.
- **Checkboxes & Radio Buttons**: `4px` radius for checkboxes, circular for radios, using `#2E7D32` when checked and `#E0E6E0` borders when unchecked.
- **Map Pins & Report Drawers**: Custom pins color-coded by RTH status (*Baik*, *Sedang*, *Rusak*) paired with a `12px`-radius summary card or mobile bottom sheet.