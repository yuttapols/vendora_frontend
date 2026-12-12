import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialog, DialogContent, DialogTitle } from './dialog';
import { Notice } from './notice';
import { toast } from './toast';
import { Toaster } from './toaster';

const labels = {
  success: 'Done',
  info: 'Good to know',
  warning: 'Please check',
  danger: 'Something went wrong',
  now: 'Just now',
  close: 'Close',
};

describe('Notice', () => {
  afterEach(cleanup);

  it('notice_showsTitleTextAndTime_andCanBeClosed', async () => {
    const onClick = vi.fn();
    render(
      <Notice tone="success" title="Paid" time="2 mins ago" close={{ label: 'Close', onClick }}>
        49.99 received
      </Notice>,
    );
    for (const text of ['Paid', '49.99 received', '2 mins ago']) expect(screen.getByText(text)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('notice_withoutClose_hasNoButton_andTakesARole', () => {
    render(
      <Notice tone="danger" role="alert">
        Wrong password
      </Notice>,
    );
    expect(screen.getByRole('alert').textContent).toBe('Wrong password');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('toast', () => {
  afterEach(cleanup);

  it('toast_hasATitleForItsKind_andCloses', async () => {
    render(<Toaster labels={labels} />);
    toast.success('Saved');
    expect(await screen.findByText('Saved')).toBeTruthy();
    expect(screen.getByText('Done')).toBeTruthy();
    expect(screen.getByText('Just now')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByText('Saved')).toBeNull());
  });

  it('toast_ownTitle_replacesTheGeneralOne', async () => {
    render(<Toaster labels={labels} />);
    toast.info('From Sarah', { title: 'New message' });
    expect(await screen.findByText('New message')).toBeTruthy();
    expect(screen.queryByText('Good to know')).toBeNull();
  });
});

describe('toast above a dialog', () => {
  it('pressingAToast_doesNotCloseTheDialog', async () => {
    const onOpenChange = vi.fn();
    const view = render(
      <>
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Invite</DialogTitle>
          </DialogContent>
        </Dialog>
        <Toaster labels={labels} />
      </>,
    );
    toast.error('Server is busy');
    await userEvent.click(await screen.findByText('Server is busy'), { pointerEventsCheck: 0 });
    expect(onOpenChange).not.toHaveBeenCalled();
    view.unmount();
  });
});
