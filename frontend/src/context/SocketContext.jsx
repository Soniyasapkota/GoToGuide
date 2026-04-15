import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
};

const getSocketURL = () => {
  if (import.meta.env.VITE_SOCKET_URL) return import.meta.env.VITE_SOCKET_URL;
  if (import.meta.env.DEV) return 'http://localhost:4000';
  return window.location.origin;
};

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);

  const [isConnected,        setIsConnected]        = useState(false);
  const [newMessage,         setNewMessage]          = useState(null);
  const [groupMessage,       setGroupMessage]        = useState(null);
  const [newMessageRequest,  setNewMessageRequest]   = useState(null);
  const [requestAccepted,    setRequestAccepted]     = useState(null);
  const [requestRejected,    setRequestRejected]     = useState(null);
  const [typingUser,         setTypingUser]          = useState(null);
  const [groupTyping,        setGroupTyping]         = useState(null);
  const [liveLocation,       setLiveLocation]        = useState(null);
  const [readReceipt,        setReadReceipt]         = useState(null);

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Disconnect any stale socket before creating a new one
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    // Get the current access token to authenticate the socket
    const token = localStorage.getItem('accessToken');

    const socket = io(getSocketURL(), {
      auth: { token },               // sent to backend socket.handshake.auth.token
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
      timeout: 10000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      // Also emit user:join for backwards compatibility with the backend
      socket.emit('user:join', user.id);
    });

    socket.on('disconnect', () => setIsConnected(false));

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setIsConnected(false);
    });

    // Private chat
    socket.on('message:receive',        (msg)  => setNewMessage(msg));
    socket.on('typing:show',            (data) => setTypingUser(data.senderName));
    socket.on('typing:hide',            ()     => setTypingUser(null));
    socket.on('messages:read-confirmed',(data) => setReadReceipt(data));

    // Group chat
    socket.on('group:message:new', (msg)  => setGroupMessage(msg));
    socket.on('group:typing',      (data) => setGroupTyping(data));
    socket.on('group:stop-typing', ()     => setGroupTyping(null));

    // Message requests
    socket.on('message-request:receive',  (req)  => setNewMessageRequest(req));
    socket.on('message-request:accepted', (data) => setRequestAccepted(data));
    socket.on('message-request:rejected', (data) => setRequestRejected(data));

    // Location
    socket.on('location:receive',          (loc)    => setLiveLocation(loc));
    socket.on('location:updated',          (loc)    => { if (loc.userId !== user.id) setLiveLocation(loc); });
    socket.on('location:tracking-stopped', ({ userId }) => { if (userId !== user.id) setLiveLocation(null); });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id]); // only reconnect when user ID changes, not on every render

  const emit = (event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    }
  };

  // ── expose the raw socket so Header can listen for notification:new ──────
  const socket = socketRef.current;

  return (
    <SocketContext.Provider value={{
      socket,
      isConnected,
      newMessage,         setNewMessage,
      groupMessage,       setGroupMessage,
      typingUser,
      groupTyping,
      liveLocation,       setLiveLocation,
      readReceipt,
      newMessageRequest,  setNewMessageRequest,
      requestAccepted,
      requestRejected,
      // emit helpers
      sendMessage:          (receiverId, message) => emit('message:send',            { receiverId, message }),
      startTyping:          (receiverId, name)    => emit('typing:start',            { receiverId, senderName: name }),
      stopTyping:           (receiverId)          => emit('typing:stop',             { receiverId }),
      markAsRead:           (senderId, convId)    => emit('messages:read',           { senderId, conversationId: convId }),
      shareLocation:        (receiverId, loc)     => emit('location:share',          { receiverId, location: loc }),
      joinGroup:            (groupId)             => emit('group:join',              groupId),
      leaveGroup:           (groupId)             => emit('group:leave',             groupId),
      sendGroupMessage:     (gId, sId, content)   => emit('group:message',           { groupId: gId, senderId: sId, content }),
      startGroupTyping:     (gId, uId, name)      => emit('group:typing',            { groupId: gId, userId: uId, userName: name }),
      stopGroupTyping:      (gId, uId)            => emit('group:stop-typing',       { groupId: gId, userId: uId }),
      sendMessageRequest:   (rId, req)            => emit('message-request:send',    { receiverId: rId, request: req }),
      acceptMessageRequest: (sId, acc)            => emit('message-request:accept',  { senderId: sId, acceptance: acc }),
      rejectMessageRequest: (sId, rej)            => emit('message-request:reject',  { senderId: sId, rejection: rej }),
      startLiveTracking:    (rId, uId)            => emit('location:start-tracking', { receiverId: rId, userId: uId }),
      updateLiveLocation:   (rId, loc)            => emit('location:update',         { receiverId: rId, location: loc }),
      stopLiveTracking:     (rId, uId)            => emit('location:stop-tracking',  { receiverId: rId, userId: uId }),
    }}>
      {children}
    </SocketContext.Provider>
  );
};