import { ApiError, takeLogin } from '@vendora/api-client';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderTh } from '../../../test/render';
import * as signupApi from './api';
import { SignupForm } from './SignupForm';

vi.mock('./api', () => ({ slugAvailability: vi.fn(), signup: vi.fn(), resendVerification: vi.fn() }));

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

function fillAll() {
  type('ชื่อ-นามสกุล', 'สมชาย ใจดี');
  type('อีเมล', 'owner@shop.test');
  type('รหัสผ่าน', 'Vendora2026');
  type('ชื่อร้าน', 'Vendora Coffee');
}

describe('SignupForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(signupApi.slugAvailability).mockImplementation(async (slug) => ({
      available: true,
      normalized: slug,
    }));
  });

  it('signup_slugTaken_showsReason', async () => {
    vi.mocked(signupApi.slugAvailability).mockResolvedValue({
      available: false,
      reason: 'TAKEN',
      normalized: 'vendora-coffee',
    });
    renderTh(<SignupForm baseDomain="vendora.app" />);
    type('ชื่อร้านใน URL', 'vendora-coffee');
    expect(await screen.findByText('error.SLUG_TAKEN')).toBeTruthy();
    fillAll();
    fireEvent.click(screen.getByRole('button', { name: 'สมัครและสร้างร้าน' }));
    await new Promise((r) => setTimeout(r, 50));
    expect(signupApi.signup).not.toHaveBeenCalled();
  });

  it('signup_showsNormalizedSlugPreview', async () => {
    vi.mocked(signupApi.slugAvailability).mockResolvedValue({ available: true, normalized: 'my-shop' });
    renderTh(<SignupForm baseDomain="vendora.app" />);
    type('ชื่อร้านใน URL', ' My-Shop ');
    fireEvent.blur(screen.getByLabelText('ชื่อร้านใน URL'));
    expect(await screen.findByText('vendora.app/s/my-shop')).toBeTruthy();
    expect(await screen.findByText('ใช้ชื่อนี้ได้')).toBeTruthy();
    expect(signupApi.slugAvailability).toHaveBeenCalledTimes(1); // debounced
    expect(signupApi.slugAvailability).toHaveBeenCalledWith('my-shop');
  });

  it('signup_slugFollowsLatinNameUntilEdited', async () => {
    renderTh(<SignupForm baseDomain="vendora.app" />);
    const slug = screen.getByLabelText('ชื่อร้านใน URL') as HTMLInputElement;
    type('ชื่อร้าน', 'บ้านส้มตำ');
    expect(slug.value).toBe('');
    type('ชื่อร้าน', 'Som Tam');
    await waitFor(() => expect(slug.value).toBe('som-tam'));
    type('ชื่อร้านใน URL', 'my-own');
    type('ชื่อร้าน', 'Other Name');
    expect(slug.value).toBe('my-own');
  });

  it('signup_autofilledSlug_clearsItsRequiredError', async () => {
    renderTh(<SignupForm baseDomain="vendora.app" />);
    fireEvent.click(screen.getByRole('button', { name: 'สมัครและสร้างร้าน' }));
    await waitFor(() =>
      expect(screen.getByLabelText('ชื่อร้านใน URL').getAttribute('aria-invalid')).toBe('true'),
    );
    type('ชื่อร้าน', 'Vendora Coffee');
    expect(await screen.findByText('ใช้ชื่อนี้ได้')).toBeTruthy();
    expect(screen.getByLabelText('ชื่อร้านใน URL').getAttribute('aria-invalid')).toBeNull();
  });

  it('signup_success_showsCheckEmailWithResend', async () => {
    const user = userEvent.setup();
    vi.mocked(signupApi.signup).mockResolvedValue(undefined);
    vi.mocked(signupApi.resendVerification).mockResolvedValue(undefined);
    renderTh(<SignupForm baseDomain="vendora.app" />);
    fillAll();
    await user.click(screen.getByRole('radio', { name: /สั่งผ่านโต๊ะ/ }));
    await screen.findByText('ใช้ชื่อนี้ได้');
    await user.click(screen.getByRole('button', { name: 'สมัครและสร้างร้าน' }));
    expect(await screen.findByRole('heading', { name: 'ตรวจสอบอีเมลของคุณ' })).toBeTruthy();
    expect(signupApi.signup).toHaveBeenCalledWith({
      email: 'owner@shop.test',
      password: 'Vendora2026',
      fullName: 'สมชาย ใจดี',
      shopName: 'Vendora Coffee',
      slug: 'vendora-coffee',
      shopType: 'DINE_IN_TABLE',
      locale: 'th',
    });
    expect(screen.getByText(/owner@shop\.test/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'ส่งอีเมลอีกครั้ง' }));
    await waitFor(() => expect(signupApi.resendVerification).toHaveBeenCalledWith('owner@shop.test'));
    expect(await screen.findByText('success.email.sent')).toBeTruthy();
  });

  it('signup_emailTaken_showsFieldError', async () => {
    const user = userEvent.setup();
    vi.mocked(signupApi.signup).mockRejectedValue(new ApiError(409, 'ER-001-010', 'อีเมลนี้ถูกใช้แล้ว', null));
    renderTh(<SignupForm baseDomain="vendora.app" />);
    fillAll();
    await user.click(screen.getByRole('radio', { name: /รับคิว/ }));
    await screen.findByText('ใช้ชื่อนี้ได้');
    await user.click(screen.getByRole('button', { name: 'สมัครและสร้างร้าน' }));
    expect(await screen.findByText('อีเมลนี้ถูกใช้แล้ว')).toBeTruthy();
    expect(screen.getByLabelText('อีเมล').getAttribute('aria-invalid')).toBe('true');
    const forgot = screen.getByRole('link', { name: 'ลืมรหัสผ่าน' });
    expect(forgot.getAttribute('href')).toBe('/admin/forgot-password'); // the email is never in the URL
    fireEvent.click(forgot);
    expect(takeLogin('owner')).toBe('owner@shop.test');
    expect(screen.getAllByRole('link', { name: 'เข้าสู่ระบบ' })[0]?.getAttribute('href')).toBe('/admin/login');
  });

  it('signup_everyFieldIsMarkedAsRequired', () => {
    renderTh(<SignupForm baseDomain="vendora.app" />);
    expect(screen.getByText('ช่องที่ต้องกรอก')).toBeTruthy();
    for (const label of ['ชื่อ-นามสกุล', 'อีเมล', 'รหัสผ่าน', 'ชื่อร้าน', 'ชื่อร้านใน URL', 'ภาษาหลักของร้าน']) {
      expect(screen.getByLabelText(label).getAttribute('aria-required'), label).toBe('true');
    }
  });

  it('signup_wrongEmail_isReportedOnLeavingTheBox', async () => {
    const user = userEvent.setup();
    renderTh(<SignupForm baseDomain="vendora.app" />);
    await user.type(screen.getByLabelText('อีเมล'), 'owner@');
    expect(screen.queryByRole('alert')).toBeNull();
    await user.tab();
    expect((await screen.findByRole('alert')).textContent).toBe('validation.email');
  });

  it('signup_namesTakeLettersOnly_andThePasswordRulesTickOff', async () => {
    const user = userEvent.setup();
    renderTh(<SignupForm baseDomain="vendora.app" />);
    await user.type(screen.getByLabelText('ชื่อ-นามสกุล'), 'สมชาย99 ใจดี');
    expect((screen.getByLabelText('ชื่อ-นามสกุล') as HTMLInputElement).value).toBe('สมชาย ใจดี');
    await user.type(screen.getByLabelText('รหัสผ่าน'), 'abcdefgh');
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      '8–72 ตัวอักษร ผ่านแล้ว',
      'มีตัวหนังสืออย่างน้อย 1 ตัว ผ่านแล้ว',
      'มีตัวเลขอย่างน้อย 1 ตัว ยังไม่ผ่าน',
    ]);
  });
});
