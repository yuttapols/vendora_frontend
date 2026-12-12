import { describe, expect, it } from 'vitest';
import { safeHttpUrl, safeRedirect, takeUrlToken } from './safety';

describe('injection guards', () => {
  it('safeRedirect_onlyAllowsInternalPaths', () => {
    expect(safeRedirect('/admin/settings?tab=1')).toBe('/admin/settings?tab=1');
    for (const bad of [
      '//evil.com',
      '/\\evil.com',
      'https://evil.com',
      'javascript:alert(1)',
      '',
      null,
      undefined,
    ]) {
      expect(safeRedirect(bad), String(bad)).toBe('/');
    }
  });

  it('safeHttpUrl_rejectsScriptAndDataSchemes', () => {
    expect(safeHttpUrl('https://shop.example/menu')).toBe('https://shop.example/menu');
    for (const bad of [
      'javascript:alert(1)',
      ' JaVaScRiPt:alert(1)',
      'data:text/html,x',
      'vbscript:x',
      'not a url',
    ]) {
      expect(safeHttpUrl(bad), bad).toBeNull();
    }
  });

  it('takeUrlToken_readsTokenAndRemovesItFromTheAddressBar', () => {
    const replaced: string[] = [];
    const token = takeUrlToken('http://localhost/admin/verify-email?token=abc&x=1#top', (url) =>
      replaced.push(url),
    );
    expect(token).toBe('abc');
    expect(replaced).toEqual(['/admin/verify-email?x=1#top']);
  });
});
