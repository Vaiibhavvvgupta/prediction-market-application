'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('orders', {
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
      type: { type: DataTypes.ENUM('MARKET', 'LIMIT'), allowNull: false },
      side: { type: DataTypes.ENUM('BUY', 'SELL'), allowNull: false },
      status: { type: DataTypes.ENUM('NEW', 'PARTIALLY_FILLED', 'FILLED', 'CANCELLED', 'EXPIRED'), allowNull: false, defaultValue: 'NEW' },
      timeInForce: { type: DataTypes.ENUM('GTC', 'IOC'), allowNull: false, defaultValue: 'GTC' },
      shares: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
      remainingShares: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
      cost: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
      fee: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: '0' },
      maxCost: { type: DataTypes.DECIMAL(32, 16), allowNull: true },
      minProceeds: { type: DataTypes.DECIMAL(32, 16), allowNull: true },
      idempotencyKey: { type: DataTypes.STRING(120), allowNull: true, unique: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
    });
    await q.addIndex('orders', ['userId'], { name: 'orders_user_id_idx' });
    await q.addIndex('orders', ['questionId'], { name: 'orders_question_id_idx' });
    await q.addIndex('orders', ['optionId'], { name: 'orders_option_id_idx' });
    await q.addIndex('orders', ['status'], { name: 'orders_status_idx' });
  },
  async down(q) {
    await q.dropTable('orders');
    if (q.sequelize.getDialect() === 'postgres') {
      await q.sequelize.query('DROP TYPE IF EXISTS "enum_orders_type";');
      await q.sequelize.query('DROP TYPE IF EXISTS "enum_orders_side";');
      await q.sequelize.query('DROP TYPE IF EXISTS "enum_orders_status";');
      await q.sequelize.query('DROP TYPE IF EXISTS "enum_orders_timeInForce";');
    }
  },
};
