/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  const hasJobCode = await knex.schema.hasColumn('jobs', 'job_code');
  if (hasJobCode) return;

  await knex.schema.alterTable('jobs', (table) => {
    table.string('job_code', 64).nullable();
    table.string('job_type', 64).nullable();
    table.string('work_mode', 64).nullable();
    table.string('shift', 64).nullable();
    table.string('openings_count', 64).nullable();
    table.timestamp('application_deadline').nullable();
    table.string('interview_date', 120).nullable();
    table.string('interview_mode', 64).nullable();
    table.text('important_note').nullable();
    table.text('about_company').nullable();
    table.json('eligibility').nullable();
    table.json('hiring_process').nullable();
    table.json('more_details').nullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  const hasJobCode = await knex.schema.hasColumn('jobs', 'job_code');
  if (!hasJobCode) return;

  await knex.schema.alterTable('jobs', (table) => {
    table.dropColumn('job_code');
    table.dropColumn('job_type');
    table.dropColumn('work_mode');
    table.dropColumn('shift');
    table.dropColumn('openings_count');
    table.dropColumn('application_deadline');
    table.dropColumn('interview_date');
    table.dropColumn('interview_mode');
    table.dropColumn('important_note');
    table.dropColumn('about_company');
    table.dropColumn('eligibility');
    table.dropColumn('hiring_process');
    table.dropColumn('more_details');
  });
};
