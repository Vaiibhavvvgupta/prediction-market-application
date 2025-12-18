'use strict';

/** @type {import('sequelize-cli').Migration} */

module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('sessions', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      userId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      token: { type: DataTypes.STRING(512), allowNull: false, unique: true },
      ipAddress: { type: DataTypes.STRING(64), allowNull: true },
      userAgent: { type: DataTypes.STRING(512), allowNull: true },
      expiresAt: { type: DataTypes.DATE, allowNull: false },
      isRevoked: { type: DataTypes.BOOLEAN, allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    });
    await q.addIndex('sessions', ['userId'], { name: 'sessions_user_id_idx' });
  },
  async down(q) { await q.dropTable('sessions'); },
};
