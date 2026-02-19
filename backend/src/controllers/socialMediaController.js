const { prisma } = require('../config/database');
const { getIO } = require('../config/socket');

// ========== POSTS ==========

// Create Post
exports.createPost = async (req, res) => {
  try {
    const {
      type,
      caption,
      images,
      location,
      latitude,
      longitude,
      tags,
      tripGroupId,
      isPublic
    } = req.body;

    const post = await prisma.travelPost.create({
      data: {
        userId: req.user.id,
        type: type || 'PHOTO',
        caption,
        images: images || [],
        location,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        tags: tags || [],
        tripGroupId,
        isPublic: isPublic !== false
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            city: true,
            country: true
          }
        }
      }
    });

    // Notify followers
    try {
      const io = getIO();
      io.emit('post:new', {
        userId: req.user.id,
        post
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.status(201).json({
      status: 'success',
      data: { post }
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create post',
      error: error.message
    });
  }
};

// Get News Feed (posts from followed users + own posts)
exports.getNewsFeed = async (req, res) => {
  try {
    const { limit = 20, skip = 0 } = req.query;

    // Get users that current user follows
    const following = await prisma.follow.findMany({
      where: { followerId: req.user.id },
      select: { followingId: true }
    });

    const followingIds = following.map(f => f.followingId);
    followingIds.push(req.user.id); // Include own posts

    const posts = await prisma.travelPost.findMany({
      where: {
        userId: { in: followingIds },
        isPublic: true
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            city: true,
            country: true
          }
        },
        reactions: {
          where: { userId: req.user.id },
          select: { type: true }
        },
        _count: {
          select: {
            reactions: true,
            comments: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit),
      skip: parseInt(skip)
    });

    res.json({
      status: 'success',
      data: { posts }
    });
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch feed',
      error: error.message
    });
  }
};

// Get Explore Feed (trending posts from all users)
exports.getExploreFeed = async (req, res) => {
  try {
    const { limit = 20, skip = 0 } = req.query;

    const posts = await prisma.travelPost.findMany({
      where: {
        isPublic: true,
        userId: { not: req.user.id }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            city: true,
            country: true
          }
        },
        _count: {
          select: {
            reactions: true,
            comments: true
          }
        }
      },
      orderBy: [
        { likesCount: 'desc' },
        { createdAt: 'desc' }
      ],
      take: parseInt(limit),
      skip: parseInt(skip)
    });

    res.json({
      status: 'success',
      data: { posts }
    });
  } catch (error) {
    console.error('Get explore error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch explore feed',
      error: error.message
    });
  }
};

// Get User's Posts
exports.getUserPosts = async (req, res) => {
  try {
    const { userId } = req.params;

    const posts = await prisma.travelPost.findMany({
      where: {
        userId,
        OR: [
          { isPublic: true },
          { userId: req.user.id } // Can see own private posts
        ]
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        _count: {
          select: {
            reactions: true,
            comments: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { posts }
    });
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch posts',
      error: error.message
    });
  }
};

// Delete Post
exports.deletePost = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await prisma.travelPost.findUnique({
      where: { id: postId },
      select: { userId: true }
    });

    if (!post) {
      return res.status(404).json({
        status: 'error',
        message: 'Post not found'
      });
    }

    if (post.userId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete this post'
      });
    }

    await prisma.travelPost.delete({
      where: { id: postId }
    });

    res.json({
      status: 'success',
      message: 'Post deleted successfully'
    });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete post',
      error: error.message
    });
  }
};



// ========== REACTIONS ==========

