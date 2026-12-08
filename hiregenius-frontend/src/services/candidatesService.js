import api from './api';

/**
 * Service for Core API Candidates endpoints (Phase 3).
 * Interacts with /api/candidates.
 * Bearer JWT is attached automatically by the api Axios client.
 */
export const candidatesService = {
  /**
   * Upload or update resume reference for the authenticated candidate
   * POST /api/candidates/me/resume
   * @param {FormData} formData - Must contain field 'resume' with PDF or DOCX file (max 5MB)
   */
  uploadResume: async (formData) => {
    const res = await api.post('/candidates/me/resume', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  /**
   * Get authenticated candidate's own profile and resume info
   * GET /api/candidates/me
   * Note: Returns 404 if no resume has been uploaded yet.
   */
  getMyProfile: async () => {
    const res = await api.get('/candidates/me');
    return res.data;
  },

  /**
   * Get candidate detail for a recruiter (Recruiter only)
   * GET /api/candidates/:id
   * Enforces ownership-adjacent check: returns 403 if candidate has not applied to caller's jobs.
   * @param {string|number} id - Candidate ID
   */
  getCandidateById: async (id) => {
    const res = await api.get(`/candidates/${id}`);
    return res.data;
  },

  /**
   * Get candidate notification preferences
   * GET /api/candidates/me/preferences
   */
  getPreferences: async () => {
    const res = await api.get('/candidates/me/preferences');
    return res.data;
  },

  /**
   * Update candidate notification preferences
   * PATCH /api/candidates/me/preferences
   * @param {{ job_alerts_opt_in: boolean }} payload
   */
  updatePreferences: async (payload) => {
    const res = await api.patch('/candidates/me/preferences', payload);
    return res.data;
  },

  /**
   * Get authenticated candidate's own parsed resume data (Phase 6)
   * GET /api/candidates/me/resume/parsed
   * Note: Returns 404 if parsing is still pending or no resume exists.
   */
  getParsedResume: async () => {
    const res = await api.get('/candidates/me/resume/parsed');
    return res.data;
  },

  /**
   * Get candidate's parsed resume data for a recruiter (Phase 6, Recruiter only)
   * GET /api/candidates/:id/resume/parsed
   * Enforces application ownership check: returns 403 if candidate has not applied to caller's jobs.
   * @param {string|number} candidateId - Candidate ID
   */
  getCandidateParsedResume: async (candidateId) => {
    const res = await api.get(`/candidates/${candidateId}/resume/parsed`);
    return res.data;
  },

  /**
   * Run general ATS check on candidate resume
   * POST /api/candidates/me/ats-check
   * @param {FormData} [formData] - Optional file upload ('resume')
   */
  checkGeneralAts: async (formData = null) => {
    const config = formData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
    const res = await api.post('/candidates/me/ats-check', formData || {}, config);
    return res.data;
  },

  /**
   * Get candidate's own ATS result
   * GET /api/candidates/me/ats
   * @param {string|number} [jobId] - Optional job ID filter
   */
  getMyAts: async (jobId = null) => {
    const res = await api.get('/candidates/me/ats', {
      params: jobId ? { jobId } : {},
    });
    return res.data;
  },

  /**
   * Get candidate's editable About & Profile details
   * GET /api/candidates/me/profile
   */
  getProfileDetails: async () => {
    const res = await api.get('/candidates/me/profile');
    return res.data;
  },

  /**
   * Update candidate's editable About & Profile details
   * PUT /api/candidates/me/profile
   * @param {object} payload
   */
  updateProfileDetails: async (payload) => {
    const res = await api.put('/candidates/me/profile', payload);
    return res.data;
  },
};

export default candidatesService;
