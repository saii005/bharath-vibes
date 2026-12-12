const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Progress = require('../models/Progress');

/**
 * authenticate
 * Verifies the JWT, loads the user, and attaches it to req.user.
 * Every other middleware in this file assumes req.user already exists,
 * so mount this first on any protected route.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    if (!token) return res.status(401).json({ message: 'No token provided.' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid or inactive account.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Authentication failed.' });
  }
};

/**
 * requireRole(['teacher'])
 * Strict allow-list. Use this on anything that only one exact tier should
 * touch — course CRUD, grading, hosting live sessions.
 */
const requireRole = (allowedRoles = []) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated.' });
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ message: `Access denied for role '${req.user.role}'.` });
  }
  next();
};

/**
 * requireParentOrTeacher
 * Route must include :studentId. A parent may only view a child listed in
 * their own `children` array — this is the check that stops Parent A from
 * ever seeing Parent B's kid's grades. Teachers/admins pass through here;
 * if you need to scope a teacher to only *their own* cohort's students,
 * add that check inside the route handler using req.user.cohorts.
 */
const requireParentOrTeacher = async (req, res, next) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Not authenticated.' });

    const { studentId } = req.params;
    if (!studentId) return res.status(400).json({ message: 'studentId param is required.' });

    if (req.user.role === 'teacher' || req.user.role === 'admin') {
      return next();
    }

    if (req.user.role === 'parent') {
      const isLinkedChild = req.user.children.some(
        (childId) => childId.toString() === studentId
      );
      if (!isLinkedChild) {
        return res.status(403).json({ message: 'You can only view your own linked child.' });
      }
      return next();
    }

    return res.status(403).json({ message: 'Only parents or teachers may access this resource.' });
  } catch (err) {
    return res.status(500).json({ message: 'Authorization check failed.' });
  }
};

/**
 * requireActiveKidSession
 * Gate placed in front of lesson-content routes. A kid past their parent-set
 * lock hour, or past their daily minutes budget, gets a friendly 403 instead
 * of the lesson payload. Non-kid roles skip straight through — this middleware
 * only ever restricts Level 1 accounts.
 */
const requireActiveKidSession = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'kid') return next();

    const { dailyTimeLimitMinutes, lockAfterHour } = req.user.parentalControls;

    // 1) Lock-after-hour check
    const now = new Date();
    const [lockHour, lockMinute] = lockAfterHour.split(':').map(Number);
    const lockTime = new Date(now);
    lockTime.setHours(lockHour, lockMinute, 0, 0);
    if (now >= lockTime) {
      return res.status(403).json({
        message: 'Learning is locked for today. Ask a parent to adjust your schedule.'
      });
    }

    // 2) Daily time-limit check
    const today = now.toISOString().slice(0, 10);
    const progress = await Progress.findOne({ student: req.user._id, screenTimeDate: today });
    const minutesUsedToday = progress ? progress.totalScreenTimeMinutesToday : 0;

    if (minutesUsedToday >= dailyTimeLimitMinutes) {
      return res.status(403).json({
        message: 'Daily screen time limit reached. Great job learning today!'
      });
    }

    next();
  } catch (err) {
    return res.status(500).json({ message: 'Session check failed.' });
  }
};

module.exports = { authenticate, requireRole, requireParentOrTeacher, requireActiveKidSession };