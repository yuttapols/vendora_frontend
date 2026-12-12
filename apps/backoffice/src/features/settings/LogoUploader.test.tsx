import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/render';
import { toast } from '@vendora/ui';
import { LogoUploader } from './components/LogoUploader';

const LOGO = '/api/v1/admin/settings/logo';
const NEW_URL = 'https://res.cloudinary.com/demo/image/upload/v2/new';
const png = (name = 'logo.png') =>
  new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], name, { type: 'image/png' });
const pick = (file: File) =>
  fireEvent.change(screen.getByLabelText('เลือกรูปโลโก้'), { target: { files: [file] } });
const shownLogo = () => screen.queryByRole('img', { name: 'โลโก้ร้าน' })?.getAttribute('src');

describe('LogoUploader', () => {
  let logoUrl: string | undefined;
  let answer: (form: FormData) => Response;

  beforeEach(() => {
    logoUrl = 'https://res.cloudinary.com/demo/image/upload/v1/old';
    vi.stubGlobal('fetch', async (request: Request) => {
      const { pathname } = new URL(request.url, 'http://localhost');
      if (pathname !== LOGO) return Response.json({ status: 'C', data: {} });
      if (request.method === 'POST') return answer(await request.formData());
      return Response.json({ status: 'C', data: { logoUrl } });
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('logo_upload_sendsTheFileAndShowsTheSavedOne', async () => {
    const sent: FormDataEntryValue[] = [];
    answer = (form) => {
      sent.push(...form.getAll('file'));
      logoUrl = NEW_URL;
      return Response.json({ status: 'C', data: { logoUrl } });
    };
    renderRoute(<LogoUploader />);
    await waitFor(() => expect(shownLogo()).toContain('/old'));
    pick(png());
    await waitFor(() => expect(shownLogo()).toBe(NEW_URL));
    expect(sent.map((f) => (f as File).name)).toEqual(['logo.png']);
  });

  it('logo_serverRefuses_showsWhyAndKeepsTheOldLogo', async () => {
    answer = () =>
      Response.json(
        { status: 'E', errorCode: 'ER-000-010', displayMessage: 'อัปโหลดรูปไม่สำเร็จ' },
        { status: 503 },
      );
    const toasted = vi.spyOn(toast, 'error');
    renderRoute(<LogoUploader />);
    await waitFor(() => expect(shownLogo()).toContain('/old'));
    pick(png());
    expect((await screen.findByRole('alert')).textContent).toBe('อัปโหลดรูปไม่สำเร็จ');
    expect(shownLogo()).toContain('/old');
    expect(toasted).not.toHaveBeenCalled(); // said once, next to the logo
  });

  it('logo_wrongType_neverReachesTheServer', async () => {
    answer = vi.fn(() => Response.json({ status: 'C', data: {} }));
    renderRoute(<LogoUploader />);
    pick(new File(['<svg onload="alert(1)"/>'], 'logo.svg', { type: 'image/svg+xml' }));
    expect((await screen.findByRole('alert')).textContent).toBe('error.UNSUPPORTED_FILE_TYPE');
    expect(answer).not.toHaveBeenCalled();
  });
});
