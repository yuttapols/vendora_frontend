import { ApiError } from '@vendora/api-client';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as onboardingApi from './api';
import * as settingsApi from '../settings/api';
import { OnboardingWizard } from './OnboardingWizard';

vi.mock('./api', () => ({ getOnboarding: vi.fn(), publish: vi.fn() }));
vi.mock('../settings/api', () => ({
  getProfile: vi.fn(async () => ({ name: 'ร้านทดสอบ', slug: 'test-shop', defaultLocale: 'th' })),
  getHours: vi.fn(async () => []),
  getPayment: vi.fn(async () => ({
    cashEnabled: false,
    promptpayEnabled: false,
    bankTransferEnabled: false,
    slipUploadEnabled: true,
  })),
  getLogo: vi.fn(async () => ({})),
  getTheme: vi.fn(async () => ({ preset: 'vendora' })),
  uploadLogo: vi.fn(),
  putProfile: vi.fn(),
  putHours: vi.fn(),
  putPayment: vi.fn(),
  putTheme: vi.fn(),
  slugAvailability: vi.fn(),
}));

const status = (paymentDone: boolean) => ({
  profileDone: true,
  logoDone: false,
  hoursDone: true,
  paymentDone,
  themeDone: true,
  published: false,
});

describe('OnboardingWizard', () => {
  beforeEach(() =>
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('ADMIN_COMPANY') }),
  );

  it('wizard_publishDisabledUntilPaymentDone', async () => {
    vi.mocked(onboardingApi.getOnboarding).mockResolvedValue(status(false));
    renderRoute(<OnboardingWizard />, { path: '/onboarding', at: '/onboarding?step=publish' });
    const button = (await screen.findByRole('button', { name: 'เปิดร้าน' })) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('wizard_published_goesToTheQrCodeOfTheShop', async () => {
    vi.mocked(onboardingApi.getOnboarding).mockResolvedValue(status(true));
    vi.mocked(onboardingApi.publish).mockResolvedValue({ published: true });
    renderRoute(<OnboardingWizard />, { path: '/onboarding', at: '/onboarding?step=publish' });
    fireEvent.click(await screen.findByRole('button', { name: 'เปิดร้าน' }));
    expect((await screen.findByTestId('where')).textContent).toBe('/settings/qr');
  });

  it('wizard_publishRequirementsError_jumpsToPaymentStep', async () => {
    vi.mocked(onboardingApi.getOnboarding).mockResolvedValue(status(true));
    vi.mocked(onboardingApi.publish).mockRejectedValue(
      new ApiError(409, 'ER-002-007', 'ต้องเปิดช่องทางชำระเงินอย่างน้อย 1 ช่องทาง', null),
    );
    renderRoute(<OnboardingWizard />, { path: '/onboarding', at: '/onboarding?step=publish' });
    const button = (await screen.findByRole('button', { name: 'เปิดร้าน' })) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    expect(await screen.findByText('ต้องเปิดช่องทางชำระเงินอย่างน้อย 1 ช่องทาง')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'ช่องทางชำระเงิน' })).toBeTruthy();
  });

  it('wizard_profileStep_asksForThePhoneThatCompletesIt', async () => {
    vi.mocked(onboardingApi.getOnboarding).mockResolvedValue({ ...status(false), profileDone: false });
    renderRoute(<OnboardingWizard />, { path: '/onboarding', at: '/onboarding?step=profile' });
    expect(await screen.findByLabelText('เบอร์โทรร้าน')).toBeTruthy();
  });

  it.each([
    ['profile', 'getProfile'],
    ['hours', 'getHours'],
    ['payment', 'getPayment'],
    ['theme', 'getTheme'],
    ['language', 'getProfile'],
  ] as const)('wizard_%sStepCannotLoad_offersRetry', async (step, call) => {
    vi.mocked(onboardingApi.getOnboarding).mockResolvedValue(status(true));
    vi.mocked(settingsApi[call]).mockRejectedValueOnce(new ApiError(503, '503', 'ระบบไม่ว่าง', null));
    renderRoute(<OnboardingWizard />, { path: '/onboarding', at: `/onboarding?step=${step}` });
    expect(await screen.findByText('ระบบไม่ว่าง')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'ลองอีกครั้ง' }));
    expect(await screen.findByRole('button', { name: 'บันทึกและไปต่อ' })).toBeTruthy();
    expect(screen.queryByText('ระบบไม่ว่าง')).toBeNull();
  });

  it('wizard_publishStepCannotLoad_offersRetry', async () => {
    vi.mocked(onboardingApi.getOnboarding).mockRejectedValueOnce(new TypeError('offline'));
    renderRoute(<OnboardingWizard />, { path: '/onboarding', at: '/onboarding?step=publish' });
    expect(await screen.findByRole('button', { name: 'ลองอีกครั้ง' })).toBeTruthy();
  });
});
