const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function normalizeServiceUrl(url) {
  if (!url || typeof url !== 'string') return 'http://localhost:8000';
  let cleaned = url.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(cleaned)) {
    if (cleaned.includes('localhost') || cleaned.includes(':8000') || !cleaned.includes('.')) {
      cleaned = `http://${cleaned}`;
    } else {
      cleaned = `https://${cleaned}`;
    }
  }
  return cleaned;
}

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '4000', 10),
  JWT_SIGNING_KEY: process.env.JWT_SIGNING_KEY,
  DATABASE_URL: process.env.DATABASE_URL || '',
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT || '5432', 10),
  DB_USER: process.env.DB_USER || 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD || 'supersecret',
  DB_NAME: process.env.DB_NAME || 'hiregenius',
  DB_SSL: process.env.DB_SSL === 'true',
  DB_POOL_MIN: parseInt(process.env.DB_POOL_MIN || '1', 10),
  DB_POOL_MAX: parseInt(process.env.DB_POOL_MAX || '10', 10),
  ENABLE_SWAGGER: process.env.ENABLE_SWAGGER !== 'false',
  MAIL_HOST: process.env.MAIL_HOST || 'smtp.gmail.com',
  MAIL_PORT: parseInt(process.env.MAIL_PORT || '587', 10),
  MAIL_USERNAME: process.env.MAIL_USERNAME || 'krvisuji92@gmail.com',
  MAIL_PASSWORD: process.env.MAIL_PASSWORD || 'fewacfrbspkkfijh',
  MAIL_FROM: process.env.MAIL_FROM || 'krvisuji92@gmail.com',
  RESEND_API_KEY: process.env.RESEND_API_KEY || '',
  GMAIL_CLIENT_ID: process.env.GMAIL_CLIENT_ID || '',
  GMAIL_CLIENT_SECRET: process.env.GMAIL_CLIENT_SECRET || '',
  GMAIL_REFRESH_TOKEN: process.env.GMAIL_REFRESH_TOKEN || '',
  FRONTEND_BASE_URL: process.env.FRONTEND_BASE_URL || 'https://hiregenius-delta.vercel.app',
  CORE_API_URL: process.env.CORE_API_URL || 'http://localhost:4000',
  CORS_ALLOWED_ORIGINS: process.env.CORS_ALLOWED_ORIGINS || process.env.FRONTEND_BASE_URL || 'https://hiregenius-delta.vercel.app,http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://localhost:3000',
  AI_ML_SERVICE_URL: normalizeServiceUrl(process.env.AI_ML_SERVICE_URL || 'http://localhost:8000'),
  AI_ML_SERVICE_INTERNAL_KEY: process.env.AI_ML_SERVICE_INTERNAL_KEY || 'hg_internal_dev_secret_key_2026',
  AI_CONFIG_INTERNAL_KEY: process.env.AI_CONFIG_INTERNAL_KEY || 'hg_ai_config_dev_secret_2026',
  AI_ML_SERVICE_TIMEOUT_MS: parseInt(process.env.AI_ML_SERVICE_TIMEOUT_MS || '65000', 10),
  ATS_DAILY_LIMIT_CANDIDATE: parseInt(process.env.ATS_DAILY_LIMIT_CANDIDATE || '10', 10),
  ATS_DAILY_LIMIT_RECRUITER: parseInt(process.env.ATS_DAILY_LIMIT_RECRUITER || '50', 10),
  RANKING_RATE_LIMIT_MAX: parseInt(process.env.RANKING_RATE_LIMIT_MAX || '10', 10),
  RANKING_RATE_LIMIT_WINDOW_MS: parseInt(process.env.RANKING_RATE_LIMIT_WINDOW_MS || '600000', 10),
  RANKING_TOP_N_EXPLANATIONS: parseInt(process.env.RANKING_TOP_N_EXPLANATIONS || '10', 10),
  AI_INTERVIEW_RETENTION_DAYS: parseInt(process.env.AI_INTERVIEW_RETENTION_DAYS || '180', 10),
  AI_INTERVIEW_RATE_LIMIT_HOURLY: parseInt(process.env.AI_INTERVIEW_RATE_LIMIT_HOURLY || '20', 10),
};

if (!env.JWT_SIGNING_KEY) {
  throw new Error('FATAL: JWT_SIGNING_KEY environment variable is missing.');
}

if (!process.env.AI_ML_SERVICE_INTERNAL_KEY && env.NODE_ENV === 'production') {
  console.warn('[Core API] WARNING: AI_ML_SERVICE_INTERNAL_KEY not provided in environment. Using default internal key.');
}

if (env.NODE_ENV === 'production' && !env.DATABASE_URL) {
  const missingDbVars = [];
  if (!process.env.DB_HOST) missingDbVars.push('DB_HOST');
  if (!process.env.DB_USER) missingDbVars.push('DB_USER');
  if (!process.env.DB_PASSWORD) missingDbVars.push('DB_PASSWORD');
  if (!process.env.DB_NAME) missingDbVars.push('DB_NAME');

  if (missingDbVars.length > 0) {
    throw new Error(`FATAL: Missing required database environment variables in production: ${missingDbVars.join(', ')}`);
  }
}

if (!env.MAIL_USERNAME || !env.MAIL_PASSWORD) {
  if (env.NODE_ENV !== 'test') {
    console.warn('[EmailConfig] WARNING: MAIL_USERNAME or MAIL_PASSWORD is not set. Outgoing emails will be logged but cannot be delivered via SMTP.');
  }
}

module.exports = env;

