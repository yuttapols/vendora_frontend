import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CardCascade } from './CardCascade';
import type { CardLabels } from './card-art';

const { startScene, stopScene, lenis } = vi.hoisted(() => ({
  startScene: vi.fn(),
  stopScene: vi.fn(),
  lenis: vi.fn(),
}));
vi.mock('./scene', () => ({ startScene }));
vi.mock('lenis', () => ({
  default: class {
    destroy = vi.fn();
    constructor(options: unknown) {
      lenis(options);
    }
  },
}));

const labels = { items: [] } as unknown as CardLabels;
const page = (
  <>
    <div data-cards-slot />
    <div data-cards-slot />
    <CardCascade labels={labels} />
  </>
);
/** Long enough for the mocked imports to finish. */
const settle = () => new Promise((done) => setTimeout(done, 50));
const setReducedMotion = (on: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches: on }) as unknown as MediaQueryList);

describe('CardCascade', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    startScene.mockReturnValue(stopScene);
    Object.defineProperty(document, 'fonts', { configurable: true, value: { load: vi.fn(async () => []) } });
    setReducedMotion(false);
  });

  it('startsTheSceneWithBothSlots_andStopsItWhenThePageCloses', async () => {
    const view = render(page);
    await vi.waitFor(() => expect(lenis).toHaveBeenCalled());
    expect(startScene.mock.calls[0]![0]).toMatchObject({ still: false, labels });
    expect(startScene.mock.calls[0]![0].slots).toHaveLength(2);
    view.unmount();
    expect(stopScene).toHaveBeenCalledTimes(1);
  });

  it('reducedMotion_drawsStillPictures_andLeavesScrollingAlone', async () => {
    setReducedMotion(true);
    const view = render(page);
    await vi.waitFor(() => expect(startScene).toHaveBeenCalled());
    expect(startScene.mock.calls[0]![0].still).toBe(true);
    await settle();
    expect(lenis).not.toHaveBeenCalled();
    view.unmount();
    expect(stopScene).toHaveBeenCalledTimes(1);
  });

  it('smoothScrollMissing_keepsTheCards_andDrawsNoSecondSet', async () => {
    lenis.mockImplementationOnce(() => {
      throw new Error('chunk not found');
    });
    const view = render(page);
    await vi.waitFor(() => expect(lenis).toHaveBeenCalled());
    await settle();
    expect(screen.queryByTestId('cards-fallback')).toBeNull();
    view.unmount();
    expect(stopScene).toHaveBeenCalledTimes(1);
  });

  it('pageClosedWhileLoading_startsNothing', async () => {
    render(page).unmount();
    await settle();
    expect(startScene).not.toHaveBeenCalled();
  });

  it('withoutWebGl_showsThePlainCards', async () => {
    startScene.mockImplementation(() => {
      throw new Error('Error creating WebGL context.');
    });
    render(page);
    expect(await screen.findByTestId('cards-fallback')).toBeTruthy();
  });
});
