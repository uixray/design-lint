// ═══ Scan Configuration ═══

export type ScanScope = 'selection' | 'page' | 'document';
export type ScanMode = 'typography' | 'colors' | 'effects' | 'overrides';

export interface ScanOptions {
  scope: ScanScope;
  mode: ScanMode;
  includeHidden: boolean;
  includeInstances: boolean;
}

// ═══ Scan Progress ═══

export interface ScanProgress {
  phase: 'collecting' | 'analyzing' | 'matching' | 'complete' | 'cancelled';
  processedNodes: number;
  totalNodes: number;
  currentNodeName: string;
  percentage: number;
}

// ═══ Node Metadata (attached to every scan result) ═══

export interface ScanNodeMeta {
  nodeId: string;
  nodeName: string;
  nodeType: string;
  pageName: string;
  parentPath: string;
  isHidden: boolean;
  isInsideInstance: boolean;
}

// ═══ Typography ═══

export interface TypographyIssue {
  meta: ScanNodeMeta;
  fontFamily: string;
  fontStyle: string;
  fontSize: number;
  lineHeight: string;
  letterSpacing: string;
  paragraphSpacing: number;
  textStyleId: string;
  textStyleName: string;
  isMixed: boolean;
  segmentIndex?: number;
}

export interface FontFamilyInfo {
  family: string;
  styles: Array<{ style: string; count: number }>;
  totalCount: number;
  nodeIds: string[];
}

export interface FontStyleMapping {
  sourceStyle: string;
  targetStyle: string | null;
  confidence: 'exact' | 'normalized' | 'weight' | 'closest' | 'none';
}

// ═══ Colors ═══

export interface ColorIssue {
  meta: ScanNodeMeta;
  property: 'fill' | 'stroke';
  paintIndex: number;
  colorHex: string;
  opacity: number;
  paintType: string;
  styleId: string;
  styleName: string;
  variableId: string;
  variableName: string;
  nearestMatch?: NearestColorMatch;
}

export interface NearestColorMatch {
  id: string;
  name: string;
  colorHex: string;
  deltaE: number;
  matchType: 'variable' | 'style';
  label: string;
}

// ═══ Effects ═══

export interface EffectIssue {
  meta: ScanNodeMeta;
  effectIndex: number;
  effectType: string;
  effectSummary: string;
  effectStyleId: string;
  effectStyleName: string;
  nearestMatch?: NearestEffectMatch;
}

export interface NearestEffectMatch {
  id: string;
  name: string;
  summary: string;
}

// ═══ Overrides ═══

export interface OverrideIssue {
  meta: ScanNodeMeta;
  instanceId: string;
  instanceName: string;
  mainComponentName: string;
  overrideType: 'fill' | 'stroke' | 'effect' | 'textStyle' | 'image';
  propertyName: string;
  currentValue: string;
  masterValue: string;
  childNodeId: string;
  childNodeName: string;
}

// ═══ Grouped Results ═══

export interface ResultGroup<T> {
  key: string;
  label: string;
  count: number;
  linkedCount: number;
  unlinkedCount: number;
  hiddenCount: number;
  items: T[];
  nearestMatch?: NearestColorMatch | NearestEffectMatch;
}

// ═══ Library Data ═══

export interface LibraryStyle {
  id: string;
  name: string;
  key: string;
  description: string;
}

export interface LibraryVariable {
  id: string;
  name: string;
  collectionName: string;
  resolvedHex: string;
}

// ═══ Plugin Settings ═══

export interface DesignLintSettings {
  version: number;
  defaultScope: ScanScope;
  includeHidden: boolean;
  includeInstances: boolean;
  lastActiveTab: ScanMode;
  colorMatchThreshold: number;
  windowWidth: number;
  windowHeight: number;
}
