export const AUTH_EMAIL_SENDER_PORT = Symbol('AUTH_EMAIL_SENDER_PORT');

export interface AuthEmailSenderPort {
  sendVerification(input: {
    userId: string;
    email: string;
    otp: string;
  }): Promise<void>;
  sendPasswordReset(input: {
    userId: string;
    email: string;
    token: string;
  }): Promise<void>;
}
