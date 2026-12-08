/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  const hasCol = await knex.schema.hasColumn('jobs', 'description_pdf_path');
  if (hasCol) return;

  await knex.schema.alterTable('jobs', (table) => {
    table.string('description_pdf_path', 512).nullable();
    table.string('description_pdf_name', 255).nullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  const hasCol = await knex.schema.hasColumn('jobs', 'description_pdf_path');
  if (!hasCol) return;

  await knex.schema.alterTable('jobs', (table) => {
    table.dropColumn('description_pdf_path');
    table.dropColumn('description_pdf_name');
  });
};
