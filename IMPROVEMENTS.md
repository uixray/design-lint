# Design Lint — Improvement Tracker

## Critical: Must Fix Before Figma Community Submission

### 1. Placeholder Plugin ID
- **File**: `manifest.json:3`
- **Issue**: ID is `"0000000000000000022"` (placeholder)
- **Fix**: Go to https://www.figma.com/plugin-management → Create new plugin → Copy generated ID → Replace in manifest.json
- **Impact**: Plugin cannot be published or installed without a valid ID

### 2. `replace-text-value` Not Implemented
- **File**: `src/code.ts` (message handler)
- **Issue**: `replace-text-value` message shows "not implemented" notification
- **Fix**: Create `src/actions/replace-text-value.ts` — load fonts, then set fontSize / lineHeight / letterSpacing / paragraphSpacing for target nodes
- **Message type**: `ReplaceTextValueMsg` is fully defined in `messages.ts` with fields: `field`, `value`, `unit`, `nodeIds`
- **Complexity**: Medium

### 3. Dead Code: `export-report.ts`
- **File**: `src/actions/export-report.ts`
- **Issue**: `generateJsonReport()` and `generateMarkdownReport()` (111 lines) are never imported or called. Export works client-side in `App.tsx` via clipboard copy. The `export-report` message case in `code.ts` is a dead stub.
- **Fix**: Remove `src/actions/export-report.ts`, remove `ExportReportMsg` from `messages.ts`, remove stub case from `code.ts`

### 4. Deprecated Clipboard API
- **File**: `src/ui/App.tsx` (export handler)
- **Issue**: Uses `document.execCommand('copy')` which is deprecated
- **Fix**: Try `navigator.clipboard.writeText(content)` first, fallback to current method inside try/catch. Show notification on success/failure.
```typescript
async function copyToClipboard(content: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(content);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = content;
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  }
}
```

### 5. Picker Race Condition
- **Files**: `src/ui/App.tsx`, `src/ui/hooks/useScanState.ts`
- **Issue**: Rapid clicks on multiple "Bind..." buttons overwrite `pendingPicker` ref. The last click wins, but picker opens with whichever library data arrives first (may not match the requested type).
- **Fix**: Add `pickerLoading: boolean` state. Set `true` on bind click, clear when library data arrives. Disable all bind buttons while `pickerLoading` is true.

### 6. Stale selectionRef on Re-scan
- **File**: `src/ui/App.tsx`
- **Issue**: `selectionRef` (Map of per-group selected node IDs) is never cleared when new scan results arrive. After re-scan, stale keys/node IDs may remain.
- **Fix**: Clear `selectionRef.current` when `typography-results`, `color-results`, `effect-results`, or `override-results` messages arrive.

---

## Quality Improvements (Post-Release)

### Error Handling
- **Silent error catching**: All scanners (traverse.ts, typography.ts, colors.ts, effects.ts, overrides.ts) and storage.ts have empty `catch {}` blocks. Add lightweight error counter and report count in scan-complete message. Consider dev-mode console logging.

### Accessibility
- **Missing a11y attributes**: No `role="dialog"` / `aria-modal="true"` on StylePicker overlay. No `aria-label` on interactive elements. No keyboard navigation (Escape to close, arrow keys in list). No focus trap in modal.
- **Fix**: Add ARIA attributes to StylePicker. Add `onKeyDown` for Escape. Add `tabIndex` management.

### UX Enhancements
- **No loading state for picker**: When user clicks "Bind to Style...", there's no visual feedback while library data loads. Add spinner or "Loading..." text between click and picker appearance.
- **Missing "Replace Color" button**: Colors tab has "Bind Variable..." and "Bind Style..." but no "Replace Color..." button, even though `replaceColor` action in `src/actions/replace-value.ts` is fully functional. Add color input + replace button.
- **No confirmation for destructive actions**: Reset overrides has no confirmation dialog. Add "Are you sure?" prompt.

### Type Safety
- **Unsafe `as any` casts**: `colors.ts` uses `(node as any).boundVariables`, `bind-style.ts` uses `(node as any).setFillStyleIdAsync` etc. Create `src/figma-augments.d.ts` with proper type augmentations for newer Figma APIs.

### Performance
- **Font batch loading**: `loadAllFontsForNode()` is called per-node in replace-font. For large replacements, pre-load all unique fonts before the loop starts.
- **Paint array copies**: `bind-variable.ts` creates `[...fills]` copy even when the SOLID type check fails. Check paint type first, copy only when mutating.

### Code Cleanup
- **Unused constants**: `COLOR_EXACT_THRESHOLD` and `COLOR_CLOSE_THRESHOLD` in `constants.ts` are never imported. Remove them or use them in color scanner.
- **No correlation IDs**: `ActionResultMsg` has `action` string but no request ID. If two actions fire rapidly, UI can't match responses. Add optional `requestId` field.

---

## Feature Ideas (Future Versions)

- **Auto-fix mode**: Automatically bind all unlinked styles to nearest matching library style
- **Custom rules**: User-defined lint rules (e.g., "no font sizes below 12px")
- **CI integration**: Headless mode for design system CI/CD pipelines
- **Diff view**: Compare scan results between runs to track progress
- **Severity levels**: Classify issues as error / warning / info
- **Ignore list**: Mark specific nodes or groups to skip in scans
