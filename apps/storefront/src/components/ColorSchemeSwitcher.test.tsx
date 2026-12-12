import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import { renderTh } from '../test/render';
import { ColorSchemeSwitcher } from './ColorSchemeSwitcher';

beforeEach(() => document.documentElement.classList.remove('dark'));

it('changesThePageAtOnce_andBack_andTellsTheServer', async () => {
  renderTh(<ColorSchemeSwitcher initiallyDark={false} />);
  await userEvent.click(screen.getByRole('button', { name: 'โทนสี: สว่าง' }));
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  expect(document.cookie).toContain('vendora.dark=1');
  await userEvent.click(await screen.findByRole('button', { name: 'โทนสี: มืด' }));
  expect(document.documentElement.classList.contains('dark')).toBe(false);
  expect(document.cookie).toContain('vendora.dark=0');
});
