// backend/src/routes/messageRoutes.js - COMPLETE FILE

const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { getIO } = require('../config/socket');

// @desc    Send message to guide/tourist
// @route   POST /api/messages
// @access  Private
router.post('/', authenticate, async (req, res) => {
  try {
    const { receiverId, content } = req.body;

    if (!receiverId || !content) {
      return res.status(400).json({
        status: 'error',
        message: 'Receiver and message content are required'
      });
    }

    // Check if receiver exists
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId }
    });

    if (!receiver) {
      return res.status(404).json({
        status: 'error',
        message: 'Receiver not found'
      });
    }

    const message = await prisma.message.create({
      data: {
        senderId: req.user.id,
        receiverId,
        content,
        isRead: false
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            role: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            role: true
          }
        }
      }
    });

    res.status(201).json({
      status: 'success',
      message: 'Message sent successfully',
      data: { message }
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error sending message',
      error: error.message
    });
  }
});

// @desc    Share location with guide
// @route   POST /api/messages/share-location
// @access  Private
router.post('/share-location', authenticate, async (req, res) => {
  try {
    const { recipientId, location } = req.body;

    if (!recipientId || !location || !location.lat || !location.lng) {
      return res.status(400).json({
        status: 'error',
        message: 'Recipient and valid location coordinates are required'
      });
    }

    // Create a message with location data
    const locationMessage = await prisma.message.create({
      data: {
        senderId: req.user.id,
        receiverId: recipientId,
        content: JSON.stringify({
          type: 'location',
          latitude: location.lat,
          longitude: location.lng,
          timestamp: location.timestamp || new Date().toISOString(),
          address: location.address || 'Current Location'
        }),
        isRead: false
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });

    res.json({
      status: 'success',
      message: 'Location shared successfully',
      data: { message: locationMessage }
    });
  } catch (error) {
    console.error('Share location error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error sharing location',
      error: error.message
    });
  }
});

// @desc    Get conversation with specific user
// @route   GET /api/messages/conversation/:userId
// @access  Private
router.get('/conversation/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params;

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: req.user.id, receiverId: userId },
          { senderId: userId, receiverId: req.user.id }
        ]
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            role: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            role: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    res.json({
      status: 'success',
      data: { messages }
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching conversation',
      error: error.message
    });
  }
});

// @desc    Get all conversations
// @route   GET /api/messages/conversations
// @access  Private
router.get('/conversations', authenticate, async (req, res) => {
  try {
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: req.user.id },
          { receiverId: req.user.id }
        ]
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            role: true
          }
        },
        receiver: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            role: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    const conversationsMap = new Map();

    messages.forEach(message => {
      const partnerId = message.senderId === req.user.id 
        ? message.receiverId 
        : message.senderId;
      
      const partner = message.senderId === req.user.id 
        ? message.receiver 
        : message.sender;

      if (!conversationsMap.has(partnerId)) {
        conversationsMap.set(partnerId, {
          partner,
          lastMessage: message,
          unreadCount: 0
        });
      }

      if (message.receiverId === req.user.id && !message.isRead) {
        conversationsMap.get(partnerId).unreadCount++;
      }
    });

    const conversations = Array.from(conversationsMap.values());

    res.json({
      status: 'success',
      data: { conversations }
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching conversations',
      error: error.message
    });
  }
});

// @desc    Get total unread message count
// @route   GET /api/messages/unread-count
// @access  Private
router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const count = await prisma.message.count({
      where: {
        receiverId: req.user.id,
        isRead: false
      }
    });

    res.json({
      status: 'success',
      data: { count }
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get unread count',
      error: error.message
    });
  }
});

// @desc    Mark messages as read
// @route   PUT /api/messages/read/:userId
// @access  Private
router.put('/read/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params;

    await prisma.message.updateMany({
      where: {
        senderId: userId,
        receiverId: req.user.id,
        isRead: false
      },
      data: {
        isRead: true
      }
    });

    res.json({
      status: 'success',
      message: 'Messages marked as read'
    });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error marking messages as read',
      error: error.message
    });
  }
});

// @desc    Send message request to guide
// @route   POST /api/messages/request
// @access  Private/Tourist
router.post('/request', authenticate, async (req, res) => {
  try {
    const { guideId, message } = req.body;

    if (!guideId) {
      return res.status(400).json({
        status: 'error',
        message: 'Guide ID is required'
      });
    }

    const guide = await prisma.user.findUnique({
      where: { id: guideId, role: 'GUIDE' }
    });

    if (!guide) {
      return res.status(404).json({
        status: 'error',
        message: 'Guide not found'
      });
    }

    const existingRequest = await prisma.messageRequest.findFirst({
      where: {
        touristId: req.user.id,
        guideId: guideId,
        status: { in: ['PENDING', 'ACCEPTED'] }
      }
    });

    if (existingRequest) {
      if (existingRequest.status === 'ACCEPTED') {
        return res.status(400).json({
          status: 'error',
          message: 'You already have an active conversation with this guide'
        });
      }
      return res.status(400).json({
        status: 'error',
        message: 'You have already sent a message request to this guide'
      });
    }

    const messageRequest = await prisma.messageRequest.create({
      data: {
        touristId: req.user.id,
        guideId: guideId,
        message: message || 'Hello! I would like to chat with you about your tours.',
        status: 'PENDING'
      },
      include: {
        tourist: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true
          }
        },
        guide: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true
          }
        }
      }
    });

    try {
      const io = getIO();
      io.emit('message-request:receive', {
        receiverId: guideId,
        request: messageRequest
      });
    } catch (socketError) {
      console.error('Socket.io error:', socketError);
    }

    res.status(201).json({
      status: 'success',
      message: 'Message request sent to guide',
      data: { messageRequest }
    });
  } catch (error) {
    console.error('Send message request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error sending message request',
      error: error.message
    });
  }
});

