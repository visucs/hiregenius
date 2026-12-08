const knex = require('knex');
const knexConfig = require('../../knexfile');
const env = require('./env');

const environment = env.NODE_ENV || 'development';
const config = knexConfig[environment] || knexConfig.development;

const db = knex(config);

/**
 * Insert a row and return its numeric primary key across PostgreSQL, SQLite, and MySQL.
 */
db.insertAndGetId = async function insertAndGetId(queryBuilder, payload) {
  const result = await queryBuilder.insert(payload).returning('id');
  const first = Array.isArray(result) ? result[0] : result;
  return typeof first === 'object' && first !== null ? first.id : first;
};

module.exports = db;
