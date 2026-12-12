const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');

let ioInstance = null;
const onlineSockets = new Map(); // userId -> Set<socketId>

const isUserOnline = (userId) => {
  const set = onlineSockets.get(String(userId));
  return Boolean(set && set.size > 0);
};

const emitToUser = (userId, event, payload) => {
  if (!ioInstance) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
};

const initSocket = (httpServer, allowedOrigins = ['*']) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST']
    }
  });

  // Authenticate every socket connection via JWT
  ioInstance.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!rawToken) {
        return next(new Error('Authentication token required.'));
      }

      const decoded = jwt.verify(rawToken, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('name email role avatarUrl gamification.avatarUrl isActive');
      if (!user || !user.isActive) {
        return next(new Error('Invalid or inactive account.'));
      }

      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid authentication token.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);
    socket.join(`role:${socket.user.role}`);

    if (!onlineSockets.has(userId)) {
      onlineSockets.set(userId, new Set());
    }
    const wasOffline = onlineSockets.get(userId).size === 0;
    onlineSockets.get(userId).add(socket.id);

    if (wasOffline) {
      ioInstance.emit('presence:update', { userId, online: true });
    }

    socket.on('typing:start', ({ recipientId } = {}) => {
      if (recipientId) {
        emitToUser(recipientId, 'typing:start', { senderId: userId });
      }
    });

    socket.on('typing:stop', ({ recipientId } = {}) => {
      if (recipientId) {
        emitToUser(recipientId, 'typing:stop', { senderId: userId });
      }
    });

    socket.on('message:send', async ({ recipientId, text } = {}, ack) => {
      try {
        if (!recipientId || !text || !text.trim()) {
          return ack?.({ error: 'recipientId and non-empty text are required.' });
        }

        const recipient = await User.findById(recipientId).select('name role isActive avatarUrl gamification.avatarUrl');
        if (!recipient || !recipient.isActive) {
          return ack?.({ error: 'Recipient not found.' });
        }

        const msg = await Message.create({
          sender: userId,
          recipient: recipientId,
          text: text.trim()
        });

        const payload = {
          _id: msg._id,
          sender: {
            _id: socket.user._id,
            name: socket.user.name,
            role: socket.user.role,
            avatarUrl: socket.user.avatarUrl || socket.user.gamification?.avatarUrl || ''
          },
          recipient: {
            _id: recipient._id,
            name: recipient.name,
            role: recipient.role,
            avatarUrl: recipient.avatarUrl || recipient.gamification?.avatarUrl || ''
          },
          text: msg.text,
          readAt: msg.readAt,
          createdAt: msg.createdAt
        };

        emitToUser(recipientId, 'message:new', payload);
        emitToUser(userId, 'message:new', payload);
        ack?.({ ok: true, message: payload });
      } catch (err) {
        ack?.({ error: err.message || 'Failed to send message.' });
      }
    });

    socket.on('disconnect', () => {
      const set = onlineSockets.get(userId);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          onlineSockets.delete(userId);
          ioInstance.emit('presence:update', { userId, online: false });
        }
      }
    });
  });

  return ioInstance;
};

module.exports = {
  initSocket,
  getIO: () => ioInstance,
  isUserOnline,
  emitToUser
};
