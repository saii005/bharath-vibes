const mongoose = require('mongoose');
const { Schema } = mongoose;

/**
 * Cohort — a running "batch" of students inside a course, taught by one
 * teacher. This is what requireParentOrTeacher and the analytics dashboard
 * scope against: a teacher should only see/grade students in cohorts they
 * are assigned to, not every student on the platform.
 */
const cohortSchema = new Schema(
  {
    name: { type: String, required: true, trim: true }, // e.g. "React Batch - Aug 2026"
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    students: [{ type: Schema.Types.ObjectId, ref: 'User' }],

    startDate: { type: Date, required: true },
    endDate: Date,

    liveSessions: [
      {
        title: String,
        platform: { type: String, enum: ['zoom', 'meet', 'teams', 'other'], default: 'zoom' },
        joinUrl: String,
        scheduledAt: Date,
        recordingUrl: String,
        attendees: [
          {
            student: { type: Schema.Types.ObjectId, ref: 'User' },
            joinedAt: Date,
            leftAt: Date
          }
        ]
      }
    ],

    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

cohortSchema.index({ teacher: 1 });
cohortSchema.index({ course: 1 });

module.exports = mongoose.model('Cohort', cohortSchema);