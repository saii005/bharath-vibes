const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  register,
  login,
  getMe,
  setupTwoFactor,
  verifyTwoFactorSetup,
  verifyTwoFactorLogin,
  disableTwoFactor
} = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.post('/2fa/login', verifyTwoFactorLogin);

router.get('/me', authenticate, getMe);
router.post('/2fa/setup', authenticate, setupTwoFactor);
router.post('/2fa/verify', authenticate, verifyTwoFactorSetup);
router.post('/2fa/disable', authenticate, disableTwoFactor);

module.exports = router;
