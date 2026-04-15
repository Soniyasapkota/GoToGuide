const socketIo = require('socket.io');
const { verifyAccessToken } = require('../utils/jwtutils');

let io;

const initializeSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: process.env.NODE_ENV === 'production'
        ? [process.env.FRONTEND_URL || 'https://yourdomain.com']
        : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'],
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // ── JWT auth middleware — verify token before any event ─────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      // Allow connection without token for now (frontend sends token after connect)
      // but mark socket as unauthenticated
      socket.authenticated = false;
      return next();
    }
    try {
      const decoded = verifyAccessToken(token);
      socket.userId   = decoded.userId;
      socket.userRole = decoded.role;
      socket.authenticated = true;
      next();
    } catch {
      socket.authenticated = false;
      next();
    }
  });

  io.on('connection', (socket) => {

    // ── USER CONNECTION ──────────────────────────────────────────────────
    socket.on('user:join', (userId) => {
      // If JWT auth set the userId, trust that — otherwise use what client sends
      const verifiedId = socket.userId || userId;
      socket.userId = verifiedId;
      socket.join(`user:${verifiedId}`);
      socket.emit('user:connected', { userId: verifiedId });
    });

    // ── PRIVATE MESSAGING ────────────────────────────────────────────────
    socket.on('message:send', (data) => {
      const { receiverId, message } = data;
      if (!receiverId || !message) return;
      io.to(`user:${receiverId}`).emit('message:receive', message);
      socket.emit('message:sent', message);
    });

    socket.on('typing:start', ({ receiverId, senderName }) => {
      if (!receiverId) return;
      socket.to(`user:${receiverId}`).emit('typing:show', { senderName });
    });

    socket.on('typing:stop', ({ receiverId }) => {
      if (!receiverId) return;
      socket.to(`user:${receiverId}`).emit('typing:hide');
    });

    socket.on('messages:read', ({ senderId, conversationId }) => {
      if (!senderId) return;
      io.to(`user:${senderId}`).emit('messages:read-confirmed', { conversationId });
    });

    // ── GROUP CHAT ───────────────────────────────────────────────────────
    socket.on('group:join', (groupId) => {
      if (!groupId) return;
      socket.join(`group:${groupId}`);
    });

    socket.on('group:leave', (groupId) => {
      if (!groupId) return;
      socket.leave(`group:${groupId}`);
    });

    socket.on('group:message', ({ groupId, content }) => {
      if (!groupId || !content) return;
      if (typeof content !== 'string' || content.length > 2000) return;
      io.to(`group:${groupId}`).emit('group:message:new', {
        groupId,
        senderId: socket.userId,
        content,
        createdAt: new Date()
      });
    });

    socket.on('group:typing', ({ groupId, userName }) => {
      if (!groupId) return;
      socket.to(`group:${groupId}`).emit('group:typing', {
        userId: socket.userId,
        userName
      });
    });

    socket.on('group:stop-typing', ({ groupId }) => {
      if (!groupId) return;
      socket.to(`group:${groupId}`).emit('group:stop-typing', { userId: socket.userId });
    });

    // ── MESSAGE REQUESTS ─────────────────────────────────────────────────
    socket.on('message-request:send', ({ receiverId, request }) => {
      if (!receiverId) return;
      io.to(`user:${receiverId}`).emit('message-request:receive', request);
    });

    socket.on('message-request:accept', ({ senderId, acceptance }) => {
      if (!senderId) return;
      io.to(`user:${senderId}`).emit('message-request:accepted', acceptance);
    });

    socket.on('message-request:reject', ({ senderId, rejection }) => {
      if (!senderId) return;
      io.to(`user:${senderId}`).emit('message-request:rejected', rejection);
    });

    // ── LOCATION SHARING ─────────────────────────────────────────────────
    socket.on('location:share', ({ receiverId, location }) => {
      if (!receiverId || !location) return;
      io.to(`user:${receiverId}`).emit('location:receive', location);
    });

    socket.on('location:start-tracking', ({ receiverId }) => {
      if (!receiverId) return;
      io.to(`user:${receiverId}`).emit('location:tracking-started', { userId: socket.userId });
    });

    socket.on('location:update', ({ receiverId, location }) => {
      if (!receiverId || !location) return;
      io.to(`user:${receiverId}`).emit('location:updated', location);
    });

    socket.on('location:stop-tracking', ({ receiverId }) => {
      if (!receiverId) return;
      io.to(`user:${receiverId}`).emit('location:tracking-stopped', { userId: socket.userId });
    });

    socket.on('disconnect', () => {});
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

module.exports = { initializeSocket, getIO };