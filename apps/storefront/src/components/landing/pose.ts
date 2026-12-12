import { Euler, Quaternion, Vector3 } from 'three';

/** Where each card is in a layout, in card units (a card is 1.586 wide, 1 high). Pure, so it can be tested. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Slow at both ends. */
const smooth = (t: number) => t * t * (3 - 2 * t);

const STACK_GAP = 0.29;
/** Hero: lying flat, one above the other. The group adds the isometric turn. */
export function stackPose(i: number, count: number): Pose {
  return { x: 0, y: ((count - 1) / 2 - i) * STACK_GAP, z: 0, rx: -Math.PI / 2, ry: 0, rz: 0 };
}

const FAN_RADIUS = 2;
const FAN_SPREAD = 1.6;
/** Section 01: held like a hand of cards. The first card is the one in front, on the left. */
export function fanPose(i: number, count: number): Pose {
  const angle = count > 1 ? (0.5 - i / (count - 1)) * FAN_SPREAD : 0;
  return {
    x: -Math.sin(angle) * FAN_RADIUS,
    y: (Math.cos(angle) - 0.85) * FAN_RADIUS,
    z: (count / 2 - i) * 0.05,
    rx: 0,
    ry: 0,
    rz: angle,
  };
}

const STAGGER = 0.45;
/** One card's own progress: the first leaves first, all arrive by 1. */
export function cardProgress(progress: number, i: number, count: number): number {
  const start = count > 1 ? (STAGGER * i) / (count - 1) : 0;
  return smooth(clamp01((progress - start) / (1 - STAGGER)));
}

const CLEAR_SPREAD = 2.4;
/** Room between the cards while they turn, towards the viewer, so none cuts through another. */
function clearance(progress: number, i: number, count: number): number {
  const turning = clamp01(cardProgress(progress, i, count) * 2.5);
  const settle = 1 - smooth(clamp01((progress - 0.5) / 0.5));
  return turning * settle * (0.5 + CLEAR_SPREAD * (1 - i / Math.max(1, count - 1)));
}

const turnOf = (p: Pose) => new Quaternion().setFromEuler(new Euler(p.rx, p.ry, p.rz));

/** Place and turn of one card on its way from the stack (0) to the fan (1). */
export function cardAt(progress: number, i: number, count: number): { at: Vector3; turn: Quaternion } {
  const p = cardProgress(progress, i, count);
  const from = stackPose(i, count);
  const to = fanPose(i, count);
  return {
    at: new Vector3(
      lerp(from.x, to.x, p),
      lerp(from.y, to.y, p),
      lerp(from.z, to.z, p) + clearance(progress, i, count),
    ),
    turn: turnOf(from).slerp(turnOf(to), p),
  };
}

/** 0 while slot A is at the middle of the screen, 1 when slot B is. Takes the slots' centres in px. */
export function sectionProgress(centreA: number, centreB: number, middle: number): number {
  return centreB > centreA ? clamp01((middle - centreA) / (centreB - centreA)) : 0;
}

const DROP_STEP_MS = 70;
const DROP_MS = 1100;
/** First load: 1 = still above the screen, 0 = landed. The bottom card falls first. */
export function dropOffset(ms: number, i: number, count: number): number {
  const t = clamp01((ms - (count - 1 - i) * DROP_STEP_MS) / DROP_MS);
  return t === 1 ? 0 : 2 ** (-10 * t);
}

/**
 * How much of the way to its target a value moves in this frame. A still picture is drawn with time 0, and a
 * hidden tab comes back after minutes: both must stay inside 0..1, or the cards fly off and never return.
 */
export function easeShare(speed: number, elapsedMs: number): number {
  return 1 - Math.exp(-speed * Math.min(0.05, Math.max(0, elapsedMs / 1000)));
}
