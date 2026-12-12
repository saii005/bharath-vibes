const mongoose = require('mongoose');
const { Schema } = mongoose;

// Assessment sits at the bottom of the hierarchy, nested inside a Lesson.
// Kept as a subdocument (not its own collection) because a kid never queries
// assessments independently of the lesson they belong to.
const assessmentSchema = new Schema(
  {
    title: { type: String, required: true },
    type: { type: String, enum: ['quiz', 'assignment', 'exam'], default: 'quiz' },
    questions: [
      {
        prompt: String,
        type: { type: String, enum: ['mcq', 'true_false', 'short_answer'], default: 'mcq' },
        options: [String],
        correctAnswer: Schema.Types.Mixed
      }
    ],
    passScore: { type: Number, default: 60 },
    timeLimitMinutes: Number
  },
  { _id: true }
);

const lessonSchema = new Schema(
  {
    title: { type: String, required: true },
    order: { type: Number, required: true },
    contentType: { type: String, enum: ['video', 'text', 'pdf', 'interactive'], default: 'video' },
    videoUrl: String,
    textContent: String,
    attachmentUrl: String,
    durationMinutes: Number,
    // Kids can only ever see lessons where isPublished === true — this is the
    // single flag the Kids-view GET route filters on.
    isPublished: { type: Boolean, default: false },
    assessments: [assessmentSchema]
  },
  { _id: true }
);

const moduleSchema = new Schema(
  {
    title: { type: String, required: true },
    order: { type: Number, required: true },
    lessons: [lessonSchema]
  },
  { _id: true }
);

const courseSchema = new Schema(
  {
    program: { type: String, required: true }, // top of hierarchy: Program -> Course
    title: { type: String, required: true },
    description: String,
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },

    // Ownership: only this teacher (or an admin) may CRUD the tree below.
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    cohort: { type: Schema.Types.ObjectId, ref: 'Cohort' },

    isPublished: { type: Boolean, default: false },
    modules: [moduleSchema]
  },
  { timestamps: true }
);

courseSchema.index({ teacher: 1 });
courseSchema.index({ isPublished: 1 });

module.exports = mongoose.model('Course', courseSchema);