const { prisma } = require('../config/database');
const { getIO } = require('../config/socket');

// Create Trip Group
exports.createTripGroup = async (req, res) => {
  try {
    const {
      title,
      description,
      destination,
      startDate,
      endDate,
      budgetRange,
      maxMembers,
      interests,
      travelStyle,
      genderPreference,
      isPublic
    } = req.body;

    if (!title || !destination || !startDate || !endDate || !budgetRange) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required fields'
      });
    }

    const tripGroup = await prisma.tripGroup.create({
      data: {
        title,
        description,
        destination,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        budgetRange,
        maxMembers: maxMembers || 10,
        interests: interests || [],
        travelStyle,
        genderPreference: genderPreference || 'ANY',
        isPublic: isPublic !== false,
        creatorId: req.user.id,
        members: {
          create: {
            userId: req.user.id,
            status: 'APPROVED',
            role: 'ADMIN'
          }
        }
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            }
          }
        }
      }
    });

    res.status(201).json({
      status: 'success',
      data: { tripGroup }
    });
  } catch (error) {
    console.error('Create trip group error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create trip group',
      error: error.message
    });
  }
};

// Get All Trip Groups
exports.getAllTripGroups = async (req, res) => {
  try {
    const {
      destination,
      startDate,
      endDate,
      budgetRange,
      travelStyle,
      status = 'ACTIVE'
    } = req.query;

    const where = {
      isPublic: true,
      status
    };

    if (destination) where.destination = { contains: destination, mode: 'insensitive' };
    if (startDate) where.startDate = { gte: new Date(startDate) };
    if (endDate) where.endDate = { lte: new Date(endDate) };
    if (budgetRange) where.budgetRange = budgetRange;
    if (travelStyle) where.travelStyle = travelStyle;

    const tripGroups = await prisma.tripGroup.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        members: {
          where: { status: 'APPROVED' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            }
          }
        },
        _count: {
          select: { members: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { tripGroups }
    });
  } catch (error) {
    console.error('Get trip groups error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch trip groups',
      error: error.message
    });
  }
};

// Get Trip Group by ID
exports.getTripGroupById = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await prisma.tripGroup.findUnique({
      where: { id: groupId },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            bio: true
          }
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true,
                bio: true,
                interests: true,
                city: true,
                country: true
              }
            }
          },
          orderBy: { joinedAt: 'asc' }
        }
      }
    });

    if (!group) {
      return res.status(404).json({
        status: 'error',
        message: 'Trip group not found'
      });
    }

    const userMembership = group.members.find(m => m.userId === req.user.id);

    res.json({
      status: 'success',
      data: {
        group,
        userMembership: userMembership || null
      }
    });
  } catch (error) {
    console.error('Get group error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch group',
      error: error.message
    });
  }
};

// Update Trip Group
exports.updateTripGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const updates = req.body;

    const membership = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: req.user.id,
          groupId
        }
      }
    });

    if (!membership || membership.role !== 'ADMIN') {
      return res.status(403).json({
        status: 'error',
        message: 'Only group admins can update the group'
      });
    }

    const group = await prisma.tripGroup.update({
      where: { id: groupId },
      data: updates
    });

    res.json({
      status: 'success',
      data: { group }
    });
  } catch (error) {
    console.error('Update group error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update group',
      error: error.message
    });
  }
};

// Delete Trip Group
exports.deleteTripGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    const membership = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: req.user.id,
          groupId
        }
      }
    });

    if (!membership || membership.role !== 'ADMIN') {
      return res.status(403).json({
        status: 'error',
        message: 'Only group admins can delete the group'
      });
    }

    await prisma.tripGroup.delete({
      where: { id: groupId }
    });

    res.json({
      status: 'success',
      message: 'Group deleted successfully'
    });
  } catch (error) {
    console.error('Delete group error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete group',
      error: error.message
    });
  }
};