// Toggle Reaction
exports.toggleReaction = async (req, res) => {
  try {
    const { postId } = req.params;
    const { type } = req.body;

    const existing = await prisma.postReaction.findUnique({
      where: {
        postId_userId: {
          postId,
          userId: req.user.id
        }
      }
    });

    if (existing) {
      // Remove reaction
      await prisma.postReaction.delete({
        where: { id: existing.id }
      });

      await prisma.travelPost.update({
        where: { id: postId },
        data: { likesCount: { decrement: 1 } }
      });

      return res.json({
        status: 'success',
        data: { action: 'removed' }
      });
    }

    // Add reaction
    await prisma.postReaction.create({
      data: {
        postId,
        userId: req.user.id,
        type: type || 'LIKE'
      }
    });

    await prisma.travelPost.update({
      where: { id: postId },
      data: { likesCount: { increment: 1 } }
    });

    // Notify post owner
    const post = await prisma.travelPost.findUnique({
      where: { id: postId },
      select: { userId: true }
    });

    try {
      const io = getIO();
      io.to(`user:${post.userId}`).emit('post:reaction', {
        postId,
        by: req.user.name,
        type
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.json({
      status: 'success',
      data: { action: 'added', type }
    });
  } catch (error) {
    console.error('Toggle reaction error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to toggle reaction',
      error: error.message
    });
  }
};

// ========== COMMENTS ==========

// Add Comment
exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content, parentId } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Comment content is required'
      });
    }

    const comment = await prisma.postComment.create({
      data: {
        postId,
        userId: req.user.id,
        content: content.trim(),
        parentId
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

    await prisma.travelPost.update({
      where: { id: postId },
      data: { commentsCount: { increment: 1 } }
    });

    // Notify post owner
    const post = await prisma.travelPost.findUnique({
      where: { id: postId },
      select: { userId: true }
    });

    try {
      const io = getIO();
      io.to(`user:${post.userId}`).emit('post:comment', {
        postId,
        comment
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.status(201).json({
      status: 'success',
      data: { comment }
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to add comment',
      error: error.message
    });
  }
};

// Get Comments
exports.getComments = async (req, res) => {
  try {
    const { postId } = req.params;

    const comments = await prisma.postComment.findMany({
      where: {
        postId,
        parentId: null // Only top-level comments
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        replies: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            }
          },
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { comments }
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch comments',
      error: error.message
    });
  }
};


// Delete Comment
exports.deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    const comment = await prisma.postComment.findUnique({
      where: { id: commentId },
      select: { userId: true, postId: true }
    });

    if (!comment) {
      return res.status(404).json({
        status: 'error',
        message: 'Comment not found'
      });
    }

    if (comment.userId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to delete this comment'
      });
    }

    await prisma.postComment.delete({
      where: { id: commentId }
    });

    // Decrement comment count
    await prisma.travelPost.update({
      where: { id: comment.postId },
      data: { commentsCount: { decrement: 1 } }
    });

    res.json({
      status: 'success',
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete comment',
      error: error.message
    });
  }
};


// ========== FOLLOW SYSTEM ==========

// Follow User
exports.followUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (userId === req.user.id) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot follow yourself'
      });
    }

    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: req.user.id,
          followingId: userId
        }
      }
    });

    if (existing) {
      return res.status(400).json({
        status: 'error',
        message: 'Already following'
      });
    }

    await prisma.follow.create({
      data: {
        followerId: req.user.id,
        followingId: userId
      }
    });

    // Notify
    try {
      const io = getIO();
      io.to(`user:${userId}`).emit('user:followed', {
        by: req.user.name,
        userId: req.user.id
      });
    } catch (err) {
      console.error('Socket error:', err);
    }

    res.json({
      status: 'success',
      message: 'Now following'
    });
  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to follow user',
      error: error.message
    });
  }
};

// Unfollow User
exports.unfollowUser = async (req, res) => {
  try {
    const { userId } = req.params;

    await prisma.follow.deleteMany({
      where: {
        followerId: req.user.id,
        followingId: userId
      }
    });

    res.json({
      status: 'success',
      message: 'Unfollowed'
    });
  } catch (error) {
    console.error('Unfollow error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to unfollow',
      error: error.message
    });
  }
};

// Get Followers/Following
exports.getFollowStats = async (req, res) => {
  try {
    const { userId } = req.params;

    const [followers, following] = await Promise.all([
      prisma.follow.count({ where: { followingId: userId } }),
      prisma.follow.count({ where: { followerId: userId } })
    ]);

    const isFollowing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: req.user.id,
          followingId: userId
        }
      }
    });

    res.json({
      status: 'success',
      data: {
        followersCount: followers,
        followingCount: following,
        isFollowing: !!isFollowing
      }
    });
  } catch (error) {
    console.error('Get follow stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch stats',
      error: error.message
    });
  }
};

// Get Followers List
exports.getFollowers = async (req, res) => {
  try {
    const { userId } = req.params;

    const followers = await prisma.follow.findMany({
      where: { followingId: userId },
      include: {
        follower: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            bio: true,
            city: true,
            country: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { followers: followers.map(f => f.follower) }
    });
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch followers',
      error: error.message
    });
  }
};

