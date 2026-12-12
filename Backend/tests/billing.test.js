const { describe, it } = require('node:test');
const assert = require('node:assert');
const { request, createTestUser } = require('./testHelper');

describe('Billing & Payments API (/api/billing)', () => {
  it('lists subscription plans and gateway capabilities', async () => {
    const { token: parentToken } = await createTestUser('parent');

    const res = await request
      .get('/api/billing/plans')
      .set('Authorization', `Bearer ${parentToken}`)
      .expect(200);

    assert.ok(Array.isArray(res.body.plans));
    assert.strictEqual(res.body.plans.length, 3);
    assert.strictEqual(res.body.capabilities.sandboxMode, true);
  });

  it('initiates checkout, confirms payment, activates plan, and generates PDF receipt', async () => {
    const { token: parentToken } = await createTestUser('parent');

    // 1. Create checkout session for Academy annual
    const checkoutRes = await request
      .post('/api/billing/checkout')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({
        planId: 'academy',
        billingCycle: 'annual',
        provider: 'stripe'
      })
      .expect(201);

    assert.strictEqual(checkoutRes.body.mode, 'sandbox');
    assert.strictEqual(checkoutRes.body.amountCents, 45000);
    assert.ok(checkoutRes.body.sessionId);

    // 2. Confirm checkout session
    const confirmRes = await request
      .post('/api/billing/confirm')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({
        sessionId: checkoutRes.body.sessionId,
        planId: 'academy',
        billingCycle: 'annual',
        provider: 'stripe'
      })
      .expect(200);

    assert.strictEqual(confirmRes.body.subscription.planId, 'academy');
    assert.strictEqual(confirmRes.body.subscription.billingCycle, 'annual');
    assert.strictEqual(confirmRes.body.subscription.status, 'active');
    assert.strictEqual(confirmRes.body.invoice.status, 'paid');

    // 3. Billing summary reflects active subscription and paid invoice
    const summaryRes = await request
      .get('/api/billing/summary')
      .set('Authorization', `Bearer ${parentToken}`)
      .expect(200);

    assert.strictEqual(summaryRes.body.subscription.planId, 'academy');
    assert.strictEqual(summaryRes.body.invoices.length, 1);

    // 4. Download PDF receipt using pdf-lib
    const invoiceId = summaryRes.body.invoices[0]._id;
    const pdfRes = await request
      .get(`/api/billing/invoices/${invoiceId}/receipt`)
      .set('Authorization', `Bearer ${parentToken}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);

    assert.strictEqual(pdfRes.headers['content-type'], 'application/pdf');
    assert.ok(pdfRes.body.toString('utf8', 0, 5).startsWith('%PDF-'), 'Response must be valid PDF bytes');

    // 5. Cancel subscription
    const cancelRes = await request
      .post('/api/billing/cancel')
      .set('Authorization', `Bearer ${parentToken}`)
      .expect(200);

    assert.strictEqual(cancelRes.body.subscription.status, 'cancelled');
  });

  it('forbids kid accounts from accessing parent billing summary with 403', async () => {
    const { token: kidToken } = await createTestUser('kid');

    const res = await request
      .get('/api/billing/summary')
      .set('Authorization', `Bearer ${kidToken}`)
      .expect(403);

    assert.match(res.body.message, /access denied/i);
  });
});
