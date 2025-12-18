'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('user_activities', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      userId: {
        type: DataTypes.INTEGER, allowNull: false,
        references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE'
      },
      activityType: { type: DataTypes.ENUM('LOGIN', 'LOGOUT', 'ORDER_PLACED', 'ORDER_CANCELLED', 'REDEMPTION', 'OTHER'), allowNull: false },
      description: { type: DataTypes.STRING(500), allowNull: false },
      ipAddress: { type: DataTypes.STRING(64), allowNull: false },
      userAgent: { type: DataTypes.TEXT, allowNull: false },
      metadata: { type: DataTypes.JSON, allowNull: true , defaultValue : {}},
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    });
    await q.addIndex('user_activities', ['userId'], { name: 'uact_user_id_idx' });
    await q.addIndex('user_activities', ['activityType'], { name: 'uact_activity_type_idx' });
  },
  async down(q) {
    await q.dropTable('user_activities');
    if (q.sequelize.getDialect() === 'postgres') {
      await q.sequelize.query('DROP TYPE IF EXISTS "enum_user_activities_activityType";');
    }
  },
};
