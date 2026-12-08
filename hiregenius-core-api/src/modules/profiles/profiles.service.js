const profilesRepository = require('./profiles.repository');

class ProfilesService {
  _format(row) {
    let extra = {};
    if (row?.profile_data) {
      try {
        extra = typeof row.profile_data === 'string'
          ? JSON.parse(row.profile_data)
          : row.profile_data;
      } catch {
        extra = {};
      }
    }

    return {
      name: row?.user_name || '',
      email: row?.user_email || '',
      role: row?.role || 'CANDIDATE',
      phone: row?.phone || '',
      location: row?.location || '',
      linkedin: row?.linkedin_url || '',
      github: row?.github_url || '',
      portfolio: row?.portfolio_url || '',
      summary: row?.summary || '',
      skills: Array.isArray(extra.skills) ? extra.skills : [],
      languages: Array.isArray(extra.languages) ? extra.languages : [],
      hobbies: Array.isArray(extra.hobbies) ? extra.hobbies : [],
      resume_title: extra.resume_title || '',
      resume_design: extra.resume_design && typeof extra.resume_design === 'object' ? extra.resume_design : null,
      education: Array.isArray(extra.education) ? extra.education : [],
      projects: Array.isArray(extra.projects) ? extra.projects : [],
      experience: Array.isArray(extra.experience) ? extra.experience : [],
      certificates: Array.isArray(extra.certificates) ? extra.certificates : [],
      resumes: Array.isArray(extra.resumes) ? extra.resumes : [],
    };
  }

  async getMyProfile(userId, role) {
    const row = await profilesRepository.findByUserId(userId);
    return this._format({ ...row, role: row?.role || role || 'CANDIDATE' });
  }

  async updateMyProfile(userId, role, payload = {}) {
    const existing = await profilesRepository.findByUserId(userId);
    const current = this._format(existing);

    const profileData = {
      skills: payload.skills !== undefined ? payload.skills : current.skills,
      languages: payload.languages !== undefined ? payload.languages : current.languages,
      hobbies: payload.hobbies !== undefined ? payload.hobbies : current.hobbies,
      resume_title: payload.resume_title !== undefined ? payload.resume_title : current.resume_title,
      resume_design: payload.resume_design !== undefined ? payload.resume_design : current.resume_design,
      education: payload.education !== undefined ? payload.education : current.education,
      projects: payload.projects !== undefined ? payload.projects : current.projects,
      experience: payload.experience !== undefined ? payload.experience : current.experience,
      certificates: payload.certificates !== undefined ? payload.certificates : current.certificates,
      resumes: payload.resumes !== undefined ? payload.resumes : current.resumes,
    };

    const updated = await profilesRepository.upsert(userId, role, {
      name: payload.name,
      phone: payload.phone,
      location: payload.location,
      linkedin_url: payload.linkedin,
      github_url: payload.github,
      portfolio_url: payload.portfolio,
      summary: payload.summary,
      profile_data: profileData,
    });

    return this._format(updated);
  }
}

module.exports = new ProfilesService();
