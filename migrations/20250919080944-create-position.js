'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('positions', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      userId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      questionId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'questions', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      optionId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'options', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      shares: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
      avgPrice: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
      realizedPnl: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: '0' },
      unrealizedPnl: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: '0' },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
    });
    await q.addIndex('positions', ['userId'], { name: 'positions_user_id_idx' });
    await q.addIndex('positions', ['questionId'], { name: 'positions_question_id_idx' });
    await q.addIndex('positions', ['optionId'], { name: 'positions_option_id_idx' });
  },
  async down(q) { await q.dropTable('positions'); },
};
