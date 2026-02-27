const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransporter({
  service: 'gmail', // or your email service
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASSWORD || 'your-app-password'
  }
});

// Send OTP email
const sendOTPEmail = async (email, otp, fullName) => {
  try {
    const mailOptions = {
      from: `"Smart City Portal" <${process.env.EMAIL_USER || 'noreply@smartcity.com'}>`,
      to: email,
      subject: 'Verify Your Email - Smart City Registration',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              border-radius: 10px;
              padding: 30px;
              color: white;
            }
            .otp-box {
              background: white;
              color: #333;
              padding: 20px;
              border-radius: 8px;
              text-align: center;
              margin: 20px 0;
            }
            .otp-code {
              font-size: 32px;
              font-weight: bold;
              letter-spacing: 8px;
              color: #667eea;
              margin: 10px 0;
            }
            .footer {
              margin-top: 20px;
              font-size: 12px;
              opacity: 0.8;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Welcome to Smart City Portal!</h2>
            <p>Hi ${fullName},</p>
            <p>Thank you for registering with Smart City Portal. To complete your registration, please verify your email address using the OTP below:</p>
            
            <div class="otp-box">
              <p style="margin: 0; font-size: 14px; color: #666;">Your OTP Code</p>
              <div class="otp-code">${otp}</div>
              <p style="margin: 0; font-size: 12px; color: #999;">Valid for 2 minutes</p>
            </div>
            
            <p><strong>Important:</strong></p>
            <ul>
              <li>This OTP is valid for 2 minutes only</li>
              <li>Do not share this OTP with anyone</li>
              <li>If you didn't request this, please ignore this email</li>
            </ul>
            
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
              <p>&copy; 2026 Smart City Portal. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ OTP email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending OTP email:', error);
    throw new Error('Failed to send OTP email');
  }
};

// Send welcome email after successful registration
const sendWelcomeEmail = async (email, fullName) => {
  try {
    const mailOptions = {
      from: `"Smart City Portal" <${process.env.EMAIL_USER || 'noreply@smartcity.com'}>`,
      to: email,
      subject: 'Welcome to Smart City Portal!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .container {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              border-radius: 10px;
              padding: 30px;
              color: white;
            }
            .button {
              display: inline-block;
              background: white;
              color: #667eea;
              padding: 12px 30px;
              border-radius: 5px;
              text-decoration: none;
              font-weight: bold;
              margin: 20px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>🎉 Welcome to Smart City Portal!</h2>
            <p>Hi ${fullName},</p>
            <p>Your registration is complete! You can now access all features of the Smart City Portal.</p>
            
            <p><strong>What you can do:</strong></p>
            <ul>
              <li>Report city issues with AI assistance</li>
              <li>Track your submitted tickets</li>
              <li>View city-wide issue map</li>
              <li>Get real-time updates on resolutions</li>
            </ul>
            
            <a href="http://localhost:3001/login" class="button">Login Now</a>
            
            <p>Thank you for being part of our smart city initiative!</p>
            
            <p style="margin-top: 30px; font-size: 12px; opacity: 0.8;">
              &copy; 2026 Smart City Portal. All rights reserved.
            </p>
          </div>
        </body>
        </html>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('✅ Welcome email sent to:', email);
  } catch (error) {
    console.error('❌ Error sending welcome email:', error);
    // Don't throw error - welcome email is not critical
  }
};

module.exports = {
  sendOTPEmail,
  sendWelcomeEmail
};
