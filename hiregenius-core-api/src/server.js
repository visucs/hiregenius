// Process-level uncaught exception & unhandled rejection handlers
process.on('uncaughtException', (err) => {
  console.error('[Core API] FATAL UNCAUGHT EXCEPTION:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Core API] FATAL UNHANDLED REJECTION at:', promise, 'reason:', reason);
  process.exit(1);
});

const app = require('./app');
const env = require('./config/env');
const db = require('./config/db');

async function startServer() {
  try {
    // Verify database connectivity
    await db.raw('SELECT 1+1 AS result');
    console.log(`[Database] PostgreSQL connected successfully (${env.DATABASE_URL ? 'via DATABASE_URL' : `${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}`})`);

    // Auto-run pending migrations
    console.log('[Database] Checking Knex migrations...');
    await db.migrate.latest();
    console.log('[Database] Migrations are up to date.');

    const server = app.listen(env.PORT, () => {
      console.log(`[Core API] HireGenius Core API running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });

    // Retention cleanup for AI interview data (Addendum 2 - default 180 days)
    const aiInterviewsService = require('./modules/aiInterviews/aiInterviews.service');
    aiInterviewsService.cleanupOldInterviews().catch((err) => {
      console.warn('[Core API] Initial AI interview retention cleanup notice:', err.message);
    });
    const retentionInterval = setInterval(() => {
      aiInterviewsService.cleanupOldInterviews().catch((err) => {
        console.warn('[Core API] Scheduled AI interview retention cleanup notice:', err.message);
      });
    }, 24 * 60 * 60 * 1000);
    if (retentionInterval.unref) {
      retentionInterval.unref();
    }

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[Core API] Port ${env.PORT} is already in use by another process. Please stop the existing process or set PORT=<new_port>.`);
      } else {
        console.error('[Core API] Server error:', err);
      }
      process.exit(1);
    });

    const shutdown = async (signal) => {
      console.log(`\n[Core API] Received ${signal}. Gracefully shutting down...`);
      server.close(async () => {
        try {
          await db.destroy();
          console.log('[Core API] Database connections closed. Process terminating cleanly.');
          process.exit(0);
        } catch (err) {
          console.error('[Core API] Error closing database connections:', err);
          process.exit(1);
        }
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('[Core API] Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