// Join Trip Group
exports.joinTripGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await prisma.tripGroup.findUnique({
      where: { id: groupId },
      include: {
        _count: {
          select: {
            members: {
              where: { status: 'APPROVED' }
            }
          }
        }
      }
    });

    if (!group) {
      return res.status(404).json({
        status: 'error',
        message: 'Trip group not found'
      });
    }

    if (group._count.members >= group.maxMembers) {
      return res.status(400).json({
        status: 'error',
        message: 'Group is full'
      });
    }

    const existing = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: req.user.id,
          groupId
        }
      }
    });

    if (existing) {
      return res.status(400).json({
        status: 'error',
        message: 'Already a member or pending approval'
      });
    }

    const member = await prisma.groupMember.create({
      data: {
        userId: req.user.id,
        groupId,
        status: 'PENDING'
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });

    try {
      const io = getIO();
      io.to(`user:${group.creatorId}`).emit('group:join-request', {
        groupId,
        creatorId: group.creatorId,
        member
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.json({
      status: 'success',
      data: { member }
    });
  } catch (error) {
    console.error('Join group error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to join group',
      error: error.message
    });
  }
};

// Leave Trip Group
exports.leaveTripGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    await prisma.groupMember.delete({
      where: {
        userId_groupId: {
          userId: req.user.id,
          groupId
        }
      }
    });

    try {
      const io = getIO();
      io.to(`group:${groupId}`).emit('group:member:left', {
        groupId,
        userId: req.user.id
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.json({
      status: 'success',
      message: 'Left group successfully'
    });
  } catch (error) {
    console.error('Leave group error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to leave group',
      error: error.message
    });
  }
};

// Approve Member
exports.approveMember = async (req, res) => {
  try {
    const { groupId, memberId } = req.params;

    const adminMembership = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: req.user.id,
          groupId
        }
      }
    });

    if (!adminMembership || adminMembership.role !== 'ADMIN') {
      return res.status(403).json({
        status: 'error',
        message: 'Only group admins can approve members'
      });
    }

    const member = await prisma.groupMember.update({
      where: { id: memberId },
      data: { status: 'APPROVED' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });

    try {
      const io = getIO();
      io.to(`user:${member.userId}`).emit('group:member:approved', {
        groupId,
        member
      });
      io.to(`group:${groupId}`).emit('group:member:joined', {
        groupId,
        member
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.json({
      status: 'success',
      data: { member }
    });
  } catch (error) {
    console.error('Approve member error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to approve member',
      error: error.message
    });
  }
};

// Reject Member
exports.rejectMember = async (req, res) => {
  try {
    const { groupId, memberId } = req.params;

    const adminMembership = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: req.user.id,
          groupId
        }
      }
    });

    if (!adminMembership || adminMembership.role !== 'ADMIN') {
      return res.status(403).json({
        status: 'error',
        message: 'Only group admins can reject members'
      });
    }

    const member = await prisma.groupMember.update({
      where: { id: memberId },
      data: { status: 'REJECTED' }
    });

    try {
      const io = getIO();
      io.to(`user:${member.userId}`).emit('group:member:rejected', {
        groupId
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.json({
      status: 'success',
      message: 'Member rejected'
    });
  } catch (error) {
    console.error('Reject member error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to reject member',
      error: error.message
    });
  }
};

// Get My Trip Groups
exports.getMyTripGroups = async (req, res) => {
  try {
    const memberships = await prisma.groupMember.findMany({
      where: {
        userId: req.user.id,
        status: 'APPROVED'
      },
      include: {
        group: {
          include: {
            creator: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            },
            members: {
              where: { status: 'APPROVED' },
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    profileImage: true
                  }
                }
              }
            },
            _count: {
              select: { members: true }
            }
          }
        }
      },
      orderBy: {
        joinedAt: 'desc'
      }
    });

    const tripGroups = memberships.map(m => m.group);

    res.json({
      status: 'success',
      data: { tripGroups }
    });
  } catch (error) {
    console.error('Get my groups error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch your groups',
      error: error.message
    });
  }
};

// Search Trip Groups
exports.searchTripGroups = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({
        status: 'error',
        message: 'Search query is required'
      });
    }

    const groups = await prisma.tripGroup.findMany({
      where: {
        isPublic: true,
        status: 'ACTIVE',
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { destination: { contains: query, mode: 'insensitive' } }
        ]
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        _count: {
          select: { members: true }
        }
      },
      take: 20
    });

    res.json({
      status: 'success',
      data: { groups }
    });
  } catch (error) {
    console.error('Search groups error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to search groups',
      error: error.message
    });
  }
};

