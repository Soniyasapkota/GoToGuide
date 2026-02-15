// backend/src/config/socket.js

const socketIo = require('socket.io');

let io;

const initializeSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: [
        'http://localhost:3000',
        'http://localhost:5173',
        'http://localhost:5174'
      ],
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    /* =====================================================
       USER CONNECTION
    ===================================================== */

    socket.on('user:join', (userId) => {
      socket.userId = userId;

      // Join personal room
      socket.join(`user:${userId}`);

      console.log(`User ${userId} joined`);
      socket.emit('user:connected', { userId });
    });

    /* =====================================================
       PRIVATE MESSAGING (1–1 CHAT)
    ===================================================== */

    socket.on('message:send', (data) => {
      const { receiverId, message } = data;

      // Send to receiver room
      io.to(`user:${receiverId}`).emit('message:receive', message);

      // Confirm to sender
      socket.emit('message:sent', message);
    });

    socket.on('typing:start', ({ receiverId, senderName }) => {
      socket.to(`user:${receiverId}`).emit('typing:show', { senderName });
    });

    socket.on('typing:stop', ({ receiverId }) => {
      socket.to(`user:${receiverId}`).emit('typing:hide');
    });

    socket.on('messages:read', ({ senderId, conversationId }) => {
      io.to(`user:${senderId}`).emit('messages:read-confirmed', {
        conversationId
      });
    });

    /* =====================================================
       GROUP CHAT (TRAVEL GROUPS)
    ===================================================== */

    socket.on('group:join', (groupId) => {
      socket.join(`group:${groupId}`);
      console.log(`Socket ${socket.id} joined group ${groupId}`);
    });

    socket.on('group:leave', (groupId) => {
      socket.leave(`group:${groupId}`);
    });

    socket.on('group:message', ({ groupId, senderId, content }) => {
      io.to(`group:${groupId}`).emit('group:message:new', {
        groupId,
        senderId,
        content,
        createdAt: new Date()
      });
    });

    socket.on('group:typing', ({ groupId, userId, userName }) => {
      socket.to(`group:${groupId}`).emit('group:typing', {
        userId,
        userName
      });
    });

    socket.on('group:stop-typing', ({ groupId, userId }) => {
      socket.to(`group:${groupId}`).emit('group:stop-typing', {
        userId
      });
    });

    /* =====================================================
       MESSAGE REQUEST SYSTEM
    ===================================================== */

    socket.on('message-request:send', ({ receiverId, request }) => {
      io.to(`user:${receiverId}`).emit(
        'message-request:receive',
        request
      );
    });

    socket.on('message-request:accept', ({ senderId, acceptance }) => {
      io.to(`user:${senderId}`).emit(
        'message-request:accepted',
        acceptance
      );
    });

    socket.on('message-request:reject', ({ senderId, rejection }) => {
      io.to(`user:${senderId}`).emit(
        'message-request:rejected',
        rejection
      );
    });

    /* =====================================================
       LOCATION SHARING
    ===================================================== */

    socket.on('location:share', ({ receiverId, location }) => {
      io.to(`user:${receiverId}`).emit('location:receive', location);
    });

    socket.on('location:start-tracking', ({ receiverId, userId }) => {
      io.to(`user:${receiverId}`).emit(
        'location:tracking-started',
        { userId }
      );
    });

    socket.on('location:update', ({ receiverId, location }) => {
      io.to(`user:${receiverId}`).emit(
        'location:updated',
        location
      );
    });

    socket.on('location:stop-tracking', ({ receiverId, userId }) => {
      io.to(`user:${receiverId}`).emit(
        'location:tracking-stopped',
        { userId }
      );
    });

    /* =====================================================
       DISCONNECT
    ===================================================== */

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

module.exports = { initializeSocket, getIO };
