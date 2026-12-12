const Message = require('../models/Message');
const User = require('../models/User');
const { isUserOnline, emitToUser } = require('../services/socketService');

const formatUserBrief = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  avatarUrl: u.avatarUrl || u.gamification?.avatarUrl || ''
});

// GET /api/messages/contacts
exports.getContacts = async (req, res) => {
  try {
    const me = req.user;
    let roleFilter;

    if (me.role === 'kid' || me.role === 'parent') {
      roleFilter = { role: { $in: ['teacher', 'admin'] }, isActive: true, _id: { $ne: me._id } };
    } else {
      // Teachers & admins can converse with parents, kids, and fellow educators
      roleFilter = { isActive: true, _id: { $ne: me._id } };
    }

    const contacts = await User.find(roleFilter).select('name email role avatarUrl gamification.avatarUrl');

    // Fetch recent messages involving me to compute unread counts and last message previews
    const recentMessages = await Message.find({
      $or: [{ sender: me._id }, { recipient: me._id }]
    }).sort({ createdAt: -1 });

    const lastMsgMap = new Map();
    const unreadMap = new Map();

    for (const msg of recentMessages) {
      const senderStr = msg.sender.toString();
      const recipientStr = msg.recipient.toString();
      const partnerId = senderStr === me._id.toString() ? recipientStr : senderStr;

      if (!lastMsgMap.has(partnerId)) {
        lastMsgMap.set(partnerId, {
          text: msg.text,
          createdAt: msg.createdAt,
          fromMe: senderStr === me._id.toString()
        });
      }

      if (recipientStr === me._id.toString() && !msg.readAt) {
        unreadMap.set(senderStr, (unreadMap.get(senderStr) || 0) + 1);
      }
    }

    const enriched = contacts.map((c) => {
      const cid = c._id.toString();
      const last = lastMsgMap.get(cid);
      return {
        ...formatUserBrief(c),
        online: isUserOnline(cid),
        unread: unreadMap.get(cid) || 0,
        lastMessage: last ? last.text : '',
        lastMessageAt: last ? last.createdAt : null
      };
    });

    // Sort contacts with most recent activity first, then online, then alphabetically
    enriched.sort((a, b) => {
      if (a.lastMessageAt && b.lastMessageAt) {
        return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
      }
      if (a.lastMessageAt) return -1;
      if (b.lastMessageAt) return 1;
      if (a.online !== b.online) return a.online ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load contacts.', error: err.message });
  }
};

// GET /api/messages/unread-count
exports.getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await Message.countDocuments({
      recipient: req.user._id,
      readAt: null
    });
    res.json({ unreadCount });
  } catch (err) {
    res.status(500).json({ message: 'Failed to count unread messages.', error: err.message });
  }
};

// GET /api/messages/:contactId
exports.getConversation = async (req, res) => {
  try {
    const me = req.user._id;
    const { contactId } = req.params;

    const contact = await User.findById(contactId).select('name email role avatarUrl gamification.avatarUrl isActive');
    if (!contact) {
      return res.status(404).json({ message: 'Contact not found.' });
    }

    const messages = await Message.find({
      $or: [
        { sender: me, recipient: contactId },
        { sender: contactId, recipient: me }
      ]
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'name role avatarUrl gamification.avatarUrl')
      .populate('recipient', 'name role avatarUrl gamification.avatarUrl');

    // Mark unread messages from this contact as read
    const readTimestamp = new Date();
    const updateRes = await Message.updateMany(
      { sender: contactId, recipient: me, readAt: null },
      { $set: { readAt: readTimestamp } }
    );

    if (updateRes.modifiedCount > 0) {
      emitToUser(contactId, 'messages:read', {
        readerId: me.toString(),
        readAt: readTimestamp
      });
    }

    const formatted = messages.map((m) => ({
      _id: m._id,
      sender: formatUserBrief(m.sender),
      recipient: formatUserBrief(m.recipient),
      text: m.text,
      readAt: m.readAt,
      createdAt: m.createdAt
    }));

    res.json({
      contact: {
        ...formatUserBrief(contact),
        online: isUserOnline(contact._id)
      },
      messages: formatted
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load conversation.', error: err.message });
  }
};

// POST /api/messages
exports.sendMessage = async (req, res) => {
  try {
    const { recipientId, text } = req.body;
    if (!recipientId || !text || !String(text).trim()) {
      return res.status(400).json({ message: 'recipientId and message text are required.' });
    }

    const recipient = await User.findById(recipientId).select('name email role avatarUrl gamification.avatarUrl isActive');
    if (!recipient || !recipient.isActive) {
      return res.status(404).json({ message: 'Recipient not found.' });
    }

    const msg = await Message.create({
      sender: req.user._id,
      recipient: recipientId,
      text: String(text).trim()
    });

    const payload = {
      _id: msg._id,
      sender: formatUserBrief(req.user),
      recipient: formatUserBrief(recipient),
      text: msg.text,
      readAt: msg.readAt,
      createdAt: msg.createdAt
    };

    emitToUser(recipientId, 'message:new', payload);
    emitToUser(req.user._id, 'message:new', payload);

    res.status(201).json(payload);
  } catch (err) {
    res.status(500).json({ message: 'Failed to send message.', error: err.message });
  }
};
