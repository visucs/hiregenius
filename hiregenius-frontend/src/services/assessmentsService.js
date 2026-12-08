import api from './api';

export const assessmentsService = {
  listForJob: async (jobId) => {
    const res = await api.get(`/assessments/jobs/${jobId}`);
    return res.data;
  },

  generateForJob: async (jobId, options = {}) => {
    const res = await api.post(`/assessments/jobs/${jobId}/generate`, options);
    return res.data;
  },

  updateStatus: async (assessmentId, status) => {
    const res = await api.patch(`/assessments/${assessmentId}/status`, { status });
    return res.data;
  },

  deleteAssessment: async (assessmentId) => {
    const res = await api.delete(`/assessments/${assessmentId}`);
    return res.data;
  },
};

export default assessmentsService;
