import axios from './axiosConfig';

const API_URL = '/api/notifications';

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────

export const getNotifications = (params) => axios.get(API_URL, { params });
export const markAsRead = (notificationId) => axios.put(`${API_URL}/${notificationId}/read`);
export const markAllAsRead = () => axios.put(`${API_URL}/read-all`);
export const deleteNotification = (notificationId) => axios.delete(`${API_URL}/${notificationId}`);
export const getUnreadCount = () => axios.get(`${API_URL}/unread-count`);