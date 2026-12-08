const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '.env') });

function buildPgConnection(defaultLocal = false) {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
    };
  }

  return {
    host: process.env.DB_HOST || (defaultLocal ? 'localhost' : undefined),
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || (defaultLocal ? 'postgres' : undefined),
    password: process.env.DB_PASSWORD || (defaultLocal ? 'supersecret' : undefined),
    database: process.env.DB_NAME || (defaultLocal ? 'hiregenius' : undefined),
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  };
}

module.exports = {
  development: {
    client: 'pg',
    connection: buildPgConnection(true),
    pool: {
      min: parseInt(process.env.DB_POOL_MIN || '0', 10),
      max: parseInt(process.env.DB_POOL_MAX || '2', 10),
    },
    migrations: {
      directory: path.resolve(__dirname, 'migrations'),
      tableName: 'knex_migrations',
    },
  },

  test: {
    client: process.env.DB_CLIENT || (process.env.USE_SQLITE === 'true' ? 'sqlite3' : 'pg'),
    connection: process.env.USE_SQLITE === 'true'
      ? { filename: ':memory:' }
      : buildPgConnection(true),
    useNullAsDefault: true,
    pool: process.env.USE_SQLITE === 'true' ? { min: 1, max: 1 } : { min: 1, max: 5 },
    migrations: {
      directory: path.resolve(__dirname, 'migrations'),
      tableName: 'knex_migrations',
    },
  },

  production: {
    client: 'pg',
    connection: buildPgConnection(false),
    pool: {
      min: parseInt(process.env.DB_POOL_MIN || '0', 10),
      max: parseInt(process.env.DB_POOL_MAX || '2', 10),
    },
    migrations: {
      directory: path.resolve(__dirname, 'migrations'),
      tableName: 'knex_migrations',
    },
  },
};
