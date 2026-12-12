import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChartCard } from './chart-card';
import { DataTableCard, type DataColumn } from './data-table-card';
import { DonutCard } from './donut-card';
import { HighlightBanner } from './highlight-banner';
import { KpiCard } from './kpi-card';
import { RankListCard } from './rank-list-card';
import { StockAlertCard } from './stock-alert-card';

afterEach(cleanup);

const LOADING = 'กำลังโหลด';
const empty = { title: 'ยังไม่มีข้อมูล' };
const icon = <svg />;

const bars = [
  { label: 'จ.', value: 100 },
  { label: 'อ.', value: 300 },
];
const chart = { title: 'ยอดขาย', data: bars, seriesLabel: 'ยอดขาย', bestLabel: 'วันที่ดีที่สุด', format: String };
const slices = [
  { label: 'เงินสด', value: 60, valueText: '฿60', shareText: '60%' },
  { label: 'พร้อมเพย์', value: 40, valueText: '฿40', shareText: '40%' },
];
const donut = { title: 'วิธีชำระ', slices, centerValue: '฿100', centerLabel: 'รวม' };
const banner = {
  eyebrow: 'เป้าเดือนนี้',
  value: '฿92',
  goalText: 'จาก ฿100',
  percent: 92,
  progressLabel: 'ยอดขายเทียบเป้า',
  leftText: 'ถึงแล้ว 92%',
  rightText: 'เหลือ ฿8',
  minis: [{ label: 'ลูกค้า', value: '48' }],
  chartTitle: '7 วัน',
  bars: bars.map((b) => ({ ...b, valueText: `฿${b.value}` })),
};
interface Row {
  id: number;
  name: string;
  status: string;
}
const columns: DataColumn<Row>[] = [
  { key: 'name', header: 'ลูกค้า', cell: (r) => r.name, mobile: 'title' },
  { key: 'status', header: 'สถานะ', cell: (r) => r.status, mobile: 'aside' },
  { key: 'id', header: 'เลขที่', cell: (r) => `#${r.id}` },
];
const table = {
  title: 'ออเดอร์ล่าสุด',
  columns,
  rows: [{ id: 7, name: 'Lena', status: 'ชำระแล้ว' }],
  rowKey: (r: Row) => r.id,
};
const stock = {
  title: 'สต็อกใกล้หมด',
  items: [{ id: 1, name: 'ถั่วงอก', meta: 'เหลือ 8 จาก 120', level: 'critical', levelText: 'วิกฤต', percent: 7 }],
} as const;
const rank = {
  title: 'ขายดี',
  items: [{ id: 1, name: 'ส้มตำไทย', meta: 'ส้มตำ · ฿60', value: '฿4,080', note: '68 จาน' }],
};

