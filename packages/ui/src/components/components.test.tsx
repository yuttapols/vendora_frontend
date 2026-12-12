import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';
import { Dialog, DialogContent, DialogTitle } from './dialog';
import { ColorPicker } from './color-picker';
import { FormField } from './form-field';
import { Input } from './input';

describe('base components', () => {
  it('formField_linksLabelErrorAndControl', () => {
    render(
      <FormField label="Email" error="Invalid email address.">
        <Input type="email" maxLength={254} />
      </FormField>,
    );
    const input = screen.getByLabelText('Email');
    expect(input).toHaveProperty('type', 'email');
    expect(input.getAttribute('maxlength')).toBe('254');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const errorId = input.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(errorId)?.textContent).toBe('Invalid email address.');
  });

  it('formField_withoutError_isNotInvalid', () => {
    render(
      <FormField label="Name" hint="Shown on the receipt">
        <Input />
      </FormField>,
    );
    expect(screen.getByLabelText('Name').getAttribute('aria-invalid')).toBeNull();
  });

  it('dialog_tallerThanTheScreen_scrollsInside', () => {
    const view = render(
      <Dialog open>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Long</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const cls = screen.getByRole('dialog').className;
    expect(cls).toContain('overflow-y-auto');
    expect(cls).toContain('max-h-[calc(100dvh-2rem)]');
    view.unmount(); // an open dialog keeps the focus
  });

  it('button_usesThemeTokensNotBrandColours', () => {
    render(<Button>Save</Button>);
    const cls = screen.getByRole('button', { name: 'Save' }).className;
    expect(cls).toContain('bg-primary');
    expect(cls).toContain('text-on-primary');
    expect(cls).not.toMatch(/#[0-9a-f]{6}/i);
  });

  it('colorPicker_emitsOnlyValidHex', async () => {
    const onChange = vi.fn();
    render(<ColorPicker label="Primary colour" value="#2563EB" onChange={onChange} />);
    const text = screen.getByRole('textbox', { name: 'Primary colour' });
    await userEvent.clear(text);
    await userEvent.type(text, '#12');
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.type(text, '3abc');
    expect(onChange).toHaveBeenLastCalledWith('#123ABC');
  });
});
