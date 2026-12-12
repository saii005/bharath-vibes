const mongoose = require('mongoose');
const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }, // never returned by default

    role: {
      type: String,
      enum: ['kid', 'parent', 'teacher', 'admin'],
      required: true,
      default: 'kid'
    },

    // --- Kid <-> Parent linkage (bidirectional so either side can query fast) ---
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      validate: {
        validator: function (value) {
          // Only a 'kid' document should ever carry a parentId.
          return this.role === 'kid' ? true : value === null || value === undefined;
        },
        message: 'Only a kid account may have a parentId.'
      }
    },
    children: [{ type: Schema.Types.ObjectId, ref: 'User' }], // populated on parent docs

    // --- Shared profile avatar across roles ---
    avatarUrl: { type: String, default: '' },

    // --- Kids-only gamification state (Level 1 view reads/writes this) ---
    gamification: {
      stars: { type: Number, default: 0, min: 0 },
      xp: { type: Number, default: 0, min: 0 },
      avatarUrl: { type: String, default: '' },
      badges: [{ type: String }]
    },

    // --- Set by a parent, enforced against the kid on every lesson request ---
    parentalControls: {
      dailyTimeLimitMinutes: { type: Number, default: 60, min: 0 },
      lockAfterHour: { type: String, default: '20:00' } // 24hr "HH:mm"
    },

    // --- Teacher-only: cohorts they are permitted to grade/view ---
    cohorts: [{ type: Schema.Types.ObjectId, ref: 'Cohort' }],

    // --- Parent subscription & billing state ---
    subscription: {
      planId: { type: String, enum: ['free', 'starter', 'family', 'academy'], default: 'starter' },
      billingCycle: { type: String, enum: ['monthly', 'annual'], default: 'monthly' },
      status: { type: String, enum: ['active', 'cancelled', 'past_due'], default: 'active' },
      provider: { type: String, enum: ['stripe', 'paypal', 'sandbox'], default: 'sandbox' },
      stripeCustomerId: { type: String, default: '' },
      stripeSubscriptionId: { type: String, default: '' },
      currentPeriodEnd: { type: Date }
    },

    // --- Two-Factor Authentication (TOTP) ---
    twoFactor: {
      enabled: { type: Boolean, default: false },
      secret: { type: String, select: false, default: '' },
      tempSecret: { type: String, select: false, default: '' }
    },

    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Fast lookups: "give me all kids for this parent" / "who can act as role X"
userSchema.index({ role: 1 });
userSchema.index({ parentId: 1 });

module.exports = mongoose.model('User', userSchema);