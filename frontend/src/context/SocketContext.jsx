// frontend/src/context/SocketContext.jsx

import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

// FIX: Use env variable or derive from window.location instead of hardcoded localhost:4000
const getSocketURL = () => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  // In dev, Vite runs on 5173 but backend is on 4000 — keep 4000 only for local dev
  // In production, use same origin
  if (import.meta.env.DEV) {
    return 'http://localhost:4000';
  }
  return window.location.origin;
};

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);

  const [isConnected, setIsConnected] = useState(false);
  const [newMessage, setNewMessage] = useState(null);
  const [groupMessage, setGroupMessage] = useState(null);
  const [newMessageRequest, setNewMessageRequest] = useState(null);
  const [requestAccepted, setRequestAccepted] = useState(null);
  const [requestRejected, setRequestRejected] = useState(null);
  const [typingUser, setTypingUser] = useState(null);
  const [groupTyping, setGroupTyping] = useState(null);
  const [liveLocation, setLiveLocation] = useState(null);
  const [readReceipt, setReadReceipt] = useState(null);

  useEffect(() => {
    if (!user) return;

    // FIX: disconnect any stale socket before creating a new one
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    const socket = io(getSocketURL(), {
      transports: ['websocket', 'polling'], // FIX: add polling as fallback
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000,
    });

    socketRef.current = socket;

    /* =============================
       CONNECTION
    ============================= */

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      setIsConnected(true);
      socket.emit('user:join', user.id);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setIsConnected(false);
    });

    /* =============================
       PRIVATE CHAT
    ============================= */

    socket.on('message:receive', (message) => {
      setNewMessage(message);
    });

    socket.on('typing:show', ({ senderName }) => {
      setTypingUser(senderName);
    });

    socket.on('typing:hide', () => {
      setTypingUser(null);
    });

    socket.on('messages:read-confirmed', (data) => {
      setReadReceipt(data);
    });

    /* =============================
       GROUP CHAT
    ============================= */

    socket.on('group:message:new', (message) => {
      setGroupMessage(message);
    });

    socket.on('group:typing', (data) => {
      setGroupTyping(data);
    });

    socket.on('group:stop-typing', () => {
      setGroupTyping(null);
    });

    /* =============================
       MESSAGE REQUESTS
    ============================= */

    socket.on('message-request:receive', (request) => {
      setNewMessageRequest(request);
    });

    socket.on('message-request:accepted', (data) => {
      setRequestAccepted(data);
    });

    socket.on('message-request:rejected', (data) => {
      setRequestRejected(data);
    });

    /* =============================
       LOCATION
    ============================= */

    socket.on('location:receive', (location) => {
      // FIX: handle both one-time shares and live updates
      setLiveLocation(location);
    });

    socket.on('location:updated', (location) => {
      if (location.userId !== user.id) {
        setLiveLocation(location);
      }
    });

    socket.on('location:tracking-stopped', ({ userId }) => {
      if (userId !== user.id) {
        setLiveLocation(null);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  /* =============================
     EMIT HELPERS
  ============================= */

  const emit = (event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    } else {
      console.warn(`Socket not connected, could not emit: ${event}`);
    }
  };

  // Private chat
  const sendMessage = (receiverId, message) =>
    emit('message:send', { receiverId, message });

  const startTyping = (receiverId, senderName) =>
    emit('typing:start', { receiverId, senderName });

  const stopTyping = (receiverId) =>
    emit('typing:stop', { receiverId });

  const markAsRead = (senderId, conversationId) =>
    emit('messages:read', { senderId, conversationId });

  // FIX: shareLocation was used in RealTimeMessagesPage but never defined here
  const shareLocation = (receiverId, location) =>
    emit('location:share', { receiverId, location });

  // Group chat
  const joinGroup = (groupId) =>
    emit('group:join', groupId);

  const leaveGroup = (groupId) =>
    emit('group:leave', groupId);

  const sendGroupMessage = (groupId, senderId, content) =>
    emit('group:message', { groupId, senderId, content });

  const startGroupTyping = (groupId, userId, userName) =>
    emit('group:typing', { groupId, userId, userName });

  const stopGroupTyping = (groupId, userId) =>
    emit('group:stop-typing', { groupId, userId });

  // Message requests
  const sendMessageRequest = (receiverId, request) =>
    emit('message-request:send', { receiverId, request });

  const acceptMessageRequest = (senderId, acceptance) =>
    emit('message-request:accept', { senderId, acceptance });

  const rejectMessageRequest = (senderId, rejection) =>
    emit('message-request:reject', { senderId, rejection });

  // Location
  const startLiveTracking = (receiverId, userId) =>
    emit('location:start-tracking', { receiverId, userId });

  const updateLiveLocation = (receiverId, location) =>
    emit('location:update', { receiverId, location });

  const stopLiveTracking = (receiverId, userId) =>
    emit('location:stop-tracking', { receiverId, userId });

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        newMessage,
        setNewMessage,
        groupMessage,
        setGroupMessage,
        typingUser,
        groupTyping,
        liveLocation,
        setLiveLocation,
        readReceipt,
        newMessageRequest,
        setNewMessageRequest,
        requestAccepted,
        requestRejected,
        sendMessage,
        startTyping,
        stopTyping,
        markAsRead,
        shareLocation,          // FIX: now exported
        joinGroup,
        leaveGroup,
        sendGroupMessage,
        startGroupTyping,
        stopGroupTyping,
        sendMessageRequest,
        acceptMessageRequest,
        rejectMessageRequest,
        startLiveTracking,
        updateLiveLocation,
        stopLiveTracking,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};