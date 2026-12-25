export type Direction = 'up' | 'right' | 'down' | 'left';
export type DirectionId = 0 | 1 | 2 | 3;
export type DirectionLabel = '上' | '右' | '下' | '左';
export type ControlMode = 'four' | 'lr' | 'ud';
export type GestureStatus = 'calibrate' | 'ready' | 'held' | 'return' | 'recenter';

export const DIRECTIONS: readonly ['up', 'right', 'down', 'left'];
export const DIRECTION_LABELS: readonly ['上', '右', '下', '左'];
export const names: readonly ['上', '右', '下', '左'];
export const MODES: readonly ['four', 'lr', 'ud'];
export const axesModes: readonly ['four', 'lr', 'ud'];

export interface GestureState {
  threshold: number;
  axes: ControlMode;
  counts: number[];
  total: number;
  last: number;
  x: number;
  y: number;
  mode: GestureStatus;
}

export interface HeadControlSnapshot {
  mode: ControlMode;
  status: GestureStatus;
  x: number;
  y: number;
  angle: number;
  threshold: number;
  total: number;
  last: number;
  lastDirection: Direction | null;
  lastLabel: DirectionLabel | null;
  counts: number[];
  running: boolean;
}

export interface DirectionEvent {
  id: DirectionId;
  direction: Direction;
  label: DirectionLabel;
  mode: ControlMode;
  total: number;
  x: number;
  y: number;
  state: HeadControlSnapshot;
}

export interface GyroscopeLike {
  timestamp: number;
  x: number;
  y: number;
  hasReading?: boolean;
  start(): void;
  stop(): void;
  addEventListener(type: 'reading' | 'error', listener: (e?: any) => void): void;
  removeEventListener?(type: 'reading' | 'error', listener: (e?: any) => void): void;
}

export interface HeadControlOptions {
  mode?: ControlMode;
  centered?: boolean;
  threshold?: number | null;
  frequency?: number;
  timeoutMs?: number;
  createSensor?: (opts: { frequency: number }) => GyroscopeLike;
  onDirection?: (event: DirectionEvent) => void;
  onStateChange?: (state: HeadControlSnapshot) => void;
  onSample?: (state: HeadControlSnapshot, meta: { fired: boolean; statusChanged: boolean }) => void;
  onRate?: (hz: number) => void;
  onError?: (message: string) => void;
  onRelease?: () => void;
}

export interface HeadControl {
  readonly state: GestureState;
  getState(): HeadControlSnapshot;
  start(): boolean;
  stop(): void;
  feed(ms: number, pitch: number, yaw: number): boolean;
  calibrate(): void;
  clear(): void;
  setMode(mode: ControlMode, opts?: { clearCounts?: boolean }): ControlMode;
  nextMode(opts?: { clearCounts?: boolean }): ControlMode;
  prevMode(opts?: { clearCounts?: boolean }): ControlMode;
  setThreshold(deg: number): number;
  changeThreshold(): number;
  handleKey(code: string): 'stop' | 'start' | 'calibrate' | 'nextMode' | 'prevMode' | null;
  isRunning(): boolean;
}

export function sector(x: number, y: number): DirectionId;
export function moveFocus(
  index: number,
  dir: Direction | DirectionId,
  mode?: ControlMode,
  rows?: number,
  cols?: number
): number;
export const moveGridFocus: typeof moveFocus;

export function createGesture(centered?: boolean, initialMode?: ControlMode): {
  state: GestureState;
  sample(ms: number, pitch: number, yaw: number): boolean;
  clear(): void;
  calibrate(): void;
  changeLevel(): number;
  setThreshold(deg: number): number;
  setAxes(nextAxes?: ControlMode | null, step?: number, shouldClear?: boolean): ControlMode;
  toggleAxes(step?: number, shouldClear?: boolean): ControlMode;
};

export function createHeadControl(options?: HeadControlOptions): HeadControl;
