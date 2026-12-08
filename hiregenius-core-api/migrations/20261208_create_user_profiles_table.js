/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  const exists = await knex.schema.hasTable('user_profiles');
  if (!exists) {
    await knex.schema.createTable('user_profiles', (table) => {
      table.increments('id').primary();
      table.bigInteger('user_id').notNullable().unique().index();
      table.string('role', 32).notNullable().defaultTo('CANDIDATE');
      table.string('phone', 40).nullable();
      table.string('location', 160).nullable();
      table.string('linkedin_url', 500).nullable();
      table.string('github_url', 500).nullable();
      table.string('portfolio_url', 500).nullable();
      table.text('summary').nullable();
      table.text('profile_data').nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now()).notNullable();
      table.timestamp('updated_at').defaultTo(knex.fn.now()).notNullable();
    });
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('user_profiles');
};
