import { describe, expect, it } from 'vitest';
import { readAuthCallback } from './auth-callback';

describe('readAuthCallback', () => {
  it('reconoce el enlace de una invitación', () => {
    expect(readAuthCallback({ hash: '#access_token=abc&type=invite', search: '' })).toEqual({
      type: 'invite',
      error: null,
    });
  });

  it('reconoce el enlace de recuperación', () => {
    expect(
      readAuthCallback({ hash: '#access_token=abc&refresh_token=x&type=recovery', search: '' }),
    ).toEqual({ type: 'recovery', error: null });
  });

  it('reconoce un enlace vencido', () => {
    expect(
      readAuthCallback({
        hash: '#error=access_denied&error_code=otp_expired&error_description=Expired',
        search: '',
      }),
    ).toEqual({ type: null, error: 'otp_expired' });
  });

  it('ignora una URL normal', () => {
    expect(readAuthCallback({ hash: '#contenido', search: '?q=bujia' })).toBeNull();
  });
});
