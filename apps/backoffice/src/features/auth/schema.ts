import { validation } from '@vendora/api-client';

/** BR-U2 for a new password; errors are backend message keys (error.PASSWORD_POLICY). */
export const passwordSchema = validation.newPassword;
export const loginFormSchema = validation.loginSchema;
export const forgotFormSchema = validation.forgotPasswordSchema;
export const resetPasswordFormSchema = validation.resetPasswordFormSchema;
export const acceptInviteFormSchema = validation.acceptInviteFormSchema;
