const BRAND_ORANGE = '#FFAC4D';
const BRAND_BROWN = '#8D5B36';

export interface RenderedAuthEmail {
  subject: string;
  html: string;
  text: string;
}

export class EmailTemplateRenderer {
  passwordReset(input: { resetUrl: string }): RenderedAuthEmail {
    const actionUrl = safeActionUrl(input.resetUrl);
    const button = actionUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="background:${BRAND_ORANGE};border-radius:8px;"><a href="${escapeAttribute(actionUrl)}" style="display:inline-block;padding:13px 20px;color:#3D2514;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;text-decoration:none;">Cambiar contraseña</a></td></tr></table>`
      : '';

    return {
      subject: 'MiBohío - Cambiar la contraseña',
      html: `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body style="margin:0;padding:0;background:#FAFAFA;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FAFAFA;"><tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#FFFFFF;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:24px 28px;background:${BRAND_BROWN};color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:700;letter-spacing:.2px;">Mi Bohío</td></tr>
        <tr><td style="padding:32px 28px 24px;font-family:Arial,Helvetica,sans-serif;">
          <h1 style="margin:0 0 16px;color:${BRAND_BROWN};font-size:26px;line-height:34px;font-weight:700;">Cambia tu contraseña</h1>
          <p style="margin:0 0 24px;color:#3D3D3D;font-size:16px;line-height:24px;">Recibimos una solicitud para cambiar la contraseña de tu cuenta. Usa el botón para continuar. Este enlace vence en 60 minutos.</p>
          ${button}
          <p style="margin:24px 0 0;color:#666666;font-size:14px;line-height:21px;">Si no solicitaste este cambio, puedes ignorar este correo.</p>
        </td></tr>
        <tr><td style="padding:20px 28px;background:#FFF8F0;border-top:1px solid #FFE6C8;color:#777777;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;">Este es un correo automático de Mi Bohío. Por favor, no respondas a este mensaje.</td></tr>
      </table>
    </td></tr></table>
  </body>
</html>`,
      text: `Cambia tu contraseña de Mi Bohío\n\nContinúa aquí: ${input.resetUrl}\n\nEl enlace vence en 60 minutos. Si no solicitaste este cambio, puedes ignorar este correo.\n\nEste es un correo automático de Mi Bohío. Por favor, no respondas a este mensaje.`,
    };
  }

  accountVerification(input: {
    verificationUrl: string;
    otp: string;
  }): RenderedAuthEmail {
    const otp = escapeHtml(input.otp);
    const actionUrl = safeActionUrl(input.verificationUrl);
    const button = actionUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="background:${BRAND_ORANGE};border-radius:8px;"><a href="${escapeAttribute(actionUrl)}" style="display:inline-block;padding:13px 20px;color:#3D2514;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;text-decoration:none;">Verificar mi cuenta</a></td></tr></table>`
      : '';

    return {
      subject: 'MiBohío - Verificación de cuenta',
      html: `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
  </head>
  <body style="margin:0;padding:0;background:#FAFAFA;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FAFAFA;"><tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#FFFFFF;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:24px 28px;background:${BRAND_BROWN};color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:700;letter-spacing:.2px;">Mi Bohío</td></tr>
        <tr><td style="padding:32px 28px 24px;font-family:Arial,Helvetica,sans-serif;">
          <h1 style="margin:0 0 16px;color:${BRAND_BROWN};font-size:26px;line-height:34px;font-weight:700;">Verifica tu cuenta</h1>
          <p style="margin:0 0 20px;color:#3D3D3D;font-size:16px;line-height:24px;">Bienvenido a Mi Bohío. Usa este código para confirmar tu correo electrónico:</p>
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto 24px;"><tr><td style="background:#FFF4E7;border:1px solid #FFD7A4;border-radius:10px;padding:16px 24px;color:${BRAND_BROWN};font-family:Arial,Helvetica,sans-serif;font-size:30px;font-weight:700;letter-spacing:6px;">${otp}</td></tr></table>
          <p style="margin:0 0 24px;color:#666666;font-size:14px;line-height:21px;">El código vence en 15 minutos. Si no creaste una cuenta, puedes ignorar este correo.</p>
          ${button}
        </td></tr>
        <tr><td style="padding:20px 28px;background:#FFF8F0;border-top:1px solid #FFE6C8;color:#777777;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;">Este es un correo automático de Mi Bohío. Por favor, no respondas a este mensaje.</td></tr>
      </table>
    </td></tr></table>
  </body>
</html>`,
      text: `Verifica tu cuenta de Mi Bohío\n\nCódigo: ${input.otp}\n\nVerifica tu cuenta: ${input.verificationUrl}\n\nEl código vence en 15 minutos. Si no creaste una cuenta, puedes ignorar este correo.\n\nEste es un correo automático de Mi Bohío. Por favor, no respondas a este mensaje.`,
    };
  }
}

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttribute(value: string): string {
  return escapeHtml(value);
}

function safeActionUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return ['https:', 'http:', 'org.mibohio.app:'].includes(url.protocol)
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}
