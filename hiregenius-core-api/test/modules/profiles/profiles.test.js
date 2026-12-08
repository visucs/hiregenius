const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../../src/app');
const db = require('../../../src/config/db');
const env = require('../../../src/config/env');

describe('Unified User Profiles Module (/api/profiles/me)', () => {
  beforeAll(async () => {
    await db.migrate.latest();
    const hasUsers = await db.schema.hasTable('users');
    if (!hasUsers) {
      await db.schema.createTable('users', (t) => {
        t.increments('id').primary();
        t.string('name');
        t.string('email').unique();
        t.string('role');
        t.boolean('is_active').defaultTo(true);
        t.timestamp('created_at').defaultTo(db.fn.now());
        t.timestamp('updated_at').defaultTo(db.fn.now());
      });
    }
    await db('users')
      .insert([
        { id: 500, name: 'Test Candidate', email: 'candidate@hiregenius.ai', role: 'CANDIDATE', is_active: true },
        { id: 501, name: 'Test Recruiter', email: 'recruiter@hiregenius.ai', role: 'RECRUITER', is_active: true },
        { id: 502, name: 'Test Admin', email: 'admin@hiregenius.ai', role: 'ADMIN', is_active: true },
      ])
      .onConflict('id')
      .ignore();
  });

  afterAll(async () => {
    await db('user_profiles').whereIn('user_id', [500, 501, 502]).del();
    await db('users').whereIn('id', [500, 501, 502]).del();
    await db.destroy();
  });

  const signToken = (userId, role) =>
    jwt.sign({ userId, role }, env.JWT_SIGNING_KEY, {
      subject: `${role.toLowerCase()}@hiregenius.ai`,
      expiresIn: '1h',
      algorithm: 'HS256',
    });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/profiles/me');
    expect(res.status).toBe(401);
  });

  it('supports GET and PUT /api/profiles/me for CANDIDATE, RECRUITER, and ADMIN', async () => {
    for (const [idx, role] of ['CANDIDATE', 'RECRUITER', 'ADMIN'].entries()) {
      const token = signToken(500 + idx, role);

      const getInitial = await request(app)
        .get('/api/profiles/me')
        .set('Authorization', `Bearer ${token}`);
      if (getInitial.status !== 200) {
        console.error('getInitial error:', getInitial.status, getInitial.body);
      }
      expect(getInitial.status).toBe(200);
      expect(getInitial.body.data.role).toBe(role);

      const putRes = await request(app)
        .put('/api/profiles/me')
        .set('Authorization', `Bearer ${token}`)
        .send({
          phone: '+91 9876543210',
          location: 'Bengaluru, India',
          linkedin: 'https://linkedin.com/in/test-user',
          summary: `${role} profile summary`,
          skills: ['React', 'Node.js'],
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.data.phone).toBe('+91 9876543210');
      expect(putRes.body.data.location).toBe('Bengaluru, India');
      expect(putRes.body.data.skills).toEqual(['React', 'Node.js']);

      const getAfter = await request(app)
        .get('/api/profiles/me')
        .set('Authorization', `Bearer ${token}`);
      expect(getAfter.status).toBe(200);
      expect(getAfter.body.data.summary).toBe(`${role} profile summary`);
    }
  });
});
