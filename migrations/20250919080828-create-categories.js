'use strict';

/** @type {import('sequelize-cli').Migration} */

module.exports = {
  async up(q, S) {
    const { DataTypes } = S;
    await q.createTable('categories', {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      name: { type: DataTypes.STRING(200), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: false },
      slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
      imageUrl: { type: DataTypes.STRING(500), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: S.fn('NOW') },
    });
    await q.addIndex('categories', ['slug'], { unique: true, name: 'categories_slug_uq' });
    await q.addIndex('categories', ['isActive'], { name: 'categories_is_active_idx' });
  },
  async down(q) {
    await q.dropTable('categories');
  },
};
