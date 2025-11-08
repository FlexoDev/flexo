import crypto from "crypto";

export function generateVerificationToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function getVerificationExpiry(): Date {
  // Token expires in 7 days
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + 7);
  return expiry;
}

export async function sendVerificationEmail(
  email: string,
  token: string,
  username: string,
) {
  const verificationUrl = `${process.env.NEXTAUTH_URL}/api/auth/verify-email?token=${token}`;

  // For now, we'll just log the email content
  // You can integrate with a service like Resend, SendGrid, or AWS SES later
  console.log("=== VERIFICATION EMAIL ===");
  console.log(`To: ${email}`);
  console.log(`Subject: Verify your FLEXO account`);
  console.log(`
Hello ${username},

Welcome to FLEXO! Please verify your email address by clicking the link below:

${verificationUrl}

This link will expire in 7 days. If you didn't create an account, you can safely ignore this email.

Thanks,
The FLEXO Team
  `);
  console.log("==========================");

  // TODO: Integrate with email service
  // Example with Resend:
  // const resend = new Resend(process.env.RESEND_API_KEY);
  // await resend.emails.send({
  //   from: 'FLEXO <noreply@flexo.app>',
  //   to: email,
  //   subject: 'Verify your FLEXO account',
  //   html: `<p>Hello ${username},</p>...`
  // });

  return true;
}
