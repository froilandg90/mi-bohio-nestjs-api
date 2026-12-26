import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthEmailDeliveryFailedError } from '../../../../domain/errors/auth.errors.js';
import type { AuthEmailSenderPort } from '../../../../application/ports/out/auth-email-sender.port.js';
import { EmailTemplateRenderer } from './email-template.renderer.js';

@Injectable()
export class ResendAuthEmailAdapter implements AuthEmailSenderPort {
  constructor(
    private readonly configService: ConfigService,
    private readonly emailTemplateRenderer: EmailTemplateRenderer,
  ) {}

  async sendVerification(input: {
    userId: string;
    email: string;
    otp: string;
  }): Promise<void> {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (!apiKey) {
      throw new AuthEmailDeliveryFailedError();
    }

    const appLinkBaseUrl = this.configService.get<string>(
      'APP_LINK_BASE_URL',
      'https://mibohio.org',
    );
    const baseUrl = appLinkBaseUrl.replace(/\/+$/, '');
    const verificationUrl = `${baseUrl}/users/verify-redirect?${new URLSearchParams(
      { userId: input.userId, otp: input.otp },
    )}`;
    const message = this.emailTemplateRenderer.accountVerification({
      otp: input.otp,
      verificationUrl,
    });
    const apiBaseUrl = this.configService
      .get<string>('RESEND_API_BASE_URL', 'https://api.resend.com')
      .replace(/\/+$/, '');
    const from = `MiBohío <${this.configService.get<string>(
      'EMAIL_FROM',
      'onboarding@resend.dev',
    )}>`;

    try {
      const response = await fetch(`${apiBaseUrl}/emails`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [input.email],
          subject: 'MiBohío - Verificación de cuenta',
          html: message.html,
          text: message.text,
        }),
      });

      if (!response.ok) {
        throw new Error(`Resend returned ${response.status}`);
      }
    } catch {
      throw new AuthEmailDeliveryFailedError();
    }
  }

  async sendPasswordReset(input: {
    userId: string;
    email: string;
    token: string;
  }): Promise<void> {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (!apiKey) {
      throw new AuthEmailDeliveryFailedError();
    }

    const appLinkBaseUrl = this.configService.get<string>(
      'APP_LINK_BASE_URL',
      'https://mibohio.org',
    );
    const resetUrl = `${appLinkBaseUrl.replace(/\/+$/, '')}/users/change-password-redirect?${new URLSearchParams(
      { userId: input.userId, token: input.token },
    )}`;
    const message = this.emailTemplateRenderer.passwordReset({ resetUrl });
    const apiBaseUrl = this.configService
      .get<string>('RESEND_API_BASE_URL', 'https://api.resend.com')
      .replace(/\/+$/, '');
    const from = `MiBohío <${this.configService.get<string>(
      'EMAIL_FROM',
      'onboarding@resend.dev',
    )}>`;

    try {
      const response = await fetch(`${apiBaseUrl}/emails`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [input.email],
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      });

      if (!response.ok) {
        throw new Error(`Resend returned ${response.status}`);
      }
    } catch {
      throw new AuthEmailDeliveryFailedError();
    }
  }
}
