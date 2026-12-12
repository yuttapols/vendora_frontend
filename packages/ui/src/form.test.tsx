import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { z } from 'zod';
import { FormField } from './components/form-field';
import { Input } from './components/input';
import { Form, only, useZodForm } from './form';

const schema = z.object({
  name: z.string().min(1, { error: 'need name' }),
  phone: z.string().regex(/^0\d{8,9}$/, { error: 'bad phone' }),
});

function Sample({ onValid = () => {}, server }: { onValid?: (v: unknown) => void; server?: object }) {
  const form = useZodForm(schema, { defaultValues: { name: '', phone: '' } });
  const { errors } = form.formState;
  return (
    <Form
      requiredNote="Required"
      onSubmit={form.handleSubmit((v) => {
        onValid(v);
        if (server) form.showErrors({ ...server });
      })}
    >
      <FormField label="Name" required error={errors.name?.message}>
        <Input {...form.register('name')} />
      </FormField>
      <FormField label="Phone" required error={errors.phone?.message}>
        <Input {...only.digits(form.register('phone'), 10)} />
      </FormField>
      <button type="submit">Send</button>
    </Form>
  );
}
const box = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

describe('form', () => {
  afterEach(cleanup);

  it('form_saysWhatTheMarkMeans', () => {
    render(<Sample />);
    expect(screen.getByText('Required').textContent).toBe('* Required');
  });

  it('form_staysQuietWhileTypingTheFirstTime_thenChecksOnLeaving', async () => {
    const user = userEvent.setup();
    render(<Sample />);
    await user.type(box('Phone'), '12');
    expect(screen.queryByRole('alert')).toBeNull();
    await user.tab();
    expect((await screen.findByRole('alert')).textContent).toBe('bad phone');
    expect(box('Name').getAttribute('aria-invalid')).toBeNull();
  });

  it('form_whileCorrecting_theErrorGoesAwayWithoutLeaving', async () => {
    const user = userEvent.setup();
    render(<Sample />);
    await user.type(box('Phone'), '08123456');
    await user.tab();
    await screen.findByText('bad phone');
    await user.type(box('Phone'), '78');
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('form_leavingARequiredFieldEmpty_saysSo', async () => {
    const user = userEvent.setup();
    render(<Sample />);
    await user.click(box('Name'));
    await user.tab();
    expect(await screen.findByText('need name')).toBeTruthy();
  });

  it('form_failedSubmit_focusesTheFirstWrongField', async () => {
    const onValid = vi.fn();
    const user = userEvent.setup();
    render(<Sample onValid={onValid} />);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(document.activeElement).toBe(box('Name')));
    expect(onValid).not.toHaveBeenCalled();
  });

  it('showErrors_focusesTheFirstFieldOfTheForm_notTheLastOneNamed', async () => {
    const user = userEvent.setup();
    render(<Sample server={{ phone: 'taken', name: 'no', other: 'x' }} />);
    await user.type(box('Name'), 'A');
    await user.type(box('Phone'), '0812345678');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText('taken');
    expect(document.activeElement).toBe(box('Name'));
  });
});

function InDialog({ open }: { open: boolean }) {
  const form = useZodForm(schema, { defaultValues: { name: '', phone: '' }, open });
  if (!open) return null;
  return (
    <FormField label="Phone" required error={form.formState.errors.phone?.message}>
      <Input {...only.digits(form.register('phone'), 10)} />
    </FormField>
  );
}

describe('form in a dialog', () => {
  it('dialogForm_reopened_keepsTheTextButNotTheError', async () => {
    const user = userEvent.setup();
    const view = render(<InDialog open />);
    await user.type(box('Phone'), '12');
    await user.tab();
    await screen.findByText('bad phone');
    view.rerender(<InDialog open={false} />);
    view.rerender(<InDialog open />);
    expect(box('Phone').value).toBe('12');
    expect(screen.queryByRole('alert')).toBeNull();
    cleanup();
  });
});

describe('only (what a box lets in)', () => {
  afterEach(cleanup);
  const props = { name: 'x', ref: () => {} };
  function put(filter: (typeof only)[keyof typeof only], value: string, max = 120) {
    const onChange = vi.fn(async (_e: { target: HTMLInputElement }) => {});
    render(<input aria-label="x" {...filter({ ...props, onChange, onBlur: vi.fn() } as never, max)} />);
    fireEvent.change(box('x'), { target: { value } });
    return box('x').value;
  }

  it('digits_dropsEverythingElse', () => {
    expect(put(only.digits, 'ab081-234 5678x')).toBe('0812345678');
  });
  it('digits_readsThaiDigits', () => {
    expect(put(only.digits, '๐๘๑๒๓๔๕๖๗๘')).toBe('0812345678');
  });
  it('digits_stopsAtTheLimitAfterCleaning', () => {
    expect(put(only.digits, '081-234-56789999', 10)).toBe('0812345678');
  });
  it('phone_turnsThePlus66OfAutofillIntoZero', () => {
    expect(put(only.phone, '+66 81 234 5678', 10)).toBe('0812345678');
  });
  it('letters_keepsThaiAndLatinNames', () => {
    for (const name of ['ณัฐวุฒิ ใจดี', "Anne-Marie O'Neil Jr.", 'José']) {
      expect(put(only.letters, name)).toBe(name);
      cleanup();
    }
    expect(put(only.letters, 'สมชาย99 <b>')).toBe('สมชาย b');
  });
  it('slug_isLowerCaseWithDashes', () => {
    expect(put(only.slug, 'My Shop_ร้าน!9', 40)).toBe('my-shop-9');
  });
  it('slug_pastedWithSpacesAround_endsCleanOnLeaving', () => {
    expect(put(only.slug, ' My-Shop ', 40)).toBe('my-shop-');
    fireEvent.blur(box('x'));
    expect(box('x').value).toBe('my-shop');
  });
  it('email_hasNoSpacesOrThai', () => {
    expect(put(only.email, 'mind @ร้านshop.co', 254)).toBe('mind@shop.co');
  });
  it('letters_waitsForAnUnfinishedWordFromTheKeyboard', () => {
    render(
      <input
        aria-label="x"
        {...only.letters({ ...props, onChange: vi.fn(), onBlur: vi.fn() } as never, 120)}
      />,
    );
    fireEvent.compositionStart(box('x'));
    fireEvent.input(box('x'), { target: { value: 'ก1' }, isComposing: true });
    expect(box('x').value).toBe('ก1');
    fireEvent.blur(box('x'));
    expect(box('x').value).toBe('ก');
  });
});
