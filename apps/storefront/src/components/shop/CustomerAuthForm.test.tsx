import { ApiError } from '@vendora/api-client';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderTh } from '../../test/render';
import { CustomerAuthForm } from './CustomerAuthForm';

const push = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());
const session = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  forgotPassword: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace }) }));
vi.mock('../../lib/customer-session', () => ({ customerSession: () => session }));

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('CustomerAuthForm', () => {
  beforeEach(() => vi.resetAllMocks());

  it('register_phoneInTheSingleBox_goesBackToTheShop', async () => {
    renderTh(<CustomerAuthForm slug="baan-somtam" mode="register" />);
    type('ชื่อที่ใช้เรียก', 'มายด์');
    type('เบอร์โทรหรืออีเมล', '081-234-5678');
    type('รหัสผ่าน', 'pass1234');
    fireEvent.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/s/baan-somtam'));
    expect(session.register).toHaveBeenCalledWith({
      displayName: 'มายด์',
      phone: '0812345678',
      password: 'pass1234',
    });
  });

  it('register_serverPhoneError_showsOnTheSharedBox', async () => {
    session.register.mockRejectedValue(
      new ApiError(400, 'ER-000-001', '', { fieldErrors: [{ field: 'phone', message: 'เบอร์ไม่ถูกต้อง' }] }),
    );
    renderTh(<CustomerAuthForm slug="baan-somtam" mode="register" />);
    type('ชื่อที่ใช้เรียก', 'มายด์');
    type('เบอร์โทรหรืออีเมล', '0812345678');
    type('รหัสผ่าน', 'pass1234');
    fireEvent.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));
    expect(await screen.findByText('เบอร์ไม่ถูกต้อง')).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it('login_wrongPassword_showsServerMessage', async () => {
    session.login.mockRejectedValue(new ApiError(401, 'ER-001-001', 'ข้อมูลเข้าสู่ระบบไม่ถูกต้อง', null));
    renderTh(<CustomerAuthForm slug="baan-somtam" mode="login" />);
    type('เบอร์โทรหรืออีเมล', 'a@b.co');
    type('รหัสผ่าน', 'nope');
    fireEvent.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));
    expect((await screen.findByRole('alert')).textContent).toBe('ข้อมูลเข้าสู่ระบบไม่ถูกต้อง');
  });

  async function registerAgain(identifier: string) {
    session.register.mockRejectedValue(new ApiError(409, 'ER-001-011', 'สมัครสมาชิกร้านนี้แล้ว', null));
    const view = renderTh(<CustomerAuthForm slug="baan-somtam" mode="register" />);
    expect(screen.queryByRole('button', { name: 'ลืมรหัสผ่าน' })).toBeNull();
    type('ชื่อที่ใช้เรียก', 'มายด์');
    type('เบอร์โทรหรืออีเมล', identifier);
    type('รหัสผ่าน', 'pass1234');
    fireEvent.click(screen.getByRole('button', { name: 'สมัครสมาชิก' }));
    await screen.findByText('สมัครสมาชิกร้านนี้แล้ว');
    return view;
  }

  it('register_alreadyAMember_goesToLoginWithTheNumberFilledIn', async () => {
    const view = await registerAgain('0812345678');
    fireEvent.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));
    expect(replace).toHaveBeenCalledWith('/s/baan-somtam/login'); // never in the URL
    view.unmount();
    renderTh(<CustomerAuthForm slug="baan-somtam" mode="login" />);
    expect((screen.getByLabelText('เบอร์โทรหรืออีเมล') as HTMLInputElement).value).toBe('0812345678');
  });

  it('register_alreadyAMember_forgotPassword_hasTheEmailFilledIn', async () => {
    await registerAgain('mind@shop.co');
    fireEvent.click(screen.getByRole('button', { name: 'ลืมรหัสผ่าน' }));
    expect(((await screen.findByLabelText('อีเมล')) as HTMLInputElement).value).toBe('mind@shop.co');
  });

  it('register_alreadyAMemberByPhone_forgotPassword_saysToAskTheShop', async () => {
    await registerAgain('0812345678');
    fireEvent.click(screen.getByRole('button', { name: 'ลืมรหัสผ่าน' }));
    expect(((await screen.findByLabelText('อีเมล')) as HTMLInputElement).value).toBe('');
    expect(screen.getByText(/ติดต่อร้าน/)).toBeTruthy();
  });

  it('register_alreadyAMember_changingTheNumber_takesTheButtonsAway', async () => {
    await registerAgain('0812345678');
    type('เบอร์โทรหรืออีเมล', '0898765432');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'ลืมรหัสผ่าน' })).toBeNull());
  });
});
