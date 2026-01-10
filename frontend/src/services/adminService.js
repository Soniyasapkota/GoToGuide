import API from './api';

export const adminService = {
  // Get all pending guides
  getPendingGuides: async () => {
    const response = await API.get('/admin/guides/pending');
    return response.data;
  },

  // Get all guides with optional filter
  getAllGuides: async (status = null) => {
    const params = status ? { status } : {};
    const response = await API.get('/admin/guides', { params });
    return response.data;
  },

  // Get guide details
  getGuideDetails: async (guideId) => {
    const response = await API.get(`/admin/guides/${guideId}`);
    return response.data;
  },

  // Approve guide
  approveGuide: async (guideId) => {
    const response = await API.put(`/admin/guides/${guideId}/approve`);
    return response.data;
  },

  // Reject guide
  rejectGuide: async (guideId, reason) => {
    const response = await API.put(`/admin/guides/${guideId}/reject`, { reason });
    return response.data;
  },
};