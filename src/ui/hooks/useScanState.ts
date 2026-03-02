import { useState, useCallback, useRef } from 'preact/hooks';
import type {
  ScanMode, ScanScope, ScanProgress, DesignLintSettings,
  ResultGroup, TypographyIssue, ColorIssue, EffectIssue, OverrideIssue,
  FontFamilyInfo, LibraryStyle, LibraryVariable,
} from '../../types';
import type { SandboxToUIMessage } from '../../messages';

export type PickerType = 'text-style' | 'paint-style' | 'effect-style' | 'variable';

export interface PickerState {
  visible: boolean;
  type: PickerType;
  targetNodeIds: string[];
  targetProperty?: 'fill' | 'stroke';
  targetPaintIndex?: number;
}

export interface ScanState {
  settings: DesignLintSettings | null;
  activeTab: ScanMode;
  scope: ScanScope;
  includeHidden: boolean;
  includeInstances: boolean;
  isScanning: boolean;
  progress: ScanProgress | null;
  typographyFonts: FontFamilyInfo[];
  typographyGroups: ResultGroup<TypographyIssue>[];
  colorGroups: ResultGroup<ColorIssue>[];
  effectGroups: ResultGroup<EffectIssue>[];
  overrideStyleGroups: ResultGroup<OverrideIssue>[];
  overrideImages: OverrideIssue[];
  notification: { level: string; message: string } | null;
  // Library data
  libraryStyles: LibraryStyle[];
  libraryVariables: LibraryVariable[];
  // Picker
  picker: PickerState | null;
}

export interface ScanActions {
  setActiveTab: (tab: ScanMode) => void;
  setScope: (scope: ScanScope) => void;
  setIncludeHidden: (v: boolean) => void;
  setIncludeInstances: (v: boolean) => void;
  handleMessage: (msg: SandboxToUIMessage) => void;
  clearNotification: () => void;
  showPicker: (type: PickerType, nodeIds: string[], property?: 'fill' | 'stroke', paintIndex?: number) => void;
  closePicker: () => void;
}

export function useScanState(): [ScanState, ScanActions] {
  const [activeTab, setActiveTab] = useState<ScanMode>('typography');
  const [scope, setScope] = useState<ScanScope>('selection');
  const [includeHidden, setIncludeHidden] = useState(false);
  const [includeInstances, setIncludeInstances] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [settings, setSettings] = useState<DesignLintSettings | null>(null);

  const [typographyFonts, setTypographyFonts] = useState<FontFamilyInfo[]>([]);
  const [typographyGroups, setTypographyGroups] = useState<ResultGroup<TypographyIssue>[]>([]);
  const [colorGroups, setColorGroups] = useState<ResultGroup<ColorIssue>[]>([]);
  const [effectGroups, setEffectGroups] = useState<ResultGroup<EffectIssue>[]>([]);
  const [overrideStyleGroups, setOverrideStyleGroups] = useState<ResultGroup<OverrideIssue>[]>([]);
  const [overrideImages, setOverrideImages] = useState<OverrideIssue[]>([]);

  const [libraryStyles, setLibraryStyles] = useState<LibraryStyle[]>([]);
  const [libraryVariables, setLibraryVariables] = useState<LibraryVariable[]>([]);
  const [picker, setPicker] = useState<PickerState | null>(null);

  const [notification, setNotification] = useState<{ level: string; message: string } | null>(null);
  const notifTimer = useRef<number | null>(null);

  const showNotification = useCallback((level: string, message: string) => {
    if (notifTimer.current) clearTimeout(notifTimer.current);
    setNotification({ level, message });
    notifTimer.current = window.setTimeout(() => {
      setNotification(null);
      notifTimer.current = null;
    }, 3000);
  }, []);

  const clearNotification = useCallback(() => {
    if (notifTimer.current) clearTimeout(notifTimer.current);
    setNotification(null);
  }, []);

  const showPicker = useCallback((type: PickerType, nodeIds: string[], property?: 'fill' | 'stroke', paintIndex?: number) => {
    setPicker({ visible: true, type, targetNodeIds: nodeIds, targetProperty: property, targetPaintIndex: paintIndex });
  }, []);

  const closePicker = useCallback(() => {
    setPicker(null);
  }, []);

  // Ref to hold pending picker info so handleMessage can open picker when data arrives
  const pendingPicker = useRef<PickerState | null>(null);

  const handleMessage = useCallback((msg: SandboxToUIMessage) => {
    switch (msg.type) {
      case 'scan-progress': {
        setProgress(msg.progress);
        const phase = msg.progress.phase;
        setIsScanning(phase === 'collecting' || phase === 'analyzing' || phase === 'matching');
        break;
      }
      case 'typography-results':
        setTypographyFonts(msg.fonts);
        setTypographyGroups(msg.groups);
        break;
      case 'color-results':
        setColorGroups(msg.groups);
        break;
      case 'effect-results':
        setEffectGroups(msg.groups);
        break;
      case 'override-results':
        setOverrideStyleGroups(msg.styleOverrides);
        setOverrideImages(msg.imageOverrides);
        break;
      case 'settings-loaded':
        setSettings(msg.settings);
        setScope(msg.settings.defaultScope);
        setIncludeHidden(msg.settings.includeHidden);
        setIncludeInstances(msg.settings.includeInstances);
        if (msg.settings.lastActiveTab) setActiveTab(msg.settings.lastActiveTab);
        break;
      case 'set-initial-tab':
        setActiveTab(msg.tab);
        break;
      case 'notification':
        showNotification(msg.level, msg.message);
        break;
      case 'action-result':
        showNotification(msg.success ? 'success' : 'error',
          msg.success ? `Done: ${msg.affectedCount} node(s) updated.` : (msg.errors.join(', ') || 'Action failed.'));
        break;
      // Library data → show picker
      case 'library-styles':
        setLibraryStyles(msg.styles);
        if (pendingPicker.current) {
          setPicker(pendingPicker.current);
          pendingPicker.current = null;
        }
        break;
      case 'library-variables':
        setLibraryVariables(msg.variables);
        if (pendingPicker.current) {
          setPicker(pendingPicker.current);
          pendingPicker.current = null;
        }
        break;
    }
  }, [showNotification]);

  // Enhanced showPicker that stores pending state
  const showPickerWithPending = useCallback((type: PickerType, nodeIds: string[], property?: 'fill' | 'stroke', paintIndex?: number) => {
    pendingPicker.current = { visible: true, type, targetNodeIds: nodeIds, targetProperty: property, targetPaintIndex: paintIndex };
  }, []);

  return [
    { settings, activeTab, scope, includeHidden, includeInstances, isScanning, progress,
      typographyFonts, typographyGroups, colorGroups, effectGroups, overrideStyleGroups, overrideImages,
      notification, libraryStyles, libraryVariables, picker },
    { setActiveTab, setScope, setIncludeHidden, setIncludeInstances, handleMessage, clearNotification,
      showPicker: showPickerWithPending, closePicker },
  ];
}
