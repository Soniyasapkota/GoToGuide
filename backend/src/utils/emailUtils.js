const nodemailer = require('nodemailer');
const crypto = require('crypto');



// Generate email verification token
const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Generate token expiry (24 hours from now)
const generateTokenExpiry = () => {
  return new Date(Date.now() + 24 * 60 * 60 * 1000);
};


const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: false, // true only for port 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Verify transporter on startup
const verifyEmailConfig = async () => {
  try {
    await transporter.verify();
    console.log('📧 Email server is ready to send messages');
  } catch (error) {
    console.error('❌ Email configuration error:', error.message);
  }
};



// Send email verification
const sendVerificationEmail = async (email, name, token) => {
  const verificationUrl = `${process.env.CLIENT_URL}/verify-email/${token}`;

  const mailOptions = {
    from: process.env.EMAIL_FROM || `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Verify Your Email - GoToGuide',
    html: `
      <h2>Welcome to GoToGuide, ${name}!</h2>
      <p>Please verify your email address by clicking the link below:</p>
      <p>
        <a href="${verificationUrl}" target="_blank"
           style="display:inline-block;padding:10px 16px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px;">
          Verify Email
        </a>
      </p>
      <p>This link will expire in 24 hours.</p>
      <p>If you did not create this account, please ignore this email.</p>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Verification email sent to ${email}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('❌ Failed to send verification email:', error.message);
    throw error;
  }
};

// Send guide verification request to admin
const sendGuideVerificationNotification = async (guideName, guideEmail) => {
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!adminEmail) {
    console.warn('⚠️ ADMIN_EMAIL not set. Skipping guide notification email.');
    return false;
  }

  const mailOptions = {
    from: process.env.EMAIL_FROM || `"GoToGuide" <${process.env.EMAIL_USER}>`,
    to: adminEmail,
    subject: 'New Guide Verification Request - GoToGuide',
    html: `
      <h2>New Guide Registration</h2>
      <p>A new guide has registered and is awaiting verification.</p>
      <ul>
        <li><strong>Name:</strong> ${guideName}</li>
        <li><strong>Email:</strong> ${guideEmail}</li>
      </ul>
      <p>Please log in to the admin panel to review documents.</p>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`📨 Guide verification email sent to admin: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('❌ Failed to notify admin:', error.message);
    throw error;
  }
};

module.exports = {
  generateVerificationToken,
  generateTokenExpiry,
  sendVerificationEmail,
  sendGuideVerificationNotification,
  verifyEmailConfig,
};
