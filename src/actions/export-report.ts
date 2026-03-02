/**
 * Export report generates a structured report and sends it to the UI
 * where it can be copied to clipboard.
 */
export function generateJsonReport(data: ReportData): string {
  return JSON.stringify({
    pluginName: 'Design Lint',
    exportedAt: new Date().toISOString(),
    summary: {
      typographyIssues: data.typographyCount,
      colorIssues: data.colorCount,
      effectIssues: data.effectCount,
      overrideIssues: data.overrideCount,
      totalIssues: data.typographyCount + data.colorCount + data.effectCount + data.overrideCount,
    },
    typography: data.typographyGroups,
    colors: data.colorGroups,
    effects: data.effectGroups,
    overrides: {
      styleOverrides: data.overrideStyleGroups,
      imageOverrides: data.overrideImages,
    },
  }, null, 2);
}

export function generateMarkdownReport(data: ReportData): string {
  const lines: string[] = [];
  lines.push('# Design Lint Report');
  lines.push(`*Exported: ${new Date().toLocaleString()}*`);
  lines.push('');

  const total = data.typographyCount + data.colorCount + data.effectCount + data.overrideCount;
  lines.push(`## Summary: ${total} issues found`);
  lines.push(`- Typography: ${data.typographyCount}`);
  lines.push(`- Colors: ${data.colorCount}`);
  lines.push(`- Effects: ${data.effectCount}`);
  lines.push(`- Overrides: ${data.overrideCount}`);
  lines.push('');

  if (data.typographyGroups.length > 0) {
    lines.push('## Typography');
    for (const g of data.typographyGroups) {
      lines.push(`### ${g.label} (${g.count} nodes, ${g.unlinkedCount} unlinked)`);
      for (const item of g.items.slice(0, 10)) {
        const linked = item.textStyleId ? 'styled' : 'unlinked';
        lines.push(`- ${item.meta.nodeName} [${linked}] — ${item.meta.parentPath}`);
      }
      if (g.items.length > 10) lines.push(`- ... and ${g.items.length - 10} more`);
      lines.push('');
    }
  }

  if (data.colorGroups.length > 0) {
    lines.push('## Colors');
    for (const g of data.colorGroups) {
      lines.push(`### ${g.label} (${g.count} nodes, ${g.unlinkedCount} unlinked)`);
      for (const item of g.items.slice(0, 10)) {
        const bound = (item.styleId || item.variableId) ? 'bound' : 'unlinked';
        lines.push(`- ${item.meta.nodeName} [${bound}] — ${item.property}`);
      }
      if (g.items.length > 10) lines.push(`- ... and ${g.items.length - 10} more`);
      lines.push('');
    }
  }

  if (data.effectGroups.length > 0) {
    lines.push('## Effects');
    for (const g of data.effectGroups) {
      lines.push(`### ${g.label} (${g.count} nodes)`);
      for (const item of g.items.slice(0, 10)) {
        const linked = item.effectStyleId ? 'styled' : 'unlinked';
        lines.push(`- ${item.meta.nodeName} [${linked}]`);
      }
      if (g.items.length > 10) lines.push(`- ... and ${g.items.length - 10} more`);
      lines.push('');
    }
  }

  if (data.overrideStyleGroups.length > 0 || data.overrideImages.length > 0) {
    lines.push('## Overrides');
    for (const g of data.overrideStyleGroups) {
      lines.push(`### ${g.label} (${g.count} overrides)`);
      for (const item of g.items.slice(0, 10)) {
        lines.push(`- ${item.childNodeName} [${item.overrideType}]: ${item.currentValue} (master: ${item.masterValue})`);
      }
      if (g.items.length > 10) lines.push(`- ... and ${g.items.length - 10} more`);
      lines.push('');
    }
    if (data.overrideImages.length > 0) {
      lines.push(`### Image Overrides (${data.overrideImages.length})`);
      for (const item of data.overrideImages.slice(0, 10)) {
        lines.push(`- ${item.childNodeName} in "${item.instanceName}"`);
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}

export interface ReportData {
  typographyCount: number;
  colorCount: number;
  effectCount: number;
  overrideCount: number;
  typographyGroups: any[];
  colorGroups: any[];
  effectGroups: any[];
  overrideStyleGroups: any[];
  overrideImages: any[];
}