// Get Group Messages
exports.getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { limit = 50, before } = req.query;

    const membership = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: req.user.id,
          groupId
        }
      }
    });

    if (!membership || membership.status !== 'APPROVED') {
      return res.status(403).json({
        status: 'error',
        message: 'You are not a member of this group'
      });
    }

    const where = { groupId };
    if (before) {
      where.createdAt = { lt: new Date(before) };
    }

    const messages = await prisma.groupMessage.findMany({
      where,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' }
    });

    const senderIds = [...new Set(messages.map(m => m.senderId))];
    const senders = await prisma.user.findMany({
      where: { id: { in: senderIds } },
      select: {
        id: true,
        name: true,
        profileImage: true
      }
    });

    res.json({
      status: 'success',
      data: {
        messages: messages.reverse(),
        senders
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
};

// Send Group Message
exports.sendGroupMessage = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { content } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Message content is required'
      });
    }

    const membership = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: req.user.id,
          groupId
        }
      }
    });

    if (!membership || membership.status !== 'APPROVED') {
      return res.status(403).json({
        status: 'error',
        message: 'You are not a member of this group'
      });
    }

    const message = await prisma.groupMessage.create({
      data: {
        groupId,
        senderId: req.user.id,
        content: content.trim()
      }
    });

    const sender = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        profileImage: true
      }
    });

    const messageWithSender = {
      ...message,
      sender
    };

    try {
      const io = getIO();
      io.to(`group:${groupId}`).emit('group:message:new', messageWithSender);
    } catch (err) {
      console.error('Socket emit error:', err);
    }

    res.status(201).json({
      status: 'success',
      data: { message: messageWithSender }
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to send message',
      error: error.message
    });
  }
};

// Find Matching Buddies
exports.findMatchingBuddies = async (req, res) => {
  try {
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        interests: true,
        travelStyle: true,
        budgetRange: true
      }
    });

    const matches = await prisma.user.findMany({
      where: {
        id: { not: req.user.id },
        role: 'TOURIST',
        isProfilePublic: true,
        interests: {
          hasSome: currentUser.interests
        }
      },
      select: {
        id: true,
        name: true,
        profileImage: true,
        bio: true,
        interests: true,
        travelStyle: true,
        budgetRange: true,
        city: true,
        country: true
      },
      take: 20
    });

    const scoredMatches = matches.map(user => {
      let score = 0;
      
      const commonInterests = user.interests.filter(i => 
        currentUser.interests.includes(i)
      ).length;
      score += (commonInterests / Math.max(user.interests.length, currentUser.interests.length || 1)) * 40;
      
      if (user.travelStyle === currentUser.travelStyle) score += 30;
      if (user.budgetRange === currentUser.budgetRange) score += 30;
      
      return { ...user, matchScore: Math.round(score) };
    });

    scoredMatches.sort((a, b) => b.matchScore - a.matchScore);

    res.json({
      status: 'success',
      data: { matches: scoredMatches.slice(0, 10) }
    });
  } catch (error) {
    console.error('Find matches error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to find matches',
      error: error.message
    });
  }
};

