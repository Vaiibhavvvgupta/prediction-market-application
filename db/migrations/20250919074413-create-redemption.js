'use strict';

/** @type {import('sequelize-cli').Migration} */

module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('redemptions', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      userId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      questionId: {
        type: DataTypes.INTEGER, allowNull: true,
        references: { model: 'questions', key: 'id' }, onUpdate: 'SET NULL', onDelete: 'SET NULL'
      },
      optionId: {
        type: DataTypes.INTEGER, allowNull: true,
        references: { model: 'options', key: 'id' }, onUpdate: 'SET NULL', onDelete: 'SET NULL'
      },
      shares: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
      proceeds: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
      txId: { type: DataTypes.STRING(200), allowNull: true },
      status: { type: DataTypes.ENUM('PENDING', 'COMPLETED', 'FAILED'), allowNull: false, defaultValue: 'PENDING' },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
    });
    await q.addIndex('redemptions', ['userId'], { name: 'redemptions_user_id_idx' });
  },
  async down(q) {
    await q.dropTable('redemptions');
    if (q.sequelize.getDialect() === 'postgres') {
      await q.sequelize.query('DROP TYPE IF EXISTS "enum_redemptions_status";');
    }
  },
};
