const db = require('../../config/db');

function parseJsonField(val, fallback = null) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

function formatJob(row) {
  if (!row) return null;

  return {
    ...row,
    skills: parseJsonField(row.skills, []),
    eligibility: parseJsonField(row.eligibility, null),
    hiring_process: parseJsonField(row.hiring_process, null),
    more_details: parseJsonField(row.more_details, null),
    is_deleted: Boolean(row.is_deleted),
  };
}

function toJsonOrNull(val) {
  if (val === undefined || val === null) return null;
  return typeof val === 'string' ? val : JSON.stringify(val);
}

function toTimestampOrNull(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

class JobsRepository {
  async create(jobData) {
    const payload = {
      recruiter_id: jobData.recruiter_id,
      title: jobData.title,
      company: jobData.company,
      skills: JSON.stringify(jobData.skills),
      salary: jobData.salary || null,
      experience: jobData.experience || null,
      location: jobData.location || null,
      description: jobData.description,
      status: jobData.status || 'OPEN',
      job_code: jobData.job_code || null,
      job_type: jobData.job_type || null,
      work_mode: jobData.work_mode || null,
      shift: jobData.shift || null,
      openings_count: jobData.openings_count || null,
      application_deadline: toTimestampOrNull(jobData.application_deadline),
      interview_date: jobData.interview_date || null,
      interview_mode: jobData.interview_mode || null,
      important_note: jobData.important_note || null,
      about_company: jobData.about_company || null,
      eligibility: toJsonOrNull(jobData.eligibility),
      hiring_process: toJsonOrNull(jobData.hiring_process),
      more_details: toJsonOrNull(jobData.more_details),
      is_deleted: false,
    };

    const id = await db.insertAndGetId(db('jobs'), payload);
    return this.findById(id);
  }

  async findById(id, includeDeleted = false) {
    const query = db('jobs').where('jobs.id', id);
    if (!includeDeleted) {
      query.andWhere('jobs.is_deleted', false);
    }

    try {
      const row = await query
        .clone()
        .leftJoin('users', 'jobs.recruiter_id', 'users.id')
        .select('jobs.*', 'users.name as recruiter_name', 'users.email as recruiter_email')
        .first();
      return formatJob(row);
    } catch {
      const row = await query.first();
      return formatJob(row);
    }
  }

  async findPublicJobs({ page = 1, limit = 10, title, company, location } = {}) {
    const baseQuery = db('jobs').where({
      'jobs.status': 'OPEN',
      'jobs.is_deleted': false,
    });

    if (title) {
      baseQuery.andWhere('jobs.title', 'like', `%${title}%`);
    }
    if (company) {
      baseQuery.andWhere('jobs.company', 'like', `%${company}%`);
    }
    if (location) {
      baseQuery.andWhere('jobs.location', 'like', `%${location}%`);
    }

    const [{ count }] = await baseQuery.clone().count('jobs.id as count');
    const total = Number(count);

    const offset = (page - 1) * limit;
    let rows;
    try {
      rows = await baseQuery
        .clone()
        .leftJoin('users', 'jobs.recruiter_id', 'users.id')
        .select('jobs.*', 'users.name as recruiter_name', 'users.email as recruiter_email')
        .orderBy('jobs.created_at', 'desc')
        .offset(offset)
        .limit(limit);
    } catch {
      rows = await baseQuery
        .clone()
        .select('jobs.*')
        .orderBy('jobs.created_at', 'desc')
        .offset(offset)
        .limit(limit);
    }

    return {
      jobs: rows.map(formatJob),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async findByRecruiter(recruiterId, { page = 1, limit = 10 } = {}) {
    const baseQuery = db('jobs').where({
      recruiter_id: recruiterId,
      is_deleted: false,
    });

    const [{ count }] = await baseQuery.clone().count('id as count');
    const total = Number(count);

    const offset = (page - 1) * limit;
    const rows = await baseQuery
      .clone()
      .orderBy('created_at', 'desc')
      .offset(offset)
      .limit(limit);

    return {
      jobs: rows.map(formatJob),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async update(id, updateData) {
    const payload = {
      updated_at: db.fn.now(),
    };

    if (updateData.title !== undefined) payload.title = updateData.title;
    if (updateData.company !== undefined) payload.company = updateData.company;
    if (updateData.skills !== undefined) payload.skills = JSON.stringify(updateData.skills);
    if (updateData.salary !== undefined) payload.salary = updateData.salary;
    if (updateData.experience !== undefined) payload.experience = updateData.experience;
    if (updateData.location !== undefined) payload.location = updateData.location;
    if (updateData.description !== undefined) payload.description = updateData.description;
    if (updateData.status !== undefined) payload.status = updateData.status;
    if (updateData.job_code !== undefined) payload.job_code = updateData.job_code || null;
    if (updateData.job_type !== undefined) payload.job_type = updateData.job_type || null;
    if (updateData.work_mode !== undefined) payload.work_mode = updateData.work_mode || null;
    if (updateData.shift !== undefined) payload.shift = updateData.shift || null;
    if (updateData.openings_count !== undefined) payload.openings_count = updateData.openings_count || null;
    if (updateData.application_deadline !== undefined) payload.application_deadline = toTimestampOrNull(updateData.application_deadline);
    if (updateData.interview_date !== undefined) payload.interview_date = updateData.interview_date || null;
    if (updateData.interview_mode !== undefined) payload.interview_mode = updateData.interview_mode || null;
    if (updateData.important_note !== undefined) payload.important_note = updateData.important_note || null;
    if (updateData.about_company !== undefined) payload.about_company = updateData.about_company || null;
    if (updateData.eligibility !== undefined) payload.eligibility = toJsonOrNull(updateData.eligibility);
    if (updateData.hiring_process !== undefined) payload.hiring_process = toJsonOrNull(updateData.hiring_process);
    if (updateData.more_details !== undefined) payload.more_details = toJsonOrNull(updateData.more_details);
    if (updateData.description_pdf_path !== undefined) payload.description_pdf_path = updateData.description_pdf_path;
    if (updateData.description_pdf_name !== undefined) payload.description_pdf_name = updateData.description_pdf_name;

    await db('jobs').where('id', id).andWhere('is_deleted', false).update(payload);
    return this.findById(id);
  }

  async updateStatus(id, status) {
    await db('jobs')
      .where('id', id)
      .andWhere('is_deleted', false)
      .update({
        status,
        updated_at: db.fn.now(),
      });

    return this.findById(id);
  }

  async softDelete(id) {
    const updated = await db('jobs')
      .where('id', id)
      .andWhere('is_deleted', false)
      .update({
        is_deleted: true,
        updated_at: db.fn.now(),
      });

    return updated > 0;
  }
}

module.exports = new JobsRepository();
