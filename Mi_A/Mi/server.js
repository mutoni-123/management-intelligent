require('dotenv').config();
const express = require('express');
const path = require('path');
const mysql = require('mysql2/promise');
const bodyParser = require('body-parser');
const session = require('express-session');
const bcrypt = require('bcrypt');
const axios = require('axios');
const multer = require('multer');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const nodemailer = require('nodemailer');

const mailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function sendResetCodeEmail(email, code) {
  const mailOptions = {
    from: `"Mi Banking" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: '🔐 Your Mi Banking Reset Code',
    text: `Hello,\n\nYour OTP for password reset is: ${code}\n\nIf you did not request this, ignore this email.`
  };

  await mailTransporter.sendMail(mailOptions);
  console.log(`✅ Email sent to ${email}`);
}

const app = express();
const port = process.env.PORT || 3000;

// Configure file upload storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'public/uploads/profiles');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

async function testDatabaseConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Connected to MySQL');
    connection.release();
  } catch (err) {
    console.error('❌ Database connection failed:', err);
    process.exit(1);
  }
}

const twilio = require('twilio');
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

async function sendResetCodeSMS(phone, resetCode) {
  try {
    await twilioClient.messages.create({
      body: `🔐 Your Mi Banking reset code is: ${resetCode}`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone
    });
    console.log(`✅ Reset code sent to ${phone}`);
  } catch (err) {
    console.error('❌ Twilio error:', err.response?.data || err.message);
    throw err;
  }
}

async function initializeServer() {
  await testDatabaseConnection();

  app.use(bodyParser.json());
  app.use(bodyParser.urlencoded({ extended: true }));

  app.use(session({
    secret: process.env.SESSION_SECRET || 'defaultsecret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: 'lax'
    }
  }));

  app.use(express.static(path.join(__dirname, 'public')));
  app.use('/assets', express.static(path.join(__dirname, 'assets')));

  // Check user session
  app.get('/api/check-auth', (req, res) => {
    if (req.session.user?.authenticated) {
      return res.json({ success: true, user: req.session.user });
    }
    return res.status(401).json({ success: false, error: 'Not authenticated' });
  });

  // Login with improved error messages
  app.post('/api/login', async (req, res) => {
    const { phone, password } = req.body;
    
    if (!phone || !password) {
      return res.status(400).json({ 
        success: false, 
        error: 'Phone number and password are required' 
      });
    }

    try {
      const [users] = await pool.query('SELECT * FROM users WHERE phone = ?', [phone]);
      
      // Check if user exists
      if (!users.length) {
        return res.status(401).json({ 
          success: false, 
          error: 'User not found. Please check your phone number.' 
        });
      }

      const user = users[0];
      const match = await bcrypt.compare(password, user.password);
      
      // Check if password matches
      if (!match) {
        return res.status(401).json({ 
          success: false, 
          error: 'Incorrect password. Please try again.' 
        });
      }

      // Successful login
      req.session.user = {
        id: user.user_id,
        phone: user.phone,
        name: user.name,
        balance: user.balance,
        profile_image: user.profile_image,
        authenticated: true
      };

      return res.json({ 
        success: true, 
        redirect: '/dashboard',
        user: {
          name: user.name,
          balance: user.balance,
          profile_image: user.profile_image
        }
      });

    } catch (err) {
      console.error('Login error:', err);
      return res.status(500).json({ 
        success: false, 
        error: 'An error occurred during login. Please try again later.' 
      });
    }
  });

  // Register with additional fields and file upload
  app.post('/api/register', upload.single('profile_image'), async (req, res) => {
    const { name, phone, id_number, reg_number, college, faculty, email, password } = req.body;

    
    if (!name || !phone || !id_number || !reg_number || !college || !faculty || !password) {
      // Delete uploaded file if validation fails
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ success: false, error: 'All fields are required' });
    }

    try {
      const [existing] = await pool.query('SELECT * FROM users WHERE phone = ? OR id_number = ? OR reg_number = ?', 
        [phone, id_number, reg_number]);
      
      if (existing.length > 0) {
        let error = '';
        if (existing.some(u => u.phone === phone)) {
          error = 'Phone number already registered';
        } else if (existing.some(u => u.id_number === id_number)) {
          error = 'ID number already registered';
        } else {
          error = 'Registration number already registered';
        }
        
        // Delete uploaded file if user exists
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ success: false, error });
      }

      const hash = await bcrypt.hash(password, 10);
      const profileImage = req.file ? `/uploads/profiles/${req.file.filename}` : null;

      const [result] =await pool.query(
        `INSERT INTO users 
        (name, phone, email, id_number, reg_number, college, faculty, password, profile_image, balance, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NOW())`,
        [name, phone, email, id_number, reg_number, college, faculty, hash, profileImage]
      );
      

      req.session.user = {
        id: result.insertId,
        phone,
        name,
        profile_image: profileImage,
        balance: 0,
        authenticated: true
      };

      return res.json({ success: true, redirect: '/dashboard' });
    } catch (err) {
      console.error('Registration error:', err);
      // Delete uploaded file if error occurs
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({ success: false, error: 'Registration failed. Please try again.' });
    }
  });

  // Forgot password
  app.post('/api/forgot-password', async (req, res) => {
    const { phone } = req.body;
    try {
      const [users] = await pool.query('SELECT * FROM users WHERE phone = ?', [phone]);
      if (!users.length) return res.status(404).json({ success: false, error: 'User not found' });

      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      req.session.resetCode = resetCode;
      req.session.resetPhone = phone;

      await sendResetCodeEmail(users[0].email, resetCode); // assuming your DB has `email`

      return res.json({ success: true, message: 'OTP sent', redirect: '/reset-code.html' });
    } catch (err) {
      console.error('Forgot password error:', err);
      return res.status(500).json({ success: false, error: 'Failed to send SMS. Please try again.' });
    }
  });

  // Reset verification
  app.post('/api/verify-reset-code', (req, res) => {
    const { code } = req.body;
    if (!code) return res.status(400).json({ success: false, error: 'Verification code is required' });
    
    if (code === req.session.resetCode) {
      return res.json({ success: true, redirect: '/reset-password.html' });
    }
    return res.status(400).json({ 
      success: false, 
      error: 'Incorrect verification code. Please try again.' 
    });
  });

  app.post('/api/reset-password', async (req, res) => {
    const { code, newPassword } = req.body;
    
    if (!code || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        error: 'Verification code and new password are required' 
      });
    }

    if (code !== req.session.resetCode || !req.session.resetPhone) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid or expired verification code' 
      });
    }

    try {
      const hash = await bcrypt.hash(newPassword, 10);
      await pool.query('UPDATE users SET password = ? WHERE phone = ?', [hash, req.session.resetPhone]);

      delete req.session.resetCode;
      delete req.session.resetPhone;

      return res.json({ 
        success: true, 
        message: 'Password updated successfully',
        redirect: '/login'
      });
    } catch (err) {
      console.error('Reset password error:', err);
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to reset password. Please try again.' 
      });
    }
  });

  // Withdraw Page (with (X) button)
  app.get('/withdraw', (req, res) => {
    if (!req.session.user?.authenticated) return res.redirect('/login');
    const phone = req.session.user.phone;

    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Withdraw | Mi</title>
        <link rel="stylesheet" href="../styles/withdraw.css">
        <link rel="shortcut icon" href="../assets/logo/Mi_system.jpeg" type="image/x-icon">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
      </head>
      <body>
        <div class="withdraw-wrapper">
          <a class="close-btn" href="/dashboard" title="Back to Dashboard">&times;</a>
          <div class="withdraw-card">
            <div class="left-panel">
              <img src="../../assets/money/download.jpeg" alt="Mi Logo" class="mi-logo" />
              <h3>Management Intelligent Services</h3>
              <p>Fast and secure money withdrawal and loan services at your fingertips</p>
              <div class="contact-icons">
                <a href="tel:+250795080659" title="Call us"><i class="fas fa-phone"></i></a>
                <a href="mailto:ishamidushimeherve@gmail.com" title="Email us"><i class="fas fa-envelope"></i></a>
                <a href="https://wa.me/250795080659" title="WhatsApp us"><i class="fab fa-whatsapp"></i></a>
              </div>
            </div>
            <div class="right-panel">
              <h2>Withdraw / Loan Request</h2>
              <div id="withdraw-message" class="form-message"></div>
              <form id="withdrawForm">
                <div class="form-group">
                  <label for="withdraw-phone"><i class="fas fa-phone"></i> Your Number</label>
                  <input type="tel" id="withdraw-phone" value="${phone}" readonly />
                </div>
                <div class="form-group">
                  <label for="withdraw-message-text"><i class="fas fa-comment-dollar"></i> Amount (RWF)</label>
                  <textarea id="withdraw-message-text" placeholder="Enter the amount you want to withdraw or loan request details..." rows="5" required></textarea>
                </div>
                <button type="submit" class="submit-btn">
                  <i class="fas fa-paper-plane"></i> Send Request
                </button>
              </form>
            </div>
          </div>
        </div>
        <script src="../scripts/withdraw.js" defer></script>
      </body>
      </html>
    `);
  });

  // Withdraw API
  app.post('/api/request-withdraw', async (req, res) => {
    const { phone, message } = req.body;

    if (!req.session.user?.authenticated || phone !== req.session.user.phone || !message) {
      return res.status(400).json({ success: false, error: 'Invalid request' });
    }

    try {
      await pool.query(
        'INSERT INTO withdraw_requests (user_id, phone, message, status, created_at) VALUES (?, ?, ?, ?, NOW())',
        [req.session.user.id, phone, message, 'pending']
      );
      return res.json({ success: true, message: 'Request sent successfully' });
    } catch (err) {
      console.error('Withdraw error:', err);
      return res.status(500).json({ success: false, error: 'Server error while submitting request' });
    }
  });

  // Other static routes
  app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public/index.html')));
  app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'public/pages/login.html')));
  app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'public/pages/register.html')));
  app.get('/forgot-password', (req, res) => res.sendFile(path.join(__dirname, 'public/pages/forgot-password.html')));
  app.get('/reset-code.html', (req, res) => res.sendFile(path.join(__dirname, 'public/pages/reset-code.html')));
  app.get('/reset-password.html', (req, res) => res.sendFile(path.join(__dirname, 'public/pages/reset-password.html')));

  app.get('/dashboard', (req, res) => {
    if (!req.session.user?.authenticated) return res.redirect('/login');
    res.sendFile(path.join(__dirname, 'public/pages/dashboard.html'));
  });

  app.get('/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.redirect('/login');
    });
  });

  app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
  });
}

initializeServer().catch(err => {
  console.error('Startup error:', err);
  process.exit(1);
});