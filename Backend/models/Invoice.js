const mongoose = require('mongoose');
const { Schema } = mongoose;

const invoiceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    invoiceNumber: { type: String, required: true, unique: true },
    planId: { type: String, enum: ['starter', 'family', 'academy'], required: true },
    planName: { type: String, required: true },
    billingCycle: { type: String, enum: ['monthly', 'annual'], required: true },
    amountCents: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    provider: { type: String, enum: ['stripe', 'paypal', 'sandbox'], default: 'sandbox' },
    providerSessionId: { type: String, default: '' },
    status: { type: String, enum: ['paid', 'pending', 'failed', 'refunded'], default: 'pending' },
    paidAt: { type: Date }
  },
  { timestamps: true }
);

invoiceSchema.index({ user: 1, createdAt: -1 });
invoiceSchema.index({ providerSessionId: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