// Send Buddy Request
exports.sendBuddyRequest = async (req, res) => {
  try {
    const { receiverId, message } = req.body;

    if (receiverId === req.user.id) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot send request to yourself'
      });
    }

    const existing = await prisma.buddyRequest.findUnique({
      where: {
        senderId_receiverId: {
          senderId: req.user.id,
          receiverId
        }
      }
    });

    if (existing) {
      return res.status(400).json({
        status: 'error',
        message: 'Request already sent'
      });
    }

    const request = await prisma.buddyRequest.create({
      data: {
        senderId: req.user.id,
        receiverId,
        message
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

    try {
      const io = getIO();
      io.to(`user:${receiverId}`).emit('buddy-request:new', {
        receiverId,
        request
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.status(201).json({
      status: 'success',
      data: { request }
    });
  } catch (error) {
    console.error('Send buddy request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to send request',
      error: error.message
    });
  }
};

// Respond to Buddy Request
exports.respondToBuddyRequest = async (req, res) => {
  try {
    const { requestId, action } = req.params;

    const request = await prisma.buddyRequest.findUnique({
      where: { id: requestId }
    });

    if (!request) {
      return res.status(404).json({
        status: 'error',
        message: 'Request not found'
      });
    }

    if (request.receiverId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized'
      });
    }

    const newStatus = action === 'accept' ? 'ACCEPTED' : 'REJECTED';

    const updated = await prisma.buddyRequest.update({
      where: { id: requestId },
      data: { status: newStatus }
    });

    try {
      const io = getIO();
      io.to(`user:${request.senderId}`).emit('buddy-request:response', {
        requestId,
        status: newStatus,
        responderId: req.user.id
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.json({
      status: 'success',
      data: { request: updated }
    });
  } catch (error) {
    console.error('Respond to request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to respond to request',
      error: error.message
    });
  }
};

// Get My Buddy Requests
exports.getMyBuddyRequests = async (req, res) => {
  try {
    const sent = await prisma.buddyRequest.findMany({
      where: { senderId: req.user.id },
      include: {
        receiver: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            bio: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const received = await prisma.buddyRequest.findMany({
      where: { receiverId: req.user.id },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            bio: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { sent, received }
    });
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch requests',
      error: error.message
    });
  }
};

// Block User
exports.blockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    if (userId === req.user.id) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot block yourself'
      });
    }

    await prisma.blockedUser.create({
      data: {
        blockerId: req.user.id,
        blockedId: userId,
        reason
      }
    });

    res.json({
      status: 'success',
      message: 'User blocked successfully'
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to block user',
      error: error.message
    });
  }
};

// Unblock User
exports.unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;

    await prisma.blockedUser.deleteMany({
      where: {
        blockerId: req.user.id,
        blockedId: userId
      }
    });

    res.json({
      status: 'success',
      message: 'User unblocked'
    });
  } catch (error) {
    console.error('Unblock error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to unblock user',
      error: error.message
    });
  }
};

// Report User
exports.reportUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason, description } = req.body;

    if (!reason) {
      return res.status(400).json({
        status: 'error',
        message: 'Reason is required'
      });
    }

    await prisma.report.create({
      data: {
        reporterId: req.user.id,
        reportedId: userId,
        reason,
        description
      }
    });

    res.json({
      status: 'success',
      message: 'User reported successfully'
    });
  } catch (error) {
    console.error('Report user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to report user',
      error: error.message
    });
  }
};

// Update Travel Profile - COMPLETE VERSION
exports.updateTravelProfile = async (req, res) => {
  try {
    const {
      bio,
      interests,
      travelStyle,
      budgetRange,
      languagesSpoken,
      gender,
      dateOfBirth,
      city,
      country,
      isProfilePublic
    } = req.body;

    // Build update data object
    const updateData = {};
    
    // Only update fields that are provided
    if (bio !== undefined) updateData.bio = bio;
    if (interests !== undefined) updateData.interests = interests;
    if (travelStyle !== undefined) updateData.travelStyle = travelStyle;
    if (budgetRange !== undefined) updateData.budgetRange = budgetRange;
    if (languagesSpoken !== undefined) updateData.languagesSpoken = languagesSpoken;
    if (gender !== undefined) updateData.gender = gender;
    if (city !== undefined) updateData.city = city;
    if (country !== undefined) updateData.country = country;
    
    // Handle dateOfBirth conversion
    if (dateOfBirth) {
      updateData.dateOfBirth = new Date(dateOfBirth);
    }

    // Handle isProfilePublic (boolean)
    if (isProfilePublic !== undefined) {
      updateData.isProfilePublic = isProfilePublic;
    }

    console.log('📝 Updating user profile with:', updateData);

    // Update user with ALL fields returned
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        profileImage: true,
        isEmailVerified: true,
        isGuideVerified: true,
        guideVerificationStatus: true,
        // ✅ TRAVEL FIELDS
        bio: true,
        interests: true,
        travelStyle: true,
        budgetRange: true,
        languagesSpoken: true,
        gender: true,
        dateOfBirth: true,
        city: true,
        country: true,
        isProfilePublic: true,
        createdAt: true,
        updatedAt: true
      }
    });

    console.log('✅ Profile updated successfully:', {
      id: user.id,
      hasBio: !!user.bio,
      interestsCount: user.interests?.length || 0,
      hasTravelStyle: !!user.travelStyle
    });

    res.json({
      status: 'success',
      data: { user }
    });
  } catch (error) {
    console.error('❌ Update profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update profile',
      error: error.message
    });
  }
};




