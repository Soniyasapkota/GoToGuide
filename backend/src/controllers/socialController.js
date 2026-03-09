const { prisma } = require('../config/database');
const { getIO } = require('../config/socket');



exports.followUser = async (req, res) => {
  try {
    const { userId } = req.params;
    if (userId === req.user.id) return res.status(400).json({ status: 'error', message: 'Cannot follow yourself' });

    const existing = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: req.user.id, followingId: userId } }
    });
    if (existing) return res.status(400).json({ status: 'error', message: 'Already following' });

    await prisma.follow.create({ data: { followerId: req.user.id, followingId: userId } });
    try { getIO().to(`user:${userId}`).emit('user:followed', { by: req.user.name, userId: req.user.id }); } catch (_) {}

    res.json({ status: 'success', message: 'Now following' });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.unfollowUser = async (req, res) => {
  try {
    const { userId } = req.params;
    await prisma.follow.deleteMany({ where: { followerId: req.user.id, followingId: userId } });
    res.json({ status: 'success', message: 'Unfollowed' });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getFollowStats = async (req, res) => {
  try {
    const { userId } = req.params;
    const [followers, following, isFollowing] = await Promise.all([
      prisma.follow.count({ where: { followingId: userId } }),
      prisma.follow.count({ where: { followerId: userId } }),
      prisma.follow.findUnique({ where: { followerId_followingId: { followerId: req.user.id, followingId: userId } } })
    ]);
    res.json({ status: 'success', data: { followersCount: followers, followingCount: following, isFollowing: !!isFollowing } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getFollowers = async (req, res) => {
  try {
    const { userId } = req.params;
    const rows = await prisma.follow.findMany({
      where: { followingId: userId },
      include: { follower: { select: { id: true, name: true, profileImage: true, bio: true, city: true, country: true } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ status: 'success', data: { followers: rows.map(r => r.follower) } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getFollowing = async (req, res) => {
  try {
    const { userId } = req.params;
    const rows = await prisma.follow.findMany({
      where: { followerId: userId },
      include: { following: { select: { id: true, name: true, profileImage: true, bio: true, city: true, country: true } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ status: 'success', data: { following: rows.map(r => r.following) } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getSuggestedUsers = async (req, res) => {
  try {
    const following = await prisma.follow.findMany({ where: { followerId: req.user.id }, select: { followingId: true } });
    const excluded = [...following.map(f => f.followingId), req.user.id];
    const users = await prisma.user.findMany({
      where: { id: { notIn: excluded }, isProfilePublic: true, role: 'TOURIST' },
      select: { id: true, name: true, profileImage: true, bio: true, city: true, country: true },
      take: 8, orderBy: { createdAt: 'desc' }
    });
    res.json({ status: 'success', data: { users } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

// ─── POSTS ───────────────────────────────────────────────────────────────────

exports.createPost = async (req, res) => {
  try {
    const { type, caption, images, location, latitude, longitude, tags, isPublic } = req.body;
    const post = await prisma.travelPost.create({
      data: {
        userId: req.user.id,
        type: type || 'PHOTO',
        caption,
        images: images || [],
        location,
        latitude:  latitude  ? parseFloat(latitude)  : null,
        longitude: longitude ? parseFloat(longitude) : null,
        tags: tags || [],
        isPublic: isPublic !== false
      },
      include: { user: { select: { id: true, name: true, profileImage: true, city: true, country: true } } }
    });
    try { getIO().emit('post:new', { userId: req.user.id, post }); } catch (_) {}
    res.status(201).json({ status: 'success', data: { post } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getNewsFeed = async (req, res) => {
  try {
    const { limit = 12, skip = 0 } = req.query;
    const following = await prisma.follow.findMany({ where: { followerId: req.user.id }, select: { followingId: true } });
    const ids = [...following.map(f => f.followingId), req.user.id];

    const [posts, total] = await Promise.all([
      prisma.travelPost.findMany({
        where: { userId: { in: ids }, isPublic: true },
        include: {
          user: { select: { id: true, name: true, profileImage: true, city: true, country: true } },
          reactions: { where: { userId: req.user.id }, select: { type: true } },
          _count: { select: { reactions: true, comments: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit), skip: parseInt(skip)
      }),
      prisma.travelPost.count({ where: { userId: { in: ids }, isPublic: true } })
    ]);

    res.json({ status: 'success', data: { posts, total, hasMore: parseInt(skip) + posts.length < total } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getExploreFeed = async (req, res) => {
  try {
    const { limit = 12, skip = 0, location, tag } = req.query;
    const where = { isPublic: true, userId: { not: req.user.id } };
    if (location) where.location = { contains: location, mode: 'insensitive' };
    if (tag)      where.tags     = { has: tag };

    const [posts, total] = await Promise.all([
      prisma.travelPost.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, profileImage: true, city: true, country: true } },
          reactions: { where: { userId: req.user.id }, select: { type: true } },
          _count: { select: { reactions: true, comments: true } }
        },
        orderBy: [{ likesCount: 'desc' }, { createdAt: 'desc' }],
        take: parseInt(limit), skip: parseInt(skip)
      }),
      prisma.travelPost.count({ where })
    ]);
    res.json({ status: 'success', data: { posts, total, hasMore: parseInt(skip) + posts.length < total } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getUserPosts = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 18, skip = 0 } = req.query;
    const where = { userId, OR: [{ isPublic: true }, { userId: req.user.id }] };

    const [posts, total] = await Promise.all([
      prisma.travelPost.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, profileImage: true } },
          reactions: { where: { userId: req.user.id }, select: { type: true } },
          _count: { select: { reactions: true, comments: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit), skip: parseInt(skip)
      }),
      prisma.travelPost.count({ where })
    ]);
    res.json({ status: 'success', data: { posts, total, hasMore: parseInt(skip) + posts.length < total } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.deletePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await prisma.travelPost.findUnique({ where: { id: postId }, select: { userId: true } });
    if (!post) return res.status(404).json({ status: 'error', message: 'Post not found' });
    if (post.userId !== req.user.id) return res.status(403).json({ status: 'error', message: 'Not authorized' });
    await prisma.travelPost.delete({ where: { id: postId } });
    res.json({ status: 'success', message: 'Post deleted' });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.reportPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const { reason = 'SPAM' } = req.body;
    const post = await prisma.travelPost.findUnique({ where: { id: postId }, select: { userId: true } });
    if (!post) return res.status(404).json({ status: 'error', message: 'Post not found' });
    await prisma.report.create({
      data: { reporterId: req.user.id, reportedId: post.userId, reason, description: `Post ID: ${postId}` }
    });
    res.json({ status: 'success', message: 'Reported' });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

// ─── REACTIONS ───────────────────────────────────────────────────────────────

exports.toggleReaction = async (req, res) => {
  try {
    const { postId } = req.params;
    const { type = 'LIKE' } = req.body;
    const existing = await prisma.postReaction.findUnique({ where: { postId_userId: { postId, userId: req.user.id } } });

    if (existing) {
      await prisma.postReaction.delete({ where: { id: existing.id } });
      await prisma.travelPost.update({ where: { id: postId }, data: { likesCount: { decrement: 1 } } });
      return res.json({ status: 'success', data: { action: 'removed' } });
    }

    await prisma.postReaction.create({ data: { postId, userId: req.user.id, type } });
    await prisma.travelPost.update({ where: { id: postId }, data: { likesCount: { increment: 1 } } });

    const post = await prisma.travelPost.findUnique({ where: { id: postId }, select: { userId: true } });
    try { getIO().to(`user:${post.userId}`).emit('post:reaction', { postId, by: req.user.name, type }); } catch (_) {}

    res.json({ status: 'success', data: { action: 'added', type } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

// ─── COMMENTS ────────────────────────────────────────────────────────────────

exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, parentId } = req.body;
    if (!content?.trim()) return res.status(400).json({ status: 'error', message: 'Content required' });

    const comment = await prisma.postComment.create({
      data: { postId, userId: req.user.id, content: content.trim(), parentId: parentId || null },
      include: { user: { select: { id: true, name: true, profileImage: true } } }
    });
    await prisma.travelPost.update({ where: { id: postId }, data: { commentsCount: { increment: 1 } } });

    const post = await prisma.travelPost.findUnique({ where: { id: postId }, select: { userId: true } });
    try { getIO().to(`user:${post.userId}`).emit('post:comment', { postId, comment }); } catch (_) {}

    res.status(201).json({ status: 'success', data: { comment } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getComments = async (req, res) => {
  try {
    const { postId } = req.params;
    const comments = await prisma.postComment.findMany({
      where: { postId, parentId: null },
      include: {
        user: { select: { id: true, name: true, profileImage: true } },
        replies: {
          include: { user: { select: { id: true, name: true, profileImage: true } } },
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ status: 'success', data: { comments } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const comment = await prisma.postComment.findUnique({ where: { id: commentId }, select: { userId: true, postId: true } });
    if (!comment) return res.status(404).json({ status: 'error', message: 'Not found' });
    if (comment.userId !== req.user.id) return res.status(403).json({ status: 'error', message: 'Not authorized' });
    await prisma.postComment.delete({ where: { id: commentId } });
    await prisma.travelPost.update({ where: { id: comment.postId }, data: { commentsCount: { decrement: 1 } } });
    res.json({ status: 'success', message: 'Deleted' });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

// ─── PUBLIC PROFILE ───────────────────────────────────────────────────────────

exports.getPublicProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, profileImage: true, bio: true,
        interests: true, travelStyle: true, languagesSpoken: true,
        city: true, country: true, isProfilePublic: true, createdAt: true
      }
    });
    if (!user || !user.isProfilePublic) return res.status(404).json({ status: 'error', message: 'Profile not found' });

    const [postCount, followerCount, followingCount, isFollowing] = await Promise.all([
      prisma.travelPost.count({ where: { userId, isPublic: true } }),
      prisma.follow.count({ where: { followingId: userId } }),
      prisma.follow.count({ where: { followerId: userId } }),
      prisma.follow.findUnique({ where: { followerId_followingId: { followerId: req.user.id, followingId: userId } } })
    ]);

    res.json({ status: 'success', data: { user, stats: { postCount, followerCount, followingCount }, isFollowing: !!isFollowing } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

// ─── DIRECT MESSAGES ─────────────────────────────────────────────────────────

exports.getConversations = async (req, res) => {
  try {
    const messages = await prisma.message.findMany({
      where: { OR: [{ senderId: req.user.id }, { receiverId: req.user.id }] },
      orderBy: { createdAt: 'desc' }
    });

    const conversationMap = new Map();
    for (const msg of messages) {
      const otherId = msg.senderId === req.user.id ? msg.receiverId : msg.senderId;
      if (!conversationMap.has(otherId)) conversationMap.set(otherId, msg);
    }

    const otherIds = [...conversationMap.keys()];
    if (!otherIds.length) return res.json({ status: 'success', data: { conversations: [] } });

    const [users, unreadCounts] = await Promise.all([
      prisma.user.findMany({ where: { id: { in: otherIds } }, select: { id: true, name: true, profileImage: true, city: true } }),
      Promise.all(otherIds.map(id => prisma.message.count({ where: { senderId: id, receiverId: req.user.id, isRead: false } })))
    ]);

    const conversations = users
      .map((u, i) => ({ user: u, lastMessage: conversationMap.get(u.id), unreadCount: unreadCounts[i] }))
      .sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));

    res.json({ status: 'success', data: { conversations } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getDirectMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, before } = req.query;
    const where = { OR: [{ senderId: req.user.id, receiverId: userId }, { senderId: userId, receiverId: req.user.id }] };
    if (before) where.createdAt = { lt: new Date(before) };

    const messages = await prisma.message.findMany({ where, orderBy: { createdAt: 'desc' }, take: parseInt(limit) });

    await prisma.message.updateMany({ where: { senderId: userId, receiverId: req.user.id, isRead: false }, data: { isRead: true } });

    res.json({ status: 'success', data: { messages: messages.reverse() } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.sendDirectMessage = async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    if (!content?.trim()) return res.status(400).json({ status: 'error', message: 'Content required' });

    const message = await prisma.message.create({ data: { senderId: req.user.id, receiverId, content: content.trim() } });

    const sender = { id: req.user.id, name: req.user.name, profileImage: req.user.profileImage };
    try { getIO().to(`user:${receiverId}`).emit('message:new', { ...message, sender }); } catch (_) {}

    res.status(201).json({ status: 'success', data: { message } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const count = await prisma.message.count({ where: { receiverId: req.user.id, isRead: false } });
    res.json({ status: 'success', data: { count } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

// ─── SAFETY ───────────────────────────────────────────────────────────────────

exports.blockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    if (userId === req.user.id) return res.status(400).json({ status: 'error', message: 'Cannot block yourself' });
    await prisma.blockedUser.upsert({
      where: { blockerId_blockedId: { blockerId: req.user.id, blockedId: userId } },
      create: { blockerId: req.user.id, blockedId: userId, reason: req.body.reason },
      update: {}
    });
    res.json({ status: 'success', message: 'User blocked' });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    await prisma.blockedUser.deleteMany({ where: { blockerId: req.user.id, blockedId: userId } });
    res.json({ status: 'success', message: 'Unblocked' });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

exports.reportUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason, description } = req.body;
    if (!reason) return res.status(400).json({ status: 'error', message: 'Reason required' });
    await prisma.report.create({ data: { reporterId: req.user.id, reportedId: userId, reason, description } });
    res.json({ status: 'success', message: 'Reported' });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};

// ─── TRAVEL PROFILE ───────────────────────────────────────────────────────────

exports.updateTravelProfile = async (req, res) => {
  try {
    const allowed = ['bio', 'interests', 'travelStyle', 'budgetRange', 'languagesSpoken', 'gender', 'city', 'country', 'isProfilePublic'];
    const updateData = {};
    for (const key of allowed) { if (req.body[key] !== undefined) updateData[key] = req.body[key]; }
    if (req.body.dateOfBirth) updateData.dateOfBirth = new Date(req.body.dateOfBirth);

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: {
        id: true, name: true, email: true, role: true, phone: true, profileImage: true,
        isEmailVerified: true, isGuideVerified: true, guideVerificationStatus: true,
        bio: true, interests: true, travelStyle: true, budgetRange: true,
        languagesSpoken: true, gender: true, dateOfBirth: true,
        city: true, country: true, isProfilePublic: true, createdAt: true, updatedAt: true
      }
    });
    res.json({ status: 'success', data: { user } });
  } catch (e) { res.status(500).json({ status: 'error', message: e.message }); }
};