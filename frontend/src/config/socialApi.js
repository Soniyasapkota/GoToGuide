import axios from './axiosConfig';

const API_URL = '/api/social';

// ─── FOLLOW SYSTEM ───────────────────────────────────────────────────────────
export const followUser = (userId) => axios.post(`${API_URL}/follow/${userId}`);
export const unfollowUser = (userId) => axios.delete(`${API_URL}/unfollow/${userId}`);
export const getFollowStats = (userId) => axios.get(`${API_URL}/follow/stats/${userId}`);
export const getFollowers = (userId) => axios.get(`${API_URL}/followers/${userId}`);
export const getFollowing = (userId) => axios.get(`${API_URL}/following/${userId}`);
export const getSuggestedUsers = () => axios.get(`${API_URL}/suggested-users`);

// ─── POSTS ───────────────────────────────────────────────────────────────────
export const createPost = (postData) => axios.post(`${API_URL}/posts`, postData);
export const getFeed = (params) => axios.get(`${API_URL}/posts/feed`, { params });
export const getExplorePosts = (params) => axios.get(`${API_URL}/posts/explore`, { params });
export const getUserPosts = (userId, params) => axios.get(`${API_URL}/posts/user/${userId}`, { params });
export const deletePost = (postId) => axios.delete(`${API_URL}/posts/${postId}`);
export const reportPost = (postId, data) => axios.post(`${API_URL}/posts/${postId}/report`, data);

// ─── REACTIONS & COMMENTS ─────────────────────────────────────────────────────
export const reactToPost = (postId, type) => axios.post(`${API_URL}/posts/${postId}/react`, { type });
export const toggleReaction = (postId) => axios.post(`${API_URL}/posts/${postId}/react`);
export const addComment = (postId, content, parentId) => 
  axios.post(`${API_URL}/posts/${postId}/comments`, { content, parentId });
export const getComments = (postId) => axios.get(`${API_URL}/posts/${postId}/comments`);
export const deleteComment = (commentId) => axios.delete(`${API_URL}/comments/${commentId}`);

// ─── PROFILE ─────────────────────────────────────────────────────────────────
export const getUserProfile = (userId) => axios.get(`${API_URL}/profile/${userId}`);
export const getPublicProfile = (userId) => axios.get(`${API_URL}/profile/${userId}`);
export const updateTravelProfile = (data) => axios.put(`${API_URL}/profile/travel`, data);

// ─── MESSAGES ─────────────────────────────────────────────────────────────────
export const getConversations = () => axios.get(`${API_URL}/messages/conversations`);
export const getDirectMessages = (userId, params) => axios.get(`${API_URL}/messages/${userId}`, { params });
export const sendDirectMessage = (receiverId, content) => 
  axios.post(`${API_URL}/messages`, { receiverId, content });
export const getUnreadCount = () => axios.get(`${API_URL}/messages/unread-count`);

// ─── SAFETY ───────────────────────────────────────────────────────────────────
export const blockUser = (userId, reason) => axios.post(`${API_URL}/block/${userId}`, { reason });
export const unblockUser = (userId) => axios.delete(`${API_URL}/unblock/${userId}`);
export const reportUser = (userId, reason, description) => 
  axios.post(`${API_URL}/report/${userId}`, { reason, description });