'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('options', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      questionId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'questions', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      label: { type: DataTypes.STRING(200), allowNull: false },
      slug: { type: DataTypes.STRING(200), allowNull: false },
      price: { type: DataTypes.DECIMAL(32, 16), allowNull: true },
      liquidity: { type: DataTypes.DECIMAL(32, 16), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
    });
    await q.addIndex('options', ['questionId'], { name: 'options_question_id_idx' });
    await q.addIndex('options', ['slug'], { name: 'options_slug_idx' });
  },
  async down(q) { await q.dropTable('options'); },
};
