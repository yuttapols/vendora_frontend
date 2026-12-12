import { describe, expect, it } from 'vitest';
import { acceptInviteFormSchema, passwordSchema, resetPasswordFormSchema } from './schema';

const firstMessage = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.error?.issues[0]?.message;

describe('auth schemas', () => {
  it('passwordSchema_thaiOver72Bytes_invalid', () => {
    // 25 Thai letters (3 bytes each = 75 bytes) + 1 digit: under 72 characters but over 72 bytes
    const thai = 'ก'.repeat(25) + '1';
    expect(thai.length).toBeLessThan(72);
    const result = passwordSchema.safeParse(thai);
    expect(result.success).toBe(false);
    expect(firstMessage(result)).toBe('error.PASSWORD_POLICY');
  });

  it('passwordSchema_acceptsLettersAndDigits', () => {
    expect(passwordSchema.safeParse('รหัสผ่าน2026').success).toBe(true);
    expect(passwordSchema.safeParse('abcdefgh').success).toBe(false);
  });

  it('resetPassword_requiresPolicy', () => {
    expect(resetPasswordFormSchema.safeParse({ newPassword: 'Vendora2026' }).success).toBe(true);
    expect(firstMessage(resetPasswordFormSchema.safeParse({ newPassword: '' }))).toBe('validation.required');
  });

  it('acceptInvite_trimsNameAndChecksPolicy', () => {
    const r = acceptInviteFormSchema.safeParse({ fullName: '  สมชาย  ', password: 'Vendora2026' });
    expect(r.success && r.data.fullName).toBe('สมชาย');
    expect(acceptInviteFormSchema.safeParse({ fullName: 'x', password: 'short' }).success).toBe(false);
    expect(
      acceptInviteFormSchema.safeParse({ fullName: 'x'.repeat(121), password: 'Vendora2026' }).success,
    ).toBe(false);
  });
});
