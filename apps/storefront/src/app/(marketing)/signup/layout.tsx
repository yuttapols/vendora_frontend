import type { ReactNode } from 'react';
import { Feedback } from '../../../components/Feedback';
import { SiteHeader } from '../../../components/SiteHeader';

export default function SignupLayout({ children }: { children: ReactNode }) {
  return (
    <div className="brand flex flex-1 flex-col">
      <SiteHeader className="relative" />
      <main id="content" className="flex-1">
        {children}
      </main>
      <Feedback />
    </div>
  );
}
