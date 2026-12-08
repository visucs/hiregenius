/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  const exists = await knex.schema.hasTable('job_assessments');
  if (exists) return;

  await knex.schema.createTable('job_assessments', (table) => {
    table.increments('id').primary();
    table
      .integer('job_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('jobs')
      .onDelete('CASCADE')
      .index();
    table.bigInteger('recruiter_id').notNullable().index();
    table.string('title', 255).notNullable();
    table.string('difficulty', 32).defaultTo('MEDIUM').notNullable();
    table.integer('duration_minutes').defaultTo(40).notNullable();
    table.integer('total_marks').defaultTo(50).notNullable();
    table.integer('passing_percentage').defaultTo(60).notNullable();
    table.string('status', 32).defaultTo('DRAFT').notNullable().index();
    table.json('sections_json').nullable();
    table.json('questions_json').notNullable();
    table.json('agent_meta_json').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
    table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('job_assessments');
};