// Get Following List
exports.getFollowing = async (req, res) => {
  try {
    const { userId } = req.params;

    const following = await prisma.follow.findMany({
      where: { followerId: userId },
      include: {
        following: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            bio: true,
            city: true,
            country: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { following: following.map(f => f.following) }
    });
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch following',
      error: error.message
    });
  }
};

// ========== STORIES ==========

// Create Story
exports.createStory = async (req, res) => {
  try {
    const { type, content, caption, location } = req.body;

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    const story = await prisma.travelStory.create({
      data: {
        userId: req.user.id,
        type: type || 'IMAGE',
        content,
        caption,
        location,
        expiresAt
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

    res.status(201).json({
      status: 'success',
      data: { story }
    });
  } catch (error) {
    console.error('Create story error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create story',
      error: error.message
    });
  }
};

// Get Active Stories (from followed users)
exports.getStories = async (req, res) => {
  try {
    const following = await prisma.follow.findMany({
      where: { followerId: req.user.id },
      select: { followingId: true }
    });

    const followingIds = following.map(f => f.followingId);
    followingIds.push(req.user.id);

    const stories = await prisma.travelStory.findMany({
      where: {
        userId: { in: followingIds },
        expiresAt: { gt: new Date() }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        views: {
          where: { userId: req.user.id },
          select: { viewedAt: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Group by user
    const grouped = stories.reduce((acc, story) => {
      if (!acc[story.userId]) {
        acc[story.userId] = {
          user: story.user,
          stories: [],
          hasViewed: false
        };
      }
      acc[story.userId].stories.push(story);
      if (story.views.length > 0) {
        acc[story.userId].hasViewed = true;
      }
      return acc;
    }, {});

    res.json({
      status: 'success',
      data: { stories: Object.values(grouped) }
    });
  } catch (error) {
    console.error('Get stories error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch stories',
      error: error.message
    });
  }
};

// View Story
exports.viewStory = async (req, res) => {
  try {
    const { storyId } = req.params;

    await prisma.storyView.upsert({
      where: {
        storyId_userId: {
          storyId,
          userId: req.user.id
        }
      },
      create: {
        storyId,
        userId: req.user.id
      },
      update: {
        viewedAt: new Date()
      }
    });

    await prisma.travelStory.update({
      where: { id: storyId },
      data: { viewsCount: { increment: 1 } }
    });

    res.json({
      status: 'success',
      message: 'Story viewed'
    });
  } catch (error) {
    console.error('View story error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to view story',
      error: error.message
    });
  }
};

// Check-in
exports.createCheckIn = async (req, res) => {
  try {
    const {
      location,
      latitude,
      longitude,
      caption,
      image,
      tripGroupId
    } = req.body;

    const checkIn = await prisma.checkIn.create({
      data: {
        userId: req.user.id,
        location,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        caption,
        image,
        tripGroupId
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

    res.status(201).json({
      status: 'success',
      data: { checkIn }
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to check-in',
      error: error.message
    });
  }
};

// Get Check-ins
exports.getCheckIns = async (req, res) => {
  try {
    const { userId } = req.params;

    const checkIns = await prisma.checkIn.findMany({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },
        tripGroup: {
          select: {
            id: true,
            title: true,
            destination: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { checkIns }
    });
  } catch (error) {
    console.error('Get check-ins error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch check-ins',
      error: error.message
    });
  }
};

// Create Recommendation
exports.createRecommendation = async (req, res) => {
  try {
    const {
      name,
      type,
      location,
      address,
      latitude,
      longitude,
      rating,
      review,
      images,
      tags,
      priceRange
    } = req.body;

    const recommendation = await prisma.placeRecommendation.create({
      data: {
        userId: req.user.id,
        name,
        type,
        location,
        address,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        rating,
        review,
        images: images || [],
        tags: tags || [],
        priceRange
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

    res.status(201).json({
      status: 'success',
      data: { recommendation }
    });
  } catch (error) {
    console.error('Create recommendation error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create recommendation',
      error: error.message
    });
  }
};

// Get Recommendations
exports.getRecommendations = async (req, res) => {
  try {
    const { location, type, limit = 20 } = req.query;

    const where = {};
    if (location) where.location = { contains: location, mode: 'insensitive' };
    if (type) where.type = type;

    const recommendations = await prisma.placeRecommendation.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      },
      orderBy: [
        { rating: 'desc' },
        { createdAt: 'desc' }
      ],
      take: parseInt(limit)
    });

    res.json({
      status: 'success',
      data: { recommendations }
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch recommendations',
      error: error.message
    });
  }
};