describe('cards', () => {
  it.each([
    ['KpiCard', <KpiCard key="k" loading loadingLabel={LOADING} icon={icon} label="ยอดขาย" value="" />],
    ['ChartCard', <ChartCard key="c" loading loadingLabel={LOADING} {...chart} data={[]} />],
    ['RankListCard', <RankListCard key="r" loading loadingLabel={LOADING} title="ขายดี" items={[]} />],
    ['DonutCard', <DonutCard key="d" loading loadingLabel={LOADING} {...donut} slices={[]} />],
    ['HighlightBanner', <HighlightBanner key="h" loading loadingLabel={LOADING} {...banner} />],
    ['DataTableCard', <DataTableCard key="t" loading loadingLabel={LOADING} {...table} rows={[]} />],
    ['StockAlertCard', <StockAlertCard key="s" loading loadingLabel={LOADING} title="สต็อก" items={[]} />],
  ])('%s_loading_showsASkeletonAndSaysSo', (_name, card) => {
    render(card);
    expect(screen.getByRole('status', { name: LOADING })).toBeTruthy();
  });

  it.each([
    ['ChartCard', <ChartCard key="c" empty={empty} {...chart} data={[]} />],
    ['RankListCard', <RankListCard key="r" empty={empty} title="ขายดี" items={[]} />],
    ['DonutCard', <DonutCard key="d" empty={empty} {...donut} slices={[]} />],
    ['DataTableCard', <DataTableCard key="t" empty={empty} {...table} rows={[]} />],
    ['StockAlertCard', <StockAlertCard key="s" empty={empty} title="สต็อก" items={[]} />],
  ])('%s_noData_showsTheEmptyState', (_name, card) => {
    render(card);
    expect(screen.getByText('ยังไม่มีข้อมูล')).toBeTruthy();
  });

  it('kpi_showsValueTrendAndNote', () => {
    render(
      <KpiCard
        icon={icon}
        label="ยอดขายวันนี้"
        value="฿12,840.00"
        trend={{ direction: 'up', good: true, text: '12.8%', label: 'เพิ่มขึ้น 12.8%' }}
        note="เทียบเมื่อวาน"
        series={[1, 2, 3]}
      />,
    );
    expect(screen.getByText('฿12,840.00')).toBeTruthy();
    expect(screen.getByText('เพิ่มขึ้น 12.8%')).toBeTruthy();
  });

  it('chart_hasATableWithEveryValue_forScreenReaders', () => {
    render(<ChartCard {...chart} />);
    const rows = within(screen.getByRole('table', { name: 'ยอดขาย' })).getAllByRole('row');
    expect(rows.map((r) => r.textContent)).toEqual(['จ.100', 'อ.300 วันที่ดีที่สุด']);
  });

  it('donut_legendNamesEverySliceWithItsValue', () => {
    render(<DonutCard {...donut} />);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((i) => i.textContent)).toEqual(['เงินสด฿6060%', 'พร้อมเพย์฿4040%']);
  });

  it('banner_announcesProgressAndBars', () => {
    render(<HighlightBanner empty={empty} {...banner} />);
    expect(screen.getByRole('progressbar', { name: 'ยอดขายเทียบเป้า' }).getAttribute('aria-valuenow')).toBe(
      '92',
    );
    expect(screen.getByText('฿300')).toBeTruthy();
  });

  it('rankList_firstIsMarked', () => {
    render(<RankListCard {...rank} />);
    expect(screen.getByText('1').className).toContain('bg-lime');
  });

  it('stock_barFollowsTheLevel', () => {
    render(<StockAlertCard {...stock} />);
    const bar = screen.getByRole('progressbar', { name: 'ถั่วงอก' });
    expect(bar.getAttribute('aria-valuenow')).toBe('7');
    expect(screen.getByText('วิกฤต')).toBeTruthy();
  });

  it('table_wide_isATable', () => {
    render(<DataTableCard {...table} />);
    expect(screen.getByRole('table', { name: 'ออเดอร์ล่าสุด' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'ลูกค้า' })).toBeTruthy();
  });

  it('table_filtersStayWhileTheListIsEmpty', () => {
    render(<DataTableCard {...table} rows={[]} empty={empty} toolbar={<input aria-label="ค้นหา" />} />);
    expect(screen.getByLabelText('ค้นหา')).toBeTruthy();
    expect(screen.getByText('ยังไม่มีข้อมูล')).toBeTruthy();
  });

  it('table_phone_becomesAListOfCards', () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    try {
      render(<DataTableCard {...table} />);
      expect(screen.queryByRole('table')).toBeNull();
      const item = within(screen.getByRole('list', { name: 'ออเดอร์ล่าสุด' })).getByRole('listitem');
      expect(item.textContent).toContain('Lena');
      expect(within(item).getByText('เลขที่')).toBeTruthy();
    } finally {
      window.matchMedia = original;
    }
  });

  it('table_rowClick_worksByKeyboardToo', async () => {
    const onRowClick = vi.fn();
    render(<DataTableCard {...table} onRowClick={onRowClick} rowLabel={(r) => `ดู ${r.name}`} />);
    screen.getByRole('button', { name: 'ดู Lena' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(onRowClick).toHaveBeenCalledWith(table.rows[0]);
  });
});
