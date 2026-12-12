const User = require('../models/User');
const Course = require('../models/Course');
const Cohort = require('../models/Cohort');
const Progress = require('../models/Progress');
const Invoice = require('../models/Invoice');

// GET /api/admin/overview
exports.getOverview = async (req, res) => {
  try {
    const [users, totalCourses, totalCohorts, progressDocs, paidInvoices] = await Promise.all([
      User.find({}).select('role isActive'),
      Course.countDocuments({}),
      Cohort.countDocuments({}),
      Progress.find({}).select('submissions'),
      Invoice.find({ status: 'paid' }).populate('user', 'name email').sort({ createdAt: -1 })
    ]);

    const roleCounts = { kid: 0, parent: 0, teacher: 0, admin: 0 };
    let activeUsers = 0;
    users.forEach((u) => {
      if (roleCounts[u.role] !== undefined) roleCounts[u.role]++;
      if (u.isActive) activeUsers++;
    });

    const totalSubmissions = progressDocs.reduce((acc, p) => acc + (p.submissions?.length || 0), 0);
    const totalRevenueCents = paidInvoices.reduce((acc, inv) => acc + (inv.amountCents || 0), 0);

    res.json({
      totalUsers: users.length,
      activeUsers,
      roleCounts,
      totalCourses,
      totalCohorts,
      totalSubmissions,
      totalRevenueCents,
      recentInvoices: paidInvoices.slice(0, 10)
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load admin overview.', error: err.message });
  }
};

// GET /api/admin/users
exports.listUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const filter = {};
    if (role && role !== 'all') filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(filter)
      .select('name email role isActive avatarUrl gamification subscription twoFactor.enabled createdAt')
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Failed to list platform users.', error: err.message });
  }
};

// PATCH /api/admin/users/:userId/status
exports.updateUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive, role } = req.body;

    if (String(userId) === String(req.user._id) && isActive === false) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
    }

    const updates = {};
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (role && ['kid', 'parent', 'teacher', 'admin'].includes(role)) updates.role = role;

    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).select('name email role isActive avatarUrl');

    if (!updated) return res.status(404).json({ message: 'User not found.' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update user.', error: err.message });
  }
};

// GET /api/admin/courses
exports.listCourses = async (req, res) => {
  try {
    const courses = await Course.find({})
      .populate('teacher', 'name email')
      .sort({ createdAt: -1 });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load courses.', error: err.message });
  }
};

// PATCH /api/admin/courses/:courseId/publish
exports.toggleCoursePublish = async (req, res) => {
  try {
    const { isPublished } = req.body;
    const course = await Course.findByIdAndUpdate(
      req.params.courseId,
      { $set: { isPublished: Boolean(isPublished) } },
      { returnDocument: 'after' }
    ).populate('teacher', 'name email');

    if (!course) return res.status(404).json({ message: 'Course not found.' });
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update course status.', error: err.message });
  }
};
