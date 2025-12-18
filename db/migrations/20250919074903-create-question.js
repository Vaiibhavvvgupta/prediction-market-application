'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('questions', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      categoryId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'categories', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      groupId: {
        type: DataTypes.INTEGER, allowNull: true,
        references: { model: 'question_groups', key: 'id' }, onUpdate: 'SET NULL', onDelete: 'SET NULL'
      },
      title: { type: DataTypes.STRING(300), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: false },
      slug: { type: DataTypes.STRING(300), allowNull: false, unique: true },
      status: { type: DataTypes.ENUM('DRAFT', 'OPEN', 'RESOLVED', 'CANCELLED'), allowNull: false, defaultValue: 'OPEN' },
      closeDate: { type: DataTypes.DATE, allowNull: true },
      resolution: { type: DataTypes.STRING(300), allowNull: true },
      imageUrl: { type: DataTypes.STRING(500), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      liquidity: { type: DataTypes.DECIMAL(32, 16), allowNull: true },
      metadata: { type: DataTypes.JSON, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
    });
    await q.addIndex('questions', ['categoryId'], { name: 'questions_category_id_idx' });
    await q.addIndex('questions', ['groupId'], { name: 'questions_group_id_idx' });
    await q.addIndex('questions', ['slug'], { unique: true, name: 'questions_slug_uq' });
  },
  async down(q) {
    await q.dropTable('questions');
    if (q.sequelize.getDialect() === 'postgres') {
      await q.sequelize.query('DROP TYPE IF EXISTS "enum_questions_status";');
    }
  },
};
