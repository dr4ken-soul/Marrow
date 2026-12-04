export interface JsonSchemaProperty {
  type: 'string' | 'number' | 'integer' | 'boolean';
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  enum?: unknown[];
}

export interface AriaFormField {
  name: string;
  required: boolean;
  schema: JsonSchemaProperty;
}

export interface CompiledArgumentLocator {
  locator: string;
  dataLocator?: string;
  inputType?: string;
}

export interface AriaAnchor {
  id: string;
  role: string;
  name: string;
  locator: string;
  dataLocator?: string;
  disabled: boolean;
  isDestructive: boolean;
  guardReason?: string;
  transitionIntent?: string;
  nextState?: string;
  probeable?: boolean;
  formField?: AriaFormField;
  inputType?: string;
  boundingBox?: { x: number; y: number; width: number; height: number };
}

export interface ScxmlTransition {
  id: string;
  fromStateId: string;
  toStateId: string;
  event: string;
  guard?: string;
  requiresApproval: boolean;
  anchorId: string;
  mcpToolName: string;
}

export interface ScxmlState {
  id: string;
  label: string;
  routeUrl: string;
  isInitial: boolean;
  isFinal: boolean;
  screenshotDataUrl?: string;
  ariaAnchors: AriaAnchor[];
  earsRequirements: string[];
  domStateHash: string;
  ariaSnapshot?: string;
  position: { x: number; y: number };
}

export interface CompiledTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  fromStateId: string;
  toStateId: string;
  requiresApproval: boolean;
  anchorId: string;
  locator: string;
  dataLocator?: string;
  argumentLocators?: Record<string, CompiledArgumentLocator>;
}

export interface PbtCounterexample {
  invariant: string;
  sequence: string[];
  shrunkMinimalCase: string[];
  message: string;
}

export interface PbtReport {
  runsExecuted: number;
  passed: boolean;
  invariantsChecked: string[];
  counterexamples: PbtCounterexample[];
  seed: number;
  durationMs: number;
}

export type RunStatus = 'crawling' | 'compiling' | 'fuzzing' | 'ready' | 'error' | 'cancelled';
export type SynthesisMode = 'llm' | 'deterministic';

export interface CompiledRun {
  id: string;
  targetUrl: string;
  targetName: string;
  status: RunStatus;
  synthesisMode: SynthesisMode;
  states: ScxmlState[];
  transitions: ScxmlTransition[];
  tools: CompiledTool[];
  scxmlXml: string;
  earsMarkdown: string;
  mcpServerCode: string;
  kiroPowerManifestJson: string;
  pbtReport: PbtReport | null;
  errorMessage?: string;
  createdAt: string;
}

export interface CompiledRunSummary {
  id: string;
  targetUrl: string;
  targetName: string;
  status: RunStatus;
  stateCount: number;
  transitionCount: number;
  guardedCount: number;
  pbtPassed: boolean | null;
  createdAt: string;
}

export interface BerthManifest {
  containerId: string;
  vessel: string;
  status: 'Pending' | 'Hold' | 'Cleared' | 'Voided';
  weightTons: number;
  billOfLading: string;
  inspectionFlags: string[];
  inspectorNote?: string;
}

export interface BerthState {
  sessionId: string;
  manifests: BerthManifest[];
  activeStateId: string;
  selectedContainerId?: string;
  draft?: { containerId: string; vessel: string; weightTons: number };
  updatedAt: string;
}

export interface CrewEvent {
  id: string;
  runId: string;
  kind: 'notification' | 'guardrail_alert';
  message: string;
  createdAt: string;
}

export type CompileStage =
  | 'queued'
  | 'crawling'
  | 'compiling'
  | 'fuzzing'
  | 'ready'
  | 'error'
  | 'cancelled';

export interface CompileJob {
  id: string;
  targetUrl: string;
  stage: CompileStage;
  runId?: string;
  error?: string;
  cancelled: boolean;
  createdAt: string;
  updatedAt: string;
  attempts: number;
  lastTargetUrl?: string;
}

export type CompileJobPatch = Partial<Omit<CompileJob, 'id'>>;

export interface ObservedState {
  id: string;
  domStateHash: string;
  ariaSnapshot?: string;
  label: string;
  routeUrl: string;
  ariaAnchors: AriaAnchor[];
  screenshotDataUrl?: string;
  isFinal: boolean;
}

export interface ObservedEdge {
  fromStateId: string;
  toStateId: string;
  event: string;
  anchorId: string;
  requiresApproval: boolean;
  guardReason?: string;
}

export interface CrawlResult {
  targetUrl: string;
  targetName: string;
  states: ObservedState[];
  edges: ObservedEdge[];
  errorMessage?: string;
}
