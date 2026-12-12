// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberLogin, takeLogin } from './prefill';

describe('login prefill', () => {
  beforeEach(() => sessionStorage.clear());

  it('takeLogin_givesTheValueOnce', () => {
    rememberLogin('owner', 'mind@shop.co');
    expect(takeLogin('owner')).toBe('mind@shop.co');
    expect(takeLogin('owner')).toBeNull();
  });

  it('takeLogin_ofAnotherShop_getsNothing', () => {
    rememberLogin('baan-somtam', '0812345678');
    expect(takeLogin('other-shop')).toBeNull();
  });

  it('storageBlocked_isNoError', () => {
    vi.stubGlobal('sessionStorage', undefined);
    expect(() => rememberLogin('owner', 'a@b.co')).not.toThrow();
    expect(takeLogin('owner')).toBeNull();
    vi.unstubAllGlobals();
  });
});
