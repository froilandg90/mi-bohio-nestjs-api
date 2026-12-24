import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EmailTemplateRenderer } from './email-template.renderer.js';
import { ResendAuthEmailAdapter } from './resend-auth-email.adapter.js';

describe('ResendAuthEmailAdapter', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the verification code and deep-link through Resend', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const configService = createConfigService({
      RESEND_API_KEY: 'test-key',
      RESEND_API_BASE_URL: 'https://api.resend.test/',
      APP_LINK_BASE_URL: 'https://mibohio.org/',
      EMAIL_FROM: 'accounts@mibohio.org',
    });
    const adapter = new ResendAuthEmailAdapter(
      configService,
      new EmailTemplateRenderer(),
    );

    await adapter.sendVerification({
      userId: '66f000000000000000000001',
      email: 'person@example.com',
      otp: '012345',
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const requestInit = fetchMock.mock.calls[0]?.[1];
    expect(requestInit?.headers).toMatchObject({
      Authorization: 'Bearer test-key',
      'Content-Type': 'application/json',
    });
    const body = JSON.parse(
      typeof requestInit?.body === 'string' ? requestInit.body : '',
    ) as {
      from: string;
      to: string[];
      subject: string;
      html: string;
      text: string;
    };
    expect(body).toMatchObject({
      from: 'MiBohío <accounts@mibohio.org>',
      to: ['person@example.com'],
      subject: 'MiBohío - Verificación de cuenta',
    });
    expect(body.html).toContain('012345');
    expect(body.html).toContain(
      'https://mibohio.org/users/verify-redirect?userId=66f000000000000000000001&amp;otp=012345',
    );
    expect(body.text).toContain('Código: 012345');
  });
});

function createConfigService(
  values: Record<string, string>,
): ConfigService {
  return {
    get: (key: string, defaultValue?: string) =>
      values[key] ?? defaultValue,
  } as unknown as ConfigService;
}
