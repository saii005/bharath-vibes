const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getContacts,
  getUnreadCount,
  getConversation,
  sendMessage
} = require('../controllers/messageController');

router.use(authenticate);

router.get('/contacts', getContacts);
router.get('/unread-count', getUnreadCount);
router.get('/:contactId', getConversation);
router.post('/', sendMessage);

module.exports = router;
