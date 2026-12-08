const db = require('../../config/db');

function parseJson(val, fallback) {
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

function formatAssessment(row) {
  if (!row) return null;
  return {
    ...row,
    sections_json: parseJson(row.sections_json, []),
    questions_json: parseJson(row.questions_json, []),
    agent_meta_json: parseJson(row.agent_meta_json, null),
  };
}

class AssessmentsRepository {
  async create(data) {
    const payload = {
      job_id: Number(data.job_id),
      recruiter_id: Number(data.recruiter_id),
      title: data.title,
      difficulty: data.difficulty || 'MEDIUM',
      duration_minutes: Number(data.duration_minutes || 40),
      total_marks: Number(data.total_marks || 50),
      passing_percentage: Number(data.passing_percentage || 60),
      status: data.status || 'DRAFT',
      sections_json: JSON.stringify(data.sections_json || []),
      questions_json: JSON.stringify(data.questions_json || []),
      agent_meta_json: data.agent_meta_json ? JSON.stringify(data.agent_meta_json) : null,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    };

    const id = await db.insertAndGetId(db('job_assessments'), payload);
    return this.findById(id);
  }

  async findById(id) {
    const row = await db('job_assessments').where('id', Number(id)).first();
    return formatAssessment(row);
  }

  async findByJobId(jobId) {
    const rows = await db('job_assessments')
      .where('job_id', Number(jobId))
      .orderBy('created_at', 'desc');
    return rows.map(formatAssessment);
  }

  async updateStatus(id, status) {
    await db('job_assessments')
      .where('id', Number(id))
      .update({ status, updated_at: db.fn.now() });
    return this.findById(id);
  }

  async deleteById(id) {
    const deleted = await db('job_assessments').where('id', Number(id)).del();
    return deleted > 0;
  }
}

module.exports = new AssessmentsRepository();
