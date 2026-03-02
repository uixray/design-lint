# Design Lint

Modular design file auditor for Figma. Scan your designs for typography inconsistencies, unlinked colors, detached effects, and component override drift.

## Features

### Typography Audit
Find all text layers, group by font family / style / size / line height. Identify layers not bound to text styles. Replace fonts across selection in bulk.

### Color Audit
Detect hardcoded fill and stroke colors not bound to variables or styles. Group by hex value. Bind to color variables or paint styles with a searchable picker.

### Effect Audit
Find drop shadows, inner shadows, and blurs not linked to effect styles. Bind them to your team's effect styles in one click.

### Override Detection
Scan component instances and compare against their main components. Find fill, stroke, effect, text style, and image overrides. Reset unwanted overrides selectively.

### General
- **Scope control** — scan selection, current page, or entire document
- **Non-blocking** — chunked DFS traversal with progress bar; cancel anytime
- **Bulk actions** — per-item checkboxes and select-all for batch operations
- **Export** — copy scan results as Markdown or JSON to clipboard
- **Persistent settings** — preferences saved via `figma.clientStorage`
- **Quick-launch** — menu commands for each scan mode

## Architecture

```
src/
  code.ts                  Figma sandbox entry point, message dispatcher
  messages.ts              Type-safe message protocol (UI <-> Sandbox)
  types.ts                 Shared interfaces: issues, results, settings
  constants.ts             Configuration constants
  storage.ts               Persistent settings via figma.clientStorage

  scanner/
    orchestrator.ts        Scanner registry & scan lifecycle
    traverse.ts            Chunked DFS node collection with yield
    typography.ts          Typography scanner
    colors.ts              Color scanner (fills, strokes, variables)
    effects.ts             Effect scanner
    overrides.ts           Override scanner (async instance comparison)

  actions/
    bind-style.ts          Bind text / color / effect styles
    bind-variable.ts       Bind color variables
    replace-font.ts        Font replacement (mixed-font safe)
    replace-value.ts       Color replacement (immutable paint copy)
    reset-overrides.ts     Selective override reset via index-path matching
    export-report.ts       Report generation helpers

  ui/
    index.tsx              Preact mount point
    App.tsx                Main UI: tabs, results, picker wiring
    styles.css             All styles (inlined at build time)
    index.html             HTML template with CSS/JS placeholders
    components/
      ScanControls.tsx     Scope & option controls
      ProgressBar.tsx      Scan progress indicator
      ResultGroup.tsx      Collapsible result group with checkboxes
      StylePicker.tsx      Modal picker for styles and variables
    hooks/
      useMessages.ts       Message listener & sender hooks
      useScanState.ts      Central UI state management

  utils/
    color-distance.ts      Delta E CIE76 color distance algorithm
    font-utils.ts          Font weight normalization, style matching
    node-meta.ts           Node metadata extraction
    visibility.ts          Visibility & instance detection helpers
```

## Development

### Prerequisites

- Node.js 18+
- Figma desktop app

### Setup

```bash
git clone https://github.com/UIXRay/design-lint.git
cd design-lint
npm install
npm run build
```

### Load in Figma

1. Open Figma desktop
2. Go to **Plugins** > **Development** > **Import plugin from manifest...**
3. Select `manifest.json` from this repo
4. The plugin appears under **Plugins** > **Development** > **Design Lint**

### Watch Mode

```bash
npm run watch
```

Rebuilds automatically on file changes. Reload the plugin in Figma to see updates.

### Stack

| Layer | Technology |
|-------|-----------|
| UI framework | Preact 10 |
| Language | TypeScript 5.5 |
| Bundler | esbuild 0.21 |
| Figma API | @figma/plugin-typings 1.100 |

### Build Output

| File | Size | Description |
|------|------|-------------|
| `dist/code.js` | ~22 KB | Figma sandbox bundle (IIFE) |
| `dist/ui.html` | ~41 KB | UI with inlined CSS + JS |

## Known Issues

See [IMPROVEMENTS.md](IMPROVEMENTS.md) for the full list of known issues and planned improvements.

## License

[MIT](LICENSE)
