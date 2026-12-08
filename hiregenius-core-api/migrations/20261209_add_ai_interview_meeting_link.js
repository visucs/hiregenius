/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  const hasCol = await knex.schema.hasColumn('ai_interviews', 'meeting_link');
  if (hasCol) return;

  await knex.schema.alterTable('ai_interviews', (table) => {
    table.string('meeting_link', 512).nullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  const hasCol = await knex.schema.hasColumn('ai_interviews', 'meeting_link');
  if (!hasCol) return;

  await knex.schema.alterTable('ai_interviews', (table) => {
    table.dropColumn('meeting_link');
  });
};
