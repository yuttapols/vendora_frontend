import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { SignupForm } from './SignupForm';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('signup');
  return { title: t('metaTitle') };
}

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <SignupForm baseDomain={process.env.NEXT_PUBLIC_BASE_DOMAIN ?? 'vendora.app'} />
    </div>
  );
}
