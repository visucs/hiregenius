import api from './api';

export const profilesService = {
  getMyProfile: async () => {
    const res = await api.get('/profiles/me');
    return res.data;
  },

  updateMyProfile: async (payload) => {
    const res = await api.put('/profiles/me', payload);
    return res.data;
  },
};

export default profilesService;
