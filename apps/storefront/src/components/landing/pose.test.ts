import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  cardAt,
  cardProgress,
  dropOffset,
  easeShare,
  fanPose,
  lerp,
  sectionProgress,
  stackPose,
} from './pose';

const N = 9;
const all = (fn: typeof stackPose) => Array.from({ length: N }, (_, i) => fn(i, N));

describe('stackPose', () => {
  it('piles the cards straight up with the same gap, first card on top', () => {
    const ys = all(stackPose).map((p) => p.y);
    const gaps = ys.slice(1).map((y, i) => ys[i]! - y);
    expect(Math.min(...gaps)).toBeGreaterThan(0);
    gaps.forEach((g) => expect(g).toBeCloseTo(gaps[0]!, 6));
    expect(ys.reduce((a, b) => a + b)).toBeCloseTo(0, 6);
  });
});

describe('fanPose', () => {
  it('opens evenly left to right around the middle card', () => {
    const p = all(fanPose);
    expect(p[0]!.x).toBeCloseTo(-p[N - 1]!.x, 6);
    expect(p[4]!.x).toBeCloseTo(0, 6);
    expect(p[4]!.y).toBeGreaterThan(p[0]!.y);
    for (let i = 1; i < N; i++) {
      expect(p[i]!.x).toBeGreaterThan(p[i - 1]!.x);
      expect(p[i]!.rz).toBeLessThan(p[i - 1]!.rz);
    }
  });

  it('keeps every card behind the one before it, so they never cut through each other', () => {
    const p = all(fanPose);
    for (let i = 1; i < N; i++) expect(p[i]!.z).toBeLessThan(p[i - 1]!.z);
  });

  it('keeps the words the right way up on every card', () => {
    all(fanPose).forEach((p) => expect(Math.abs(p.rz)).toBeLessThan(Math.PI / 3));
  });

  it('works for one card', () => {
    expect(Object.values(fanPose(0, 1)).every(Number.isFinite)).toBe(true);
    expect(Object.values(stackPose(0, 1)).every(Number.isFinite)).toBe(true);
  });
});

describe('cardProgress', () => {
  it('starts and ends together but the first card leaves first', () => {
    for (let i = 0; i < N; i++) {
      expect(cardProgress(0, i, N)).toBe(0);
      expect(cardProgress(1, i, N)).toBe(1);
    }
    expect(cardProgress(0.4, 0, N)).toBeGreaterThan(cardProgress(0.4, N - 1, N));
  });
});

describe('cardAt', () => {
  // Every card must stay on the back side of every card before it, wherever the two overlap.
  it.each([9, 6])('never lets one of %i cards cut through another', (count) => {
    const cuts: string[] = [];
    for (let progress = 0; progress <= 1.0001; progress += 0.01) {
      const cards = Array.from({ length: count }, (_, i) => cardAt(Math.min(1, progress), i, count));
      for (let front = 0; front < count; front++)
        for (let back = front + 1; back < count; back++) {
          const undo = cards[front]!.turn.clone().invert();
          for (let u = -0.5; u <= 0.5; u += 0.1)
            for (let v = -0.5; v <= 0.5; v += 0.1) {
              const point = new Vector3(u * 1.586, v, 0)
                .applyQuaternion(cards[back]!.turn)
                .add(cards[back]!.at)
                .sub(cards[front]!.at)
                .applyQuaternion(undo);
              if (Math.abs(point.x) < 0.793 && Math.abs(point.y) < 0.5 && point.z > -0.02)
                cuts.push(`${progress.toFixed(2)}: ${back} through ${front}`);
            }
        }
    }
    expect([...new Set(cuts)]).toEqual([]);
  });

  it('is exactly the two layouts at both ends', () => {
    expect(cardAt(0, 2, N).at.y).toBeCloseTo(stackPose(2, N).y, 6);
    expect(cardAt(1, 2, N).at.z).toBeCloseTo(fanPose(2, N).z, 6);
  });
});

describe('sectionProgress', () => {
  it('is 0 before the first slot is centred and 1 after the second is', () => {
    expect(sectionProgress(450, 1400, 400)).toBe(0);
    expect(sectionProgress(-600, 400, 400)).toBe(1);
    expect(sectionProgress(-100, 900, 400)).toBeCloseTo(0.5, 6);
  });
  it('does not divide by zero when both slots are at the same height', () => {
    expect(sectionProgress(400, 400, 400)).toBe(0);
  });
});

describe('dropOffset', () => {
  it('lets the bottom card land first and leaves none in the air', () => {
    expect(dropOffset(0, 0, N)).toBe(1);
    expect(dropOffset(500, N - 1, N)).toBeLessThan(dropOffset(500, 0, N));
    for (let i = 0; i < N; i++) expect(dropOffset(5000, i, N)).toBe(0);
  });
});

it('lerp', () => expect(lerp(2, 4, 0.25)).toBe(2.5));

describe('easeShare', () => {
  it('is always between 0 and 1, also when the clock seems to run backwards or stood still for minutes', () => {
    for (const ms of [-400_000, -80_000, 0, 16, 400_000]) {
      expect(easeShare(9, ms)).toBeGreaterThanOrEqual(0);
      expect(easeShare(9, ms)).toBeLessThanOrEqual(1);
    }
    expect(easeShare(9, 16)).toBeGreaterThan(0);
  });
});
