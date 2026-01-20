// backend/src/config/socket.js - NEW FILE

const socketIo = require('socket.io');

let io;

const initializeSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'],
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Store connected users
  const connectedUsers = new Map();

  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    // User joins with their ID
    socket.on('user:join', (userId) => {
      connectedUsers.set(userId, socket.id);
      socket.userId = userId;
      console.log(`User ${userId} joined with socket ${socket.id}`);
      
      // Notify user they're connected
      socket.emit('user:connected', { userId });
    });

    // Send message
    socket.on('message:send', (data) => {
      const { receiverId, message } = data;
      const receiverSocketId = connectedUsers.get(receiverId);
      
      if (receiverSocketId) {
        // Send to receiver
        io.to(receiverSocketId).emit('message:receive', message);
      }
      
      // Send back to sender for confirmation
      socket.emit('message:sent', message);
    });

    // Typing indicator
    socket.on('typing:start', (data) => {
      const { receiverId, senderName } = data;
      const receiverSocketId = connectedUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing:show', { senderName });
      }
    });

    socket.on('typing:stop', (data) => {
      const { receiverId } = data;
      const receiverSocketId = connectedUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('typing:hide');
      }
    });

    // Real-time location sharing
    socket.on('location:share', (data) => {
      const { receiverId, location } = data;
      const receiverSocketId = connectedUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('location:receive', location);
      }
    });

    // Live location tracking (continuous updates)
    socket.on('location:start-tracking', (data) => {
      const { receiverId, userId } = data;
      const receiverSocketId = connectedUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('location:tracking-started', { userId });
      }
    });

    socket.on('location:update', (data) => {
      const { receiverId, location } = data;
      const receiverSocketId = connectedUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('location:updated', location);
      }
    });

    socket.on('location:stop-tracking', (data) => {
      const { receiverId, userId } = data;
      const receiverSocketId = connectedUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('location:tracking-stopped', { userId });
      }
    });

    // Message request
    socket.on('message-request:send', (data) => {
      const { receiverId, request } = data;
      const receiverSocketId = connectedUsers.get(receiverId);
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('message-request:receive', request);
      }
    });

    socket.on('message-request:accept', (data) => {
      const { senderId, acceptance } = data;
      const senderSocketId = connectedUsers.get(senderId);
      
      if (senderSocketId) {
        io.to(senderSocketId).emit('message-request:accepted', acceptance);
      }
    });

    socket.on('message-request:reject', (data) => {
      const { senderId, rejection } = data;
      const senderSocketId = connectedUsers.get(senderId);
      
      if (senderSocketId) {
        io.to(senderSocketId).emit('message-request:rejected', rejection);
      }
    });

    // Mark messages as read
    socket.on('messages:read', (data) => {
      const { senderId, conversationId } = data;
      const senderSocketId = connectedUsers.get(senderId);
      
      if (senderSocketId) {
        io.to(senderSocketId).emit('messages:read-confirmed', { conversationId });
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      if (socket.userId) {
        connectedUsers.delete(socket.userId);
        console.log(`User ${socket.userId} disconnected`);
      }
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