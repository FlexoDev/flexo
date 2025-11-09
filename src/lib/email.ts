import nodemailer from "nodemailer";

// Create Gmail transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export function generateVerificationToken(): string {
  // Generate a random 6-digit code (100000 to 999999)
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function getVerificationExpiry(): Date {
  // Token expires in 7 days
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + 7);
  return expiry;
}

export async function sendVerificationEmail(
  email: string,
  code: string,
  username: string,
) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.error("Gmail credentials are not configured");
    throw new Error("Email service is not configured");
  }

  try {
    const info = await transporter.sendMail({
      from: `"FLEXO" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: "Verify your FLEXO account",
      html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verify your FLEXO account</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin:      0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px;">FLEXO</h1>
          </div>
          
          <div style="background: #ffffff; padding: 40px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h2 style="color: #1f2937; margin-top: 0;">Welcome to FLEXO, ${username}! 🎉</h2>
            
            <p style="color: #4b5563; font-size: 16px;">
              Thank you for signing up! To complete your registration and start sharing amazing wallpapers, 
              please verify your email address using the code below:
            </p>
            
            <div style="background: #f3f4f6; border-left: 4px solid #10b981; padding: 20px; margin: 30px 0; text-align: center;">
              <p style="color: #6b7280; margin: 0 0 10px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
              <p style="font-size: 36px; font-weight: bold; color: #10b981; margin: 0; letter-spacing: 8px; font-family: 'Courier New', monospace;">
                ${code}
              </p>
            </div>
            
            <p style="color: #6b7280; font-size: 14px;">
              This code will expire in 7 days. If you didn't create an account with FLEXO, 
              you can safely ignore this email.
            </p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            
            <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 0;">
              © ${new Date().getFullYear()} FLEXO. All rights reserved.
            </p>
          </div>
        </body>
      </html>
      `,
    });

    console.log("✅ Verification email sent successfully:", info.messageId);
    return true;
  } catch (error) {
    console.error("Error sending verification email:", error);
    throw error;
  }
}
