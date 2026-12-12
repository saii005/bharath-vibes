const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const User = require('../models/User');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const signTemp2FAToken = (user) =>
  jwt.sign({ id: user._id, purpose: '2fa' }, process.env.JWT_SECRET, { expiresIn: '5m' });

const serializeUser = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl || user.gamification?.avatarUrl || '',
  twoFactorEnabled: Boolean(user.twoFactor?.enabled)
});

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, role = 'parent', parentId } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered.' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashed,
      role,
      parentId: role === 'kid' ? parentId : undefined,
      gamification: role === 'kid' ? {
        stars: 0,
        xp: 0,
        avatarUrl: '/avatars/default.png',
        badges: ['first_step']
      } : undefined,
      parentalControls: role === 'kid' ? {
        dailyTimeLimitMinutes: 60,
        lockAfterHour: '20:00'
      } : undefined
    });

    // Keep the parent's children[] in sync when a kid registers under them
    if (role === 'kid' && parentId) {
      await User.findByIdAndUpdate(parentId, { $addToSet: { children: user._id } });
    }

    res.status(201).json({
      token: signToken(user),
      user: serializeUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed.', error: err.message });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password, totpCode } = req.body;

    const user = await User.findOne({ email: email ? email.toLowerCase() : '' }).select('+password +twoFactor.secret');
    if (!user) return res.status(401).json({ message: 'Invalid credentials.' });
    if (!user.isActive) return res.status(403).json({ message: 'This account has been deactivated.' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials.' });

    if (user.twoFactor?.enabled) {
      if (totpCode) {
        const verified = speakeasy.totp.verify({
          secret: user.twoFactor.secret,
          encoding: 'base32',
          token: String(totpCode).trim(),
          window: 1
        });
        if (!verified) {
          return res.status(401).json({ message: 'Invalid 2FA verification code.' });
        }
      } else {
        return res.json({
          requires2FA: true,
          tempToken: signTemp2FAToken(user),
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
          }
        });
      }
    }

    res.json({
      token: signToken(user),
      user: serializeUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed.', error: err.message });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({ user: serializeUser(req.user) });
};

// POST /api/auth/2fa/setup
exports.setupTwoFactor = async (req, res) => {
  try {
    const secret = speakeasy.generateSecret({
      name: `Bharath Vibes (${req.user.email})`,
      issuer: 'Bharath Vibes'
    });

    await User.findByIdAndUpdate(req.user._id, {
      $set: { 'twoFactor.tempSecret': secret.base32 }
    });

    const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      qrCodeDataUrl,
      manualEntryKey: secret.base32
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate 2FA secret.', error: err.message });
  }
};

// POST /api/auth/2fa/verify
exports.verifyTwoFactorSetup = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ message: '6-digit verification code is required.' });

    const user = await User.findById(req.user._id).select('+twoFactor.tempSecret');
    const tempSecret = user?.twoFactor?.tempSecret;
    if (!tempSecret) {
      return res.status(400).json({ message: 'Please initiate 2FA setup first.' });
    }

    const verified = speakeasy.totp.verify({
      secret: tempSecret,
      encoding: 'base32',
      token: String(code).trim(),
      window: 1
    });

    if (!verified) {
      return res.status(400).json({ message: 'Invalid verification code. Please try again.' });
    }

    user.twoFactor.enabled = true;
    user.twoFactor.secret = tempSecret;
    user.twoFactor.tempSecret = '';
    await user.save();

    res.json({ message: 'Two-factor authentication enabled!', twoFactorEnabled: true });
  } catch (err) {
    res.status(500).json({ message: 'Failed to verify 2FA setup.', error: err.message });
  }
};

// POST /api/auth/2fa/login
exports.verifyTwoFactorLogin = async (req, res) => {
  try {
    const { tempToken, code } = req.body;
    if (!tempToken || !code) {
      return res.status(400).json({ message: 'tempToken and 6-digit code are required.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: '2FA session expired. Please sign in again.' });
    }

    if (decoded.purpose !== '2fa') {
      return res.status(401).json({ message: 'Invalid 2FA token.' });
    }

    const user = await User.findById(decoded.id).select('+twoFactor.secret');
    if (!user || !user.twoFactor?.enabled) {
      return res.status(401).json({ message: '2FA is not active for this account.' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactor.secret,
      encoding: 'base32',
      token: String(code).trim(),
      window: 1
    });

    if (!verified) {
      return res.status(401).json({ message: 'Invalid 6-digit verification code.' });
    }

    res.json({
      token: signToken(user),
      user: serializeUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: '2FA login verification failed.', error: err.message });
  }
};

// POST /api/auth/2fa/disable
exports.disableTwoFactor = async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id).select('+twoFactor.secret');
    if (!user?.twoFactor?.enabled) {
      return res.status(400).json({ message: '2FA is not currently enabled.' });
    }

    if (code) {
      const verified = speakeasy.totp.verify({
        secret: user.twoFactor.secret,
        encoding: 'base32',
        token: String(code).trim(),
        window: 1
      });
      if (!verified) {
        return res.status(401).json({ message: 'Invalid 2FA code.' });
      }
    } else {
      return res.status(400).json({ message: 'Current 6-digit 2FA code is required to disable 2FA.' });
    }

    user.twoFactor.enabled = false;
    user.twoFactor.secret = '';
    user.twoFactor.tempSecret = '';
    await user.save();

    res.json({ message: 'Two-factor authentication disabled.', twoFactorEnabled: false });
  } catch (err) {
    res.status(500).json({ message: 'Failed to disable 2FA.', error: err.message });
  }
};
