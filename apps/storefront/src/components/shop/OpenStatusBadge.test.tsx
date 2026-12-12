import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { renderTh } from '../../test/render';
import { bkk, shopFixture } from '../../test/shop';
import { OpenStatusBadge } from './OpenStatusBadge';

it('badge_openClosedTemporarilyClosed', () => {
  const { unmount } = renderTh(<OpenStatusBadge shop={shopFixture()} now={bkk(1, '12:00')} />);
  expect(screen.getByText('เปิดอยู่ · ปิด 20:00')).toBeTruthy();
  unmount();

  const outside = shopFixture({ isOpenNow: false, closedReason: 'OUTSIDE_HOURS' });
  const second = renderTh(<OpenStatusBadge shop={outside} now={bkk(6, '21:00')} />);
  expect(screen.getByText('ปิดอยู่ · เปิดวันจันทร์ 09:00')).toBeTruthy();
  second.unmount();

  // the owner closed it by hand, so the usual hours are not a promise
  const temp = shopFixture({ isOpenNow: false, closedReason: 'TEMPORARILY_CLOSED' });
  renderTh(<OpenStatusBadge shop={temp} now={bkk(1, '21:00')} />);
  expect(screen.getByText('ปิดชั่วคราว · ปกติเปิดพรุ่งนี้ 09:00')).toBeTruthy();
});
