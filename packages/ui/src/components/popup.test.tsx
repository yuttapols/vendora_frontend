import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { popup } from './popup';
import { PopupHost } from './popup-host';

const labels = { confirm: 'Yes', cancel: 'No' };
const ask = (open: () => Promise<unknown>) => {
  const answered = vi.fn();
  act(() => void open().then(answered));
  return answered;
};

describe('popup', () => {
  afterEach(() => act(() => popup.closeAll()));

  it('confirm_resolvesTrueOnlyWhenConfirmed', async () => {
    render(<PopupHost labels={labels} />);
    const yes = ask(() => popup.confirm({ title: 'Log out?', body: 'You can come back.' }));
    expect(screen.getByRole('alertdialog', { name: 'Log out?' }).textContent).toContain('You can come back.');
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }));
    expect(yes).toHaveBeenCalledWith(true);
    expect(screen.queryByRole('alertdialog')).toBeNull();

    const no = ask(() => popup.confirm({ title: 'Log out?', confirmLabel: 'Log out' }));
    expect(screen.getByRole('button', { name: 'Log out' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(no).toHaveBeenCalledWith(false);
  });

  it('confirm_escapeMeansNo', async () => {
    render(<PopupHost labels={labels} />);
    const answered = ask(() => popup.confirm({ title: 'Delete?' }));
    await userEvent.keyboard('{Escape}');
    expect(answered).toHaveBeenCalledWith(false);
  });

  it('severalQuestions_areAskedOneAfterTheOther', async () => {
    render(<PopupHost labels={labels} />);
    ask(() => popup.confirm({ title: 'First?' }));
    ask(() => popup.confirm({ title: 'Second?' }));
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(screen.getByRole('alertdialog', { name: 'Second?' })).toBeTruthy();
  });
});
