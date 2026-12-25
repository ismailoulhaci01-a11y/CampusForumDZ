/**
 * Email / SMTP Provider Interface
 *
 * Pilot constraint (Firebase Spark plan):
 * Direct custom SMTP connections cannot be executed safely from a browser client
 * without exposing SMTP credentials. Therefore:
 *  - Password reset & standard email verification use Firebase Authentication's built-in mailer.
 *  - Custom university SMTP notifications (verification result emails, digests) require a
 *    trusted server-side runtime (e.g., approved Blaze Cloud Function or institution server).
 *  - This adapter NEVER reports a false "email sent" success when SMTP is unconfigured.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailDeliveryResult {
  sent: boolean;
  provider: 'firebase-auth' | 'smtp-unconfigured';
  reason?: string;
}

export interface EmailProviderStatus {
  smtpConfigured: boolean;
  firebaseAuthVerificationAvailable: boolean;
  missingEnvVars: string[];
}

export function getEmailProviderStatus(): EmailProviderStatus {
  return {
    smtpConfigured: false,
    firebaseAuthVerificationAvailable: true,
    missingEnvVars: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM_ADDRESS'],
  };
}

export async function dispatchCustomNotificationEmail(_message: EmailMessage): Promise<EmailDeliveryResult> {
  return {
    sent: false,
    provider: 'smtp-unconfigured',
    reason:
      'Custom SMTP delivery is disabled in the browser-only Spark pilot to prevent credential exposure. Use Firebase Authentication verification emails or configure a trusted server SMTP relay.',
  };
}
