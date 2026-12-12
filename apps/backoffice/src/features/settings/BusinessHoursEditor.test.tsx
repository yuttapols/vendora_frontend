import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { BusinessHoursEditor } from './components/BusinessHoursEditor';
import type { BusinessHour } from './schema';

const week = (open = '10:00', close = '20:00'): BusinessHour[] =>
  [1, 2, 3, 4, 5, 6, 7].map((d) => ({ dayOfWeek: d, closed: false, open, close }));

function Harness({ initial }: { initial: BusinessHour[] }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <BusinessHoursEditor value={value} onChange={setValue} />
      <output data-testid="state">{JSON.stringify(value)}</output>
    </>
  );
}

const row = (day: string) => screen.getByRole('group', { name: day });

describe('BusinessHoursEditor', () => {
  it('hours_overnightShowsBadge_equalTimesInvalid', () => {
    const days = week();
    days[4] = { dayOfWeek: 5, closed: false, open: '18:00', close: '02:00' }; // Friday past midnight
    days[5] = { dayOfWeek: 6, closed: false, open: '09:00', close: '09:00' }; // Saturday invalid
    render(<Harness initial={days} />);
    expect(within(row('วันศุกร์')).getByText('ข้ามเที่ยงคืน')).toBeTruthy();
    expect(within(row('วันจันทร์')).queryByText('ข้ามเที่ยงคืน')).toBeNull();
    expect(within(row('วันเสาร์')).getByRole('alert')).toBeTruthy();
    expect(within(row('วันจันทร์')).queryByRole('alert')).toBeNull();
  });

  it('hours_closedDay_hidesTimes', () => {
    render(<Harness initial={week()} />);
    fireEvent.click(within(row('วันอาทิตย์')).getByRole('switch'));
    const state = JSON.parse(screen.getByTestId('state').textContent) as BusinessHour[];
    expect(state.find((d) => d.dayOfWeek === 7)).toMatchObject({ closed: true });
    expect(within(row('วันอาทิตย์')).queryByLabelText(/เวลาเปิด/)).toBeNull();
  });

  it('hours_applyToAllDays', () => {
    const days = week();
    days[0] = { dayOfWeek: 1, closed: false, open: '07:30', close: '15:00' };
    days[6] = { dayOfWeek: 7, closed: true, open: null, close: null };
    render(<Harness initial={days} />);
    fireEvent.click(screen.getByRole('button', { name: 'ใช้เวลาเดียวกันทุกวัน' }));
    const state = JSON.parse(screen.getByTestId('state').textContent) as BusinessHour[];
    expect(state).toHaveLength(7);
    expect(state.every((d) => !d.closed && d.open === '07:30' && d.close === '15:00')).toBe(true);
  });
});
