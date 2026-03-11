import axios from './axiosConfig';

const BASE = '/api/trips';

// Groups
export const createTripGroup = (data) => axios.post(`${BASE}/groups`, data);
export const getAllTripGroups = (params) => axios.get(`${BASE}/groups`, { params });
export const getMyTripGroups = () => axios.get(`${BASE}/groups/my`);
export const searchTripGroups = (params) => axios.get(`${BASE}/groups/search`, { params });
export const getTripGroupById = (id) => axios.get(`${BASE}/groups/${id}`);
export const updateTripGroup = (id, data) => axios.put(`${BASE}/groups/${id}`, data);
export const deleteTripGroup = (id) => axios.delete(`${BASE}/groups/${id}`);

// Membership
export const joinTripGroup = (id, data) => axios.post(`${BASE}/groups/${id}/join`, data);
export const leaveTripGroup = (id) => axios.post(`${BASE}/groups/${id}/leave`);
export const approveMember = (groupId, memberId) => axios.put(`${BASE}/groups/${groupId}/members/${memberId}/approve`);
export const rejectMember = (groupId, memberId) => axios.put(`${BASE}/groups/${groupId}/members/${memberId}/reject`);

// Group Chat
export const getGroupMessages = (groupId, params) => axios.get(`${BASE}/groups/${groupId}/messages`, { params });
export const sendGroupMessage = (groupId, data) => axios.post(`${BASE}/groups/${groupId}/messages`, data);
