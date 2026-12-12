import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@vendora/api-client';
import { Button, Card, cn, toast } from '@vendora/ui';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Brand } from '../../app/Brand';
import { ColorSchemeButton } from '../../layouts/ColorSchemeButton';
import { errorText, msg } from '../../lib/messages';
import { settingsKeys } from '../settings/queries';
import { Pending } from '../settings/SettingsLayout';
import { getOnboarding, publish, type OnboardingStatus } from './api';
import { HoursStep } from './steps/HoursStep';
import { LanguageStep } from './steps/LanguageStep';
import { LogoStep } from './steps/LogoStep';
import { PaymentStep } from './steps/PaymentStep';
import { ProfileStep } from './steps/ProfileStep';
import { PublishStep } from './steps/PublishStep';
import { ShopTypeStep } from './steps/ShopTypeStep';
import { ThemeStep } from './steps/ThemeStep';

// doc 01: name/slug → logo → shop type → hours → payment → theme → language → publish
const STEPS = ['profile', 'logo', 'shopType', 'hours', 'payment', 'theme', 'language', 'publish'] as const;
type Step = (typeof STEPS)[number];
const SKIPPABLE: ReadonlySet<Step> = new Set(['logo', 'theme']);
const DONE_FLAG: Partial<Record<Step, keyof OnboardingStatus>> = {
  profile: 'profileDone',
  logo: 'logoDone',
  hours: 'hoursDone',
  payment: 'paymentDone',
  theme: 'themeDone',
  publish: 'published',
};

const isStep = (v: string | null): v is Step => !!v && (STEPS as readonly string[]).includes(v);

export function OnboardingWizard() {
  const { t } = useTranslation('onboarding');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [notice, setNotice] = useState<string | null>(null);
  const status = useQuery({ queryKey: settingsKeys.onboarding, queryFn: getOnboarding });
  const raw = params.get('step');
  const step: Step = isStep(raw) ? raw : 'profile';
  const index = STEPS.indexOf(step);

  const go = (next: Step) => {
    setParams({ step: next });
    window.scrollTo?.({ top: 0 });
  };
  const onNext = () => {
    setNotice(null);
    const next = STEPS[index + 1];
    if (next) go(next);
  };

  const publishing = useMutation({
    mutationFn: publish,
    onSuccess: async () => {
      toast.success(msg('success.shop.published'));
      await queryClient.invalidateQueries({ queryKey: settingsKeys.onboarding });
      navigate('/', { replace: true });
    },
    onError: (error) => {
      setNotice(errorText(error, t('publish.failed')));
      if (error instanceof ApiError && error.errorCode === 'ER-002-007') go('payment');
    },
  });

  const actions = (
    <>
      {index > 0 ? (
        <Button variant="ghost" onClick={() => go(STEPS[index - 1] ?? 'profile')}>
          {t('back')}
        </Button>
      ) : null}
      {SKIPPABLE.has(step) ? (
        <Button variant="secondary" onClick={onNext}>
          {t('skip')}
        </Button>
      ) : null}
    </>
  );

  return (
    <div className="brand min-h-dvh">
      <header className="flex items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3 md:px-6">
        <span className="flex min-w-0 items-center gap-3 text-foreground">
          <Brand nameClassName="max-sm:sr-only" />
          <span className="truncate border-border text-sm font-medium text-muted-foreground sm:border-l sm:pl-3">
            {t('title')}
          </span>
        </span>
        <div className="flex shrink-0 items-center gap-1">
          <ColorSchemeButton variant="ghost" />
          <Link
            to="/"
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary-readable hover:underline"
          >
            {t('later')}
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 p-4 md:p-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label={t('progress')} className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <ol className="flex gap-2 lg:flex-col">
            {STEPS.map((s, i) => {
              const flag = DONE_FLAG[s];
              const done = flag ? !!status.data?.[flag] : i < index;
              return (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => go(s)}
                    aria-current={s === step ? 'step' : undefined}
                    className={cn(
                      'flex min-h-11 w-full items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm lg:rounded-control',
                      s === step ? 'bg-primary text-on-primary' : 'bg-surface text-foreground hover:bg-muted',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-6 shrink-0 place-items-center rounded-full border text-xs',
                        s === step ? 'border-on-primary/60' : 'border-border',
                      )}
                    >
                      {done ? <Check aria-hidden className="size-3.5" /> : i + 1}
                    </span>
                    {t(`steps.${s}`)}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <Card className="h-auto">
          <p className="text-xs font-medium text-muted-foreground">
            {t('stepOf', { n: index + 1, total: STEPS.length })}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-foreground">
            {t(`steps.${step}`)}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t(`intro.${step}`)}</p>
          {notice ? (
            <p
              role="alert"
              className="mt-4 rounded-control border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger"
            >
              {notice}
            </p>
          ) : null}
          <div className="mt-6">
            {step === 'profile' && <ProfileStep onNext={onNext} actions={actions} />}
            {step === 'logo' && <LogoStep onNext={onNext} actions={actions} />}
            {step === 'shopType' && <ShopTypeStep onNext={onNext} actions={actions} />}
            {step === 'hours' && <HoursStep onNext={onNext} actions={actions} />}
            {step === 'payment' && <PaymentStep onNext={onNext} actions={actions} />}
            {step === 'theme' && <ThemeStep onNext={onNext} actions={actions} />}
            {step === 'language' && <LanguageStep onNext={onNext} actions={actions} />}
            {step === 'publish' &&
              (status.data ? (
                <PublishStep
                  status={status.data}
                  publishing={publishing.isPending}
                  onPublish={() => publishing.mutate()}
                  actions={actions}
                />
              ) : (
                <Pending query={status} />
              ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
