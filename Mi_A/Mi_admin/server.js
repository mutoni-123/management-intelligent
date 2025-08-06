// 📦 Required Modules
require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const mysql = require('mysql2/promise');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');

// 🚀 App Initialization
const app = express();
const port = process.env.ADMIN_PORT || 5000;

// ========== DATABASE CONNECTIONS ==========
const adminDB = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'mana_gement_intelligent',
  waitForConnections: true,
  connectionLimit: 10
});

const userDB = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

// ========== MIDDLEWARE ==========
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'adminsecret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,
    httpOnly: true,
    maxAge: 86400000,
    sameSite: 'lax'
  }
}));

// ========== STATIC FILES ==========
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/pages', express.static(path.join(__dirname, 'pages')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.use('/uploads/profiles', express.static(path.join(__dirname, '../Mi/public/uploads/profiles')));

// ========== REGISTER ==========
app.post('/api/register', async (req, res) => {
  const { username, password, role, phone } = req.body;
  if (!username || !password || !phone || !role) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const [result] = await adminDB.query(
      'INSERT INTO admins (username, password, role, phone) VALUES (?, ?, ?, ?)',
      [username, hash, role, phone]
    );

    req.session.admin = {
      id: result.insertId,
      username,
      role,
      phone,
      authenticated: true
    };

    const redirectPage = role === 'manager' ? '/pages/users-overview.html' : '/pages/dashboard.html';
    return res.json({ success: true, redirect: redirectPage });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Registration failed or username exists' });
  }
});

// ========== LOGIN ==========
app.post('/api/login', async (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'All fields including role are required' });
  }

  try {
    const [admins] = await adminDB.query('SELECT * FROM admins WHERE username = ?', [username]);
    if (!admins.length) return res.status(401).json({ error: 'Invalid credentials' });

    const admin = admins[0];
    if (admin.role !== role) return res.status(403).json({ error: `Access denied for role: ${role}` });

    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(401).json({ error: 'Wrong password' });

    req.session.admin = {
      id: admin.admin_id,
      username: admin.username,
      role: admin.role,
      phone: admin.phone,
      authenticated: true
    };

    const redirectPage = role === 'manager' ? '/pages/users-overview.html' : '/pages/dashboard.html';
    return res.json({ success: true, redirect: redirectPage });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
});

// ========== LOGOUT ==========
app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.redirect('/pages/login.html');
  });
});

// ========== ROUTE PROTECTION ==========
app.get('/pages/dashboard.html', (req, res) => {
  if (!req.session.admin?.authenticated || req.session.admin.role !== 'admin') {
    return res.redirect('/pages/login.html');
  }
  res.sendFile(path.join(__dirname, 'pages/dashboard.html'));
});

app.get('/pages/users-overview.html', (req, res) => {
  if (!req.session.admin?.authenticated || req.session.admin.role !== 'manager') {
    return res.redirect('/pages/login.html');
  }
  res.sendFile(path.join(__dirname, 'pages/users-overview.html'));
});

// ========== WITHDRAW REQUESTS ==========
app.get('/api/requests', async (req, res) => {
  if (!req.session.admin?.authenticated) return res.status(403).json({ error: 'Unauthorized' });

  try {
    const [requests] = await userDB.query(`
      SELECT wr.*, u.name 
      FROM withdraw_requests wr
      JOIN users u ON wr.user_id = u.user_id
      ORDER BY wr.created_at DESC
    `);
    
    res.json(requests);
  } catch (err) {
    console.error('Withdraw requests error:', err);
    res.status(500).json({ error: 'Failed to load requests' });
  }
});

