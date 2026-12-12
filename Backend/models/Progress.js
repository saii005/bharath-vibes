const mongoose = require('mongoose');
const { Schema } = mongoose;

const submissionSchema = new Schema(
  {
    assessmentId: { type: Schema.Types.ObjectId, required: true }, // points into Course.modules.lessons.assessments
    answers: Schema.Types.Mixed,
    attachmentUrl: String,
    attachmentName: String,
    score: Number,
    rubricFeedback: String,
    gradedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    submittedAt: { type: Date, default: Date.now },
    gradedAt: Date
  },
  { _id: true }
);

const progressSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },

    lessonProgress: [
      {
        lessonId: { type: Schema.Types.ObjectId, required: true },
        resumeAtSeconds: { type: Number, default: 0 }, // "resume from last position"
        isComplete: { type: Boolean, default: false },
        completedAt: Date,
        screenTimeMinutes: { type: Number, default: 0 }
      }
    ],

    submissions: [submissionSchema],

    liveAttendance: [
      {
        sessionId: { type: Schema.Types.ObjectId },
        joinedAt: Date,
        leftAt: Date
      }
    ],

    // Rolling daily counter that requireActiveKidSession reads against
    // parentalControls.dailyTimeLimitMinutes. Reset when screenTimeDate
    // no longer matches today's date (checked in the middleware, not here).
    totalScreenTimeMinutesToday: { type: Number, default: 0 },
    screenTimeDate: { type: String } // "YYYY-MM-DD"
  },
  { timestamps: true }
);

// One progress doc per student per course — upsert against this.
progressSchema.index({ student: 1, course: 1 }, { unique: true });

module.exports = mongoose.model('Progress', progressSchema);