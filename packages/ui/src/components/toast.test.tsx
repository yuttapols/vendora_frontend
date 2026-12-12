import { afterEach, describe, expect, it, vi } from 'vitest';
import { toast, toastQueue } from './toast';

describe('toast before its host has loaded', () => {
  afterEach(() => toast.clear());

  it('toast_waitsForTheHost_thenGoesStraightToIt', () => {
    toast.error('Server is busy');
    expect(toastQueue.waiting()).toBe(true);
    const host = { show: vi.fn(), clear: vi.fn() };
    const disconnect = toastQueue.connect(host);
    expect(host.show).toHaveBeenCalledWith({ tone: 'danger', text: 'Server is busy' });
    expect(toastQueue.waiting()).toBe(false);
    toast.success('Saved', { title: 'Done' });
    expect(host.show).toHaveBeenLastCalledWith({ tone: 'success', text: 'Saved', title: 'Done' });
    disconnect();
  });

  it('clear_dropsWhatIsWaiting_andDoesNotNeedAHost', () => {
    toast.error('old');
    toast.clear();
    expect(toastQueue.waiting()).toBe(false);
  });
});
