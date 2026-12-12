const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  getPlans,
  getBillingSummary,
  createCheckout,
  confirmCheckout,
  cancelSubscription,
  downloadInvoiceReceipt
} = require('../controllers/billingController');

router.get('/plans', authenticate, getPlans);

router.use(authenticate, requireRole(['parent', 'admin']));

router.get('/summary', getBillingSummary);
router.post('/checkout', createCheckout);
router.post('/confirm', confirmCheckout);
router.post('/cancel', cancelSubscription);
router.get('/invoices/:invoiceId/receipt', downloadInvoiceReceipt);

module.exports = router;
