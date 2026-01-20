// frontend/src/context/SocketContext.jsx - NEW FILE

import { createContext, useContext, useEffect, useState } from 'react';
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

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [newMessage, setNewMessage] = useState(null);
  const [newMessageRequest, setNewMessageRequest] = useState(null);
  const [requestAccepted, setRequestAccepted] = useState(null);
  const [requestRejected, setRequestRejected] = useState(null);
  const [typingUser, setTypingUser] = useState(null);
  const [liveLocation, setLiveLocation] = useState(null);

  useEffect(() => {
    if (user) {
      // Connect to Socket.io server
      const newSocket = io('http://localhost:4000', {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      });

      newSocket.on('connect', () => {
        console.log('Socket connected:', newSocket.id);
        setIsConnected(true);
        
        // Join with user ID
        newSocket.emit('user:join', user.id);
      });

      newSocket.on('disconnect', () => {
        console.log('Socket disconnected');
        setIsConnected(false);
      });

      // Listen for new messages
      newSocket.on('message:receive', (message) => {
        console.log('New message received:', message);
        setNewMessage(message);
      });

      // Listen for message sent confirmation
      newSocket.on('message:sent', (message) => {
        console.log('Message sent confirmed:', message);
      });

      // Listen for typing indicators
      newSocket.on('typing:show', (data) => {
        setTypingUser(data.senderName);
      });

      newSocket.on('typing:hide', () => {
        setTypingUser(null);
      });

      // Listen for message requests
      newSocket.on('message-request:receive', (request) => {
        console.log('New message request:', request);
        setNewMessageRequest(request);
      });

      newSocket.on('message-request:accepted', (acceptance) => {
        console.log('Request accepted:', acceptance);
        setRequestAccepted(acceptance);
      });

      newSocket.on('message-request:rejected', (rejection) => {
        console.log('Request rejected:', rejection);
        setRequestRejected(rejection);
      });

      // Listen for location updates
      newSocket.on('location:receive', (location) => {
        console.log('Location received:', location);
      });

      newSocket.on('location:updated', (location) => {
        console.log('Live location updated:', location);
        // Only update if it's from the partner, not yourself
        if (location.userId !== user.id) {
          setLiveLocation(location);
        }
      });

      newSocket.on('location:tracking-started', (data) => {
        console.log('Location tracking started by:', data.userId);
      });

      newSocket.on('location:tracking-stopped', (data) => {
        console.log('Location tracking stopped by:', data.userId);
        // Only clear if it's the partner who stopped
        if (data.userId !== user.id) {
          setLiveLocation(null);
        }
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    } else {
      if (socket) {
        socket.close();
        setSocket(null);
        setIsConnected(false);
      }
    }
  }, [user]);

  // Helper functions
  const sendMessage = (receiverId, message) => {
    if (socket && isConnected) {
      socket.emit('message:send', { receiverId, message });
    }
  };

  const startTyping = (receiverId, senderName) => {
    if (socket && isConnected) {
      socket.emit('typing:start', { receiverId, senderName });
    }
  };

  const stopTyping = (receiverId) => {
    if (socket && isConnected) {
      socket.emit('typing:stop', { receiverId });
    }
  };

  const shareLocation = (receiverId, location) => {
    if (socket && isConnected) {
      socket.emit('location:share', { receiverId, location });
    }
  };

  const startLiveTracking = (receiverId, userId) => {
    if (socket && isConnected) {
      socket.emit('location:start-tracking', { receiverId, userId });
    }
  };

  const updateLiveLocation = (receiverId, location) => {
    if (socket && isConnected) {
      socket.emit('location:update', { receiverId, location });
    }
  };

  const stopLiveTracking = (receiverId, userId) => {
    if (socket && isConnected) {
      socket.emit('location:stop-tracking', { receiverId, userId });
    }
  };

  const sendMessageRequest = (receiverId, request) => {
    if (socket && isConnected) {
      socket.emit('message-request:send', { receiverId, request });
    }
  };

  const acceptMessageRequest = (senderId, acceptance) => {
    if (socket && isConnected) {
      socket.emit('message-request:accept', { senderId, acceptance });
    }
  };

  const rejectMessageRequest = (senderId, rejection) => {
    if (socket && isConnected) {
      socket.emit('message-request:reject', { senderId, rejection });
    }
  };

  const value = {
    socket,
    isConnected,
    newMessage,
    setNewMessage,
    newMessageRequest,
    setNewMessageRequest,
    requestAccepted,
    setRequestAccepted,
    requestRejected,
    setRequestRejected,
    typingUser,
    liveLocation,
    setLiveLocation,
    sendMessage,
    startTyping,
    stopTyping,
    shareLocation,
    startLiveTracking,
    updateLiveLocation,
    stopLiveTracking,
    sendMessageRequest,
    acceptMessageRequest,
    rejectMessageRequest
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};