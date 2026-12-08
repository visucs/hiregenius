/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  const hasPhone = await knex.schema.hasColumn('candidates', 'phone');
  if (!hasPhone) {
    await knex.schema.alterTable('candidates', (table) => {
      table.string('phone', 40).nullable();
      table.string('location', 160).nullable();
      table.string('linkedin_url', 500).nullable();
      table.string('github_url', 500).nullable();
      table.string('portfolio_url', 500).nullable();
      table.text('summary').nullable();
      table.text('profile_data').nullable();
    });
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  const hasPhone = await knex.schema.hasColumn('candidates', 'phone');
  if (hasPhone) {
    await knex.schema.alterTable('candidates', (table) => {
      table.dropColumn('phone');
      table.dropColumn('location');
      table.dropColumn('linkedin_url');
      table.dropColumn('github_url');
      table.dropColumn('portfolio_url');
      table.dropColumn('summary');
      table.dropColumn('profile_data');
    });
  }
};