// @desc    Get pending message requests (for guides)
// @route   GET /api/messages/requests/pending
// @access  Private/Guide
router.get('/requests/pending', authenticate, async (req, res) => {
  try {
    const requests = await prisma.messageRequest.findMany({
      where: {
        guideId: req.user.id,
        status: 'PENDING'
      },
      include: {
        tourist: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            phone: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      status: 'success',
      data: { requests }
    });
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching requests',
      error: error.message
    });
  }
});

// @desc    Get accepted message requests (for guides)
// @route   GET /api/messages/requests/accepted
// @access  Private/Guide
router.get('/requests/accepted', authenticate, async (req, res) => {
  try {
    const requests = await prisma.messageRequest.findMany({
      where: {
        guideId: req.user.id,
        status: 'ACCEPTED'
      },
      include: {
        tourist: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            phone: true
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    res.json({
      status: 'success',
      data: { requests }
    });
  } catch (error) {
    console.error('Get accepted requests error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error fetching accepted requests',
      error: error.message
    });
  }
});

// @desc    Accept message request
// @route   PUT /api/messages/request/:requestId/accept
// @access  Private/Guide
router.put('/request/:requestId/accept', authenticate, async (req, res) => {
  try {
    const { requestId } = req.params;

    const messageRequest = await prisma.messageRequest.findUnique({
      where: { id: requestId },
      include: {
        tourist: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });

    if (!messageRequest) {
      return res.status(404).json({
        status: 'error',
        message: 'Message request not found'
      });
    }

    if (messageRequest.guideId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to accept this request'
      });
    }

    if (messageRequest.status !== 'PENDING') {
      return res.status(400).json({
        status: 'error',
        message: 'Request has already been processed'
      });
    }

    const updatedRequest = await prisma.messageRequest.update({
      where: { id: requestId },
      data: { status: 'ACCEPTED' }
    });

    try {
      const io = getIO();
      io.emit('message-request:accepted', {
        receiverId: messageRequest.touristId,
        acceptance: {
          requestId: requestId,
          guideId: req.user.id,
          guideName: req.user.name
        }
      });
    } catch (socketError) {
      console.error('Socket.io error:', socketError);
    }

    res.json({
      status: 'success',
      message: 'Message request accepted',
      data: { messageRequest: updatedRequest }
    });
  } catch (error) {
    console.error('Accept request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error accepting request',
      error: error.message
    });
  }
});

// @desc    Reject message request
// @route   PUT /api/messages/request/:requestId/reject
// @access  Private/Guide
router.put('/request/:requestId/reject', authenticate, async (req, res) => {
  try {
    const { requestId } = req.params;

    const messageRequest = await prisma.messageRequest.findUnique({
      where: { id: requestId }
    });

    if (!messageRequest) {
      return res.status(404).json({
        status: 'error',
        message: 'Message request not found'
      });
    }

    if (messageRequest.guideId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to reject this request'
      });
    }

    const updatedRequest = await prisma.messageRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' }
    });

    try {
      const io = getIO();
      io.emit('message-request:rejected', {
        receiverId: messageRequest.touristId,
        rejection: {
          requestId: requestId,
          guideId: req.user.id
        }
      });
    } catch (socketError) {
      console.error('Socket.io error:', socketError);
    }

    res.json({
      status: 'success',
      message: 'Message request rejected',
      data: { messageRequest: updatedRequest }
    });
  } catch (error) {
    console.error('Reject request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error rejecting request',
      error: error.message
    });
  }
});

// @desc    Check if conversation is allowed
// @route   GET /api/messages/check-access/:userId
// @access  Private
router.get('/check-access/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params;

    const acceptedRequest = await prisma.messageRequest.findFirst({
      where: {
        OR: [
          { touristId: req.user.id, guideId: userId, status: 'ACCEPTED' },
          { touristId: userId, guideId: req.user.id, status: 'ACCEPTED' }
        ]
      }
    });

    res.json({
      status: 'success',
      data: {
        hasAccess: !!acceptedRequest,
        requestStatus: acceptedRequest?.status || null
      }
    });
  } catch (error) {
    console.error('Check access error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error checking access',
      error: error.message
    });
  }
});

module.exports = router;