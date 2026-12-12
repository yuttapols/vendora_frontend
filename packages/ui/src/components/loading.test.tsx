import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LoadingDots, LoadingOverlay } from './loading';

function source(state: 'idle' | 'read' | 'write') {
  const listeners = new Set<() => void>();
  return {
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    current: () => state,
    set(next: typeof state) {
      state = next;
      listeners.forEach((l) => l());
    },
  };
}

describe('loading', () => {
  afterEach(cleanup);

  it('overlay_isThereOnlyWhileACallRuns', () => {
    const calls = source('idle');
    render(<LoadingOverlay activity={calls} label="Loading" />);
    expect(screen.queryByRole('status')).toBeNull();
    act(() => calls.set('read'));
    expect(screen.getByRole('status').textContent).toBe('Loading');
    act(() => calls.set('idle'));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('overlay_blocksClicksForAWrite_butNotForARead', () => {
    const calls = source('write');
    render(<LoadingOverlay activity={calls} label="Loading" />);
    expect(screen.getByTestId('loading-overlay').className).not.toContain('pointer-events-none');
    act(() => calls.set('read'));
    expect(screen.getByTestId('loading-overlay').className).toContain('pointer-events-none');
  });

  it('overlay_staysAway_whereThePageShowsItsOwnDots', () => {
    render(
      <>
        <LoadingDots label="Loading" />
        <LoadingOverlay activity={source('read')} label="Loading" />
      </>,
    );
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });
});
