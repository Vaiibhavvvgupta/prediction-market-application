'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('ledger_entries', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      userId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      type: { type: DataTypes.ENUM('DEBIT', 'CREDIT'), allowNull: false },
      amount: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
      reference: { type: DataTypes.STRING(120), allowNull: true },
      description: { type: DataTypes.STRING(500), allowNull: true },
      metadata: { type: DataTypes.JSON, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
    });
    await q.addIndex('ledger_entries', ['userId'], { name: 'ledger_entries_user_id_idx' });
  },
  async down(q) {
    await q.dropTable('ledger_entries');
    if (q.sequelize.getDialect() === 'postgres') {
      await q.sequelize.query('DROP TYPE IF EXISTS "enum_ledger_entries_type";');
    }
  },
};
