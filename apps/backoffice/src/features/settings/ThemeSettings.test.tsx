import { fireEvent, screen } from '@testing-library/react';
import { buildPalette } from '@vendora/ui';
import { describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/render';
import { ThemeForm } from './components/ThemeForm';

describe('ThemeForm', () => {
  it('theme_customYellow_showsAdjustedNotice', () => {
    // dark yellow: neither white nor navy text reaches 4.5:1, so the shade is darkened
    renderRoute(<ThemeForm initial={{ preset: 'vendora' }} shopName="ร้านทดสอบ" onSave={vi.fn()} />);
    expect(screen.queryByText(/ปรับให้อ่านง่ายขึ้น/)).toBeNull();
    fireEvent.change(screen.getByLabelText('รหัสสี (hex)'), { target: { value: '#948500' } });
    expect(screen.getByText(/ปรับให้อ่านง่ายขึ้น/)).toBeTruthy();
  });

  it('theme_previewUsesPaletteVars', () => {
    renderRoute(<ThemeForm initial={{ preset: 'vendora' }} shopName="ร้านทดสอบ" onSave={vi.fn()} />);
    fireEvent.click(screen.getByRole('radio', { name: /ocean/i }));
    const preview = screen.getAllByTestId('storefront-preview')[0] as HTMLElement;
    const expected = buildPalette({ preset: 'ocean' });
    expect(preview.style.getPropertyValue('--primary')).toBe(expected.primary);
    expect(preview.style.getPropertyValue('--on-primary')).toBe(expected.onPrimary);
  });

  it('theme_savesUserChosenHexNotAdjusted', () => {
    const onSave = vi.fn();
    renderRoute(<ThemeForm initial={{ preset: 'vendora' }} shopName="ร้านทดสอบ" onSave={onSave} />);
    fireEvent.change(screen.getByLabelText('รหัสสี (hex)'), { target: { value: '#948500' } });
    fireEvent.click(screen.getByRole('button', { name: 'บันทึก' }));
    expect(onSave).toHaveBeenCalledWith({ preset: 'vendora', primaryHex: '#948500' });
  });
});
