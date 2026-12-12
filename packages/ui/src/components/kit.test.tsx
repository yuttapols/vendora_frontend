import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialOf, initialsOf } from '../text';
import { cn } from '../cn';
import { Avatar } from './avatar';
import { CountBadge, StatusPill, TrendBadge } from './badge';
import { Button } from './button';
import { Card, CardBody, CardHeader } from './card';
import { EmptyState } from './empty-state';
import { Progress } from './progress';
import { SegmentedTabs } from './segmented-tabs';

afterEach(cleanup);

describe('text', () => {
  it('initials_twoWords_takesBoth_skippingThaiLeadingVowels', () => {
    expect(initialsOf('Maya Okafor')).toBe('MO');
    expect(initialsOf('เก่ง ไพศาล')).toBe('กพ');
    expect(initialsOf('somchai')).toBe('S');
    expect(initialsOf('  ')).toBe('?');
    expect(initialOf('Maya Okafor')).toBe('M');
  });
});

describe('kit components', () => {
  it('cn_ourOwnSizesReplaceEachOther', () => {
    expect(cn('min-h-control rounded-control', 'min-h-8 rounded-pill')).toBe('min-h-8 rounded-pill');
  });

  it('avatar_sameName_alwaysTheSameColour', () => {
    const { container } = render(
      <>
        <Avatar name="Lena Schmidt" />
        <Avatar name="Lena Schmidt" />
      </>,
    );
    const [a, b] = Array.from(container.children);
    expect(a?.textContent).toBe('LS');
    expect(a?.className).toBe(b?.className);
  });

  it('trendBadge_tellsTheDirectionInWords', () => {
    render(<TrendBadge direction="down" good text="0.4%" label="ลดลง 0.4%" />);
    expect(screen.getByText('ลดลง 0.4%')).toBeTruthy();
  });

  it('statusPill_hasTextNotOnlyColour', () => {
    render(<StatusPill tone="success">ชำระแล้ว</StatusPill>);
    expect(screen.getByText('ชำระแล้ว')).toBeTruthy();
  });

  it('countBadge_over99_isShortened', () => {
    render(<CountBadge count={120} />);
    expect(screen.getByText('99+')).toBeTruthy();
  });

  it('progress_clampsAndAnnouncesTheValue', () => {
    render(<Progress value={140} label="เป้ายอดขาย" />);
    const bar = screen.getByRole('progressbar', { name: 'เป้ายอดขาย' });
    expect(bar.getAttribute('aria-valuenow')).toBe('100');
  });

  it('segmentedTabs_picksOne_andNeverNone', async () => {
    const onChange = vi.fn();
    function Demo() {
      const [value, setValue] = useState('day');
      return (
        <SegmentedTabs
          label="ช่วงเวลา"
          value={value}
          onChange={(v) => {
            onChange(v);
            setValue(v);
          }}
          items={[
            { value: 'day', label: 'วัน' },
            { value: 'month', label: 'เดือน' },
          ]}
        />
      );
    }
    render(<Demo />);
    const group = screen.getByRole('radiogroup', { name: 'ช่วงเวลา' });
    await userEvent.click(within(group).getByRole('radio', { name: 'เดือน' }));
    expect(onChange).toHaveBeenLastCalledWith('month');
    expect(within(group).getByRole('radio', { name: 'เดือน' }).getAttribute('aria-checked')).toBe('true');
    await userEvent.click(within(group).getByRole('radio', { name: 'เดือน' }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('card_fillsItsRow_andPushesTheFooterDown', () => {
    const { container } = render(
      <Card>
        <CardHeader title="ยอดขาย" subtitle="7 วันล่าสุด" actions={<Button>ดู</Button>} />
        <CardBody>{'x'}</CardBody>
      </Card>,
    );
    expect((container.firstChild as HTMLElement).className).toMatch(/\bh-full\b/);
    expect(screen.getByRole('heading', { name: 'ยอดขาย' })).toBeTruthy();
    expect(screen.getByText('x').className).toMatch(/\bflex-1\b/);
  });

  it('emptyState_showsTheNextStep', () => {
    render(<EmptyState title="ยังไม่มีสินค้า" body="เพิ่มสินค้าแรก" action={<Button>เพิ่มสินค้า</Button>} />);
    expect(screen.getByRole('button', { name: 'เพิ่มสินค้า' })).toBeTruthy();
  });
});
