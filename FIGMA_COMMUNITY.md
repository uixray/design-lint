# Figma Community — Publication Content

> This file contains prepared text for the Figma Community plugin listing.
> Copy-paste into the submission form at https://www.figma.com/plugin-management

---

## Plugin Name

Design Lint

## Short Description (120 chars)

Audit your designs for typography, color, effect, and override inconsistencies. Find unlinked styles and fix them in bulk.

## Category

Design / Utilities

## Tags

`lint`, `audit`, `design-system`, `typography`, `colors`, `styles`, `variables`, `overrides`, `consistency`, `quality`

---

## Full Description

Design Lint scans your Figma file and surfaces design inconsistencies so you can enforce your design system.

### Typography Audit

Scans all text layers and groups them by font family, style, size, and line height. Instantly see which text layers are not bound to text styles and fix them with one click. Replace fonts across your entire selection in bulk.

### Color Audit

Finds every fill and stroke color across your selection, page, or document. Groups by hex value and shows which colors are hardcoded versus bound to variables or styles. Bind unlinked colors to your design system variables or paint styles from a searchable picker.

### Effect Audit

Detects drop shadows, inner shadows, and blurs that are not linked to effect styles. Bind them to your team's effect styles with one click.

### Override Detection

Scans component instances and compares them against their main components. Finds fill, stroke, effect, text style, and image overrides. Reset unwanted overrides selectively without affecting text content or intentional customizations.

### How to Use

1. Open Design Lint from the Plugins menu
2. Choose a scope: Selection, Page, or Document
3. Pick a tab: Typography, Colors, Effects, or Overrides
4. Click **Scan**
5. Expand result groups to see individual nodes
6. Click any node to navigate to it on canvas
7. Select items with checkboxes and use action buttons to bind styles, replace fonts, or reset overrides
8. Export results as Markdown or JSON via the clipboard

### Key Capabilities

- Non-blocking scans with progress bar and cancel support
- Works on selections of any size, full pages, or entire documents
- Option to include hidden layers and content inside component instances
- Searchable style/variable picker for quick binding
- Per-item and bulk selection with checkboxes
- Quick-launch menu commands for each scan type
- Settings persist across sessions
- Adapts to Figma's light and dark theme

### Built for Teams

Design Lint helps design teams maintain consistency by catching:
- Hardcoded colors that should use design tokens
- Text layers detached from text styles
- Effects applied without effect styles
- Unintended overrides in component instances

---

## Before Submission Checklist

- [ ] Obtain real plugin ID from https://www.figma.com/plugin-management
- [ ] Replace placeholder ID `"0000000000000000022"` in `manifest.json`
- [ ] Create plugin cover image (1920x960)
- [ ] Create plugin icon (128x128)
- [ ] Prepare 3-5 screenshots showing key features:
  - Screenshot 1: Typography scan results with grouped text styles
  - Screenshot 2: Color audit showing hex groupings and variable binding
  - Screenshot 3: Style Picker modal with search
  - Screenshot 4: Override detection results
  - Screenshot 5: Scan progress bar on large document
- [ ] Test all features one more time in Figma desktop
- [ ] Submit for review
