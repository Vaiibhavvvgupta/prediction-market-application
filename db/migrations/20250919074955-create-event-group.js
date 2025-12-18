'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('question_groups', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      categoryId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'categories', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      name: { type: DataTypes.STRING(200), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: false },
      slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
      imageUrl: { type: DataTypes.STRING(500), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      startDate: { type: DataTypes.DATE, allowNull: true },
      endDate: { type: DataTypes.DATE, allowNull: true },
      metadata: { type: DataTypes.JSON, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
    });
    await q.addIndex('question_groups', ['categoryId'], { name: 'qgroups_category_id_idx' });
    await q.addIndex('question_groups', ['slug'], { unique: true, name: 'qgroups_slug_uq' });
  },
  async down(q) {
    await q.dropTable('question_groups');
  },
};
