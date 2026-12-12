import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/render';
import { PaymentForm } from './components/PaymentForm';

const initial = {
  cashEnabled: true,
  promptpayEnabled: false,
  bankTransferEnabled: false,
  slipUploadEnabled: true,
};

describe('PaymentForm', () => {
  it('payment_promptPayInvalid_showsFieldError', async () => {
    const onSave = vi.fn();
    const user = userEvent.setup();
    renderRoute(<PaymentForm initial={initial} onSave={onSave} />);
    fireEvent.click(screen.getByRole('switch', { name: 'พร้อมเพย์' }));
    await user.type(await screen.findByLabelText('หมายเลขพร้อมเพย์'), '12345');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    expect(await screen.findByText('validation.pattern.promptpay')).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('payment_bankRequiresAllThreeFields', async () => {
    const onSave = vi.fn();
    const user = userEvent.setup();
    renderRoute(<PaymentForm initial={initial} onSave={onSave} />);
    fireEvent.click(screen.getByRole('switch', { name: 'โอนเงินเข้าบัญชี' }));
    await user.type(await screen.findByLabelText('เลขที่บัญชี'), '1234567890');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    await waitFor(() => expect(screen.getAllByText('validation.required')).toHaveLength(2));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('payment_validSubmit_sendsNullsForEmptyFields', async () => {
    const onSave = vi.fn(async (_value: unknown) => {});
    const user = userEvent.setup();
    renderRoute(<PaymentForm initial={initial} onSave={onSave} />);
    fireEvent.click(screen.getByRole('switch', { name: 'พร้อมเพย์' }));
    await user.type(await screen.findByLabelText('หมายเลขพร้อมเพย์'), '0812345678');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({
      promptpayEnabled: true,
      promptpayId: '0812345678',
      bankAccountNo: null,
    });
  });

  it('payment_halfTypedNumberInAMethodTurnedOff_doesNotBlockSaving', async () => {
    const onSave = vi.fn(async (_value: unknown) => {});
    const user = userEvent.setup();
    renderRoute(<PaymentForm initial={initial} onSave={onSave} />);
    fireEvent.click(screen.getByRole('switch', { name: 'พร้อมเพย์' }));
    await user.type(await screen.findByLabelText('หมายเลขพร้อมเพย์'), '12345');
    fireEvent.click(screen.getByRole('switch', { name: 'พร้อมเพย์' }));
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({ promptpayEnabled: false, promptpayId: null });
  });

  it('payment_bankNotChosen_isReportedOnLeavingTheList', async () => {
    const user = userEvent.setup();
    renderRoute(<PaymentForm initial={initial} onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole('switch', { name: 'โอนเงินเข้าบัญชี' }));
    const bank = await screen.findByLabelText('ธนาคาร');
    await user.click(bank);
    await user.tab();
    await waitFor(() => expect(bank.getAttribute('aria-invalid')).toBe('true'));
    await user.selectOptions(bank, '014');
    await waitFor(() => expect(bank.getAttribute('aria-invalid')).toBeNull());
  });

  it('payment_accountNumber_takesDigitsOnly', async () => {
    const user = userEvent.setup();
    renderRoute(<PaymentForm initial={initial} onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole('switch', { name: 'โอนเงินเข้าบัญชี' }));
    const box = (await screen.findByLabelText('เลขที่บัญชี')) as HTMLInputElement;
    await user.click(box);
    await user.paste('123-4-56789-0 abc');
    expect(box.value).toBe('1234567890');
  });
});
