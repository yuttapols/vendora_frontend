import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router';
import { RailContext } from '../../layouts/shell-context';
import { SettingsLayout } from './SettingsLayout';

afterEach(() => vi.restoreAllMocks());

it('tabs_onANarrowScreen_scrollToThePageYouAreOn', () => {
  const scrolled: Element[] = [];
  Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
    scrolled.push(this);
  });
  render(
    <RailContext.Provider value>
      <MemoryRouter initialEntries={['/settings/qr']}>
        <Routes>
          <Route path="/settings" element={<SettingsLayout />}>
            <Route path="qr" element={null} />
          </Route>
        </Routes>
      </MemoryRouter>
    </RailContext.Provider>,
  );
  expect(scrolled).toEqual([screen.getByRole('link', { current: 'page' })]);
  expect(screen.getByRole('link', { current: 'page' }).textContent).toBe('QR เข้าร้าน');
});