app.post('/api/requests/:id/action', async (req, res) => {
  const { id } = req.params;
  const { action } = req.body;

  if (!req.session.admin?.authenticated) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  if (!['approved', 'declined'].includes(action)) {
    return res.status(400).json({ error: 'Invalid action' });
  }

  try {
    // Get request details
    const [requests] = await userDB.query(
      'SELECT wr.*, u.name, u.phone FROM withdraw_requests wr JOIN users u ON wr.user_id = u.user_id WHERE wr.id = ?',
      [id]
    );

    if (!requests.length) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const request = requests[0];

    // Update request status
    await userDB.query('UPDATE withdraw_requests SET status = ? WHERE id = ?', [action, id]);

    // If approved and the type is 'loan', add amount to user balance
    if (action === 'approved' && request.request_type === 'loan') {
      await userDB.query(
        'UPDATE users SET balance = balance + ? WHERE user_id = ?',
        [request.amount, request.user_id]
      );
    }

    // Send notification to user   

    const type = request.request_type.toLowerCase(); // normalize the type

    const message =
      action === 'approved'
        ? `Your ${type} request of ${Number(request.amount).toLocaleString()} RWF has been approved.`
        : `Your ${type} request of ${Number(request.amount).toLocaleString()} RWF was declined.`;

    await userDB.query(
      'INSERT INTO notifications (sender, receiver, message) VALUES (?, ?, ?)',
      [req.session.admin.username, request.user_id, message]
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Withdraw action error:', err);
    res.status(500).json({ error: 'Action failed' });
  }
});


// ========== SEND NOTIFICATION ==========
app.post('/api/notifications', async (req, res) => {
  if (!req.session.admin?.authenticated) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const { sender, receiver, message } = req.body;
  if (!sender || !receiver || !message) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    await userDB.query(
      'INSERT INTO notifications (sender, receiver, message) VALUES (?, ?, ?)',
      [sender, receiver, message]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Notification error:', err);
    res.status(500).json({ error: 'Failed to send notification' });
  }
});

// ========== MANAGER USER OVERVIEW ==========
app.get('/api/users/overview', async (req, res) => {
  if (!req.session.admin?.authenticated || req.session.admin.role !== 'manager') {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  try {
    const [users] = await userDB.query('SELECT name, phone, balance FROM users');
    const totalUsers = users.length;
    const totalBalance = users.reduce((sum, u) => sum + Number(u.balance), 0);
    res.json({ success: true, users, totalUsers, totalBalance });
  } catch (err) {
    console.error('User overview error:', err);
    res.status(500).json({ error: 'Failed to load users' });
  }
});

// ========== ADMIN: USER DETAILS ==========
app.get('/api/users/details', async (req, res) => {
  if (!req.session.admin?.authenticated) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  try {
    const [results] = await userDB.query(`
      SELECT user_id, name, phone, id_number, reg_number, college, faculty, profile_image, status
      FROM users
      ORDER BY created_at DESC
    `);

    const usersWithImagePath = results.map(user => ({
      ...user,
      profile_image: user.profile_image ? user.profile_image.split('/').pop() : null
    }));

    res.json({ success: true, data: usersWithImagePath });
  } catch (err) {
    console.error('Error fetching detailed users:', err);
    res.status(500).json({ error: 'Failed to load detailed users' });
  }
});

// ========== DELETE USER ==========
app.delete('/api/user/:id', async (req, res) => {
  if (!req.session.admin?.authenticated) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  try {
    const [result] = await userDB.query('DELETE FROM users WHERE user_id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// ========== GET SINGLE USER ==========
app.get('/api/user/:id', async (req, res) => {
  if (!req.session.admin?.authenticated) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  try {
    const [users] = await userDB.query(`
      SELECT user_id, name, phone, id_number, reg_number, college, faculty, profile_image, password, balance, status, created_at 
      FROM users 
      WHERE user_id = ?
    `, [req.params.id]);

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    if (user.profile_image) {
      user.profile_image = `/uploads/profiles/${path.basename(user.profile_image)}`;
    }

    res.json({ success: true, user });
  } catch (err) {
    console.error('Fetch user error:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// ========== CATCH-ALL ==========
app.get('*', (req, res) => {
  res.redirect('/pages/login.html');
});

// ========== START SERVER ==========
app.listen(port, () => {
  console.log(`🛠️ Admin panel running at http://localhost:${port}`);
});
