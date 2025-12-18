'use strict';

/**
 * Migration for table: users
 * Matches the provided TS model fields & constraints.
 *
 * Notes:
 * - For MySQL < 8.0.13, JSON columns cannot have a DEFAULT value.
 *   This migration sets `preferences` as JSON with NO default at the DB level.
 *   Keep default `{}` in your application/model layer.
 * - If you use Postgres, an ENUM type is created implicitly. The `down` step
 *   includes a safe drop of that ENUM type.
 */
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { DataTypes } = Sequelize;

    await queryInterface.createTable('users', {
      id: {
        type: DataTypes.INTEGER,           // keeps parity with your model
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },

      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,                      // unique email
      },

      phone: {
        type: DataTypes.STRING(50),
        allowNull: true,
        unique: true,                      // unique phone, but nullable
      },

      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      role: {
        // enum values from your Roles enum
        type: DataTypes.ENUM('super_admin', 'user_moderator'),
        allowNull: false,
        defaultValue: 'user_moderator',
      },

      isVerified: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },

      twoFactorEnabled: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },

      twoFactorSecret: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },

      preferences: {
        // Keep as JSON; do NOT set DB-level default for MySQL compatibility
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: null, // <- store null; app/model can coerce {} if needed
      },

      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },

      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    // Optional: add explicit indexes (unique already set above, but this is how
    // you would add composite or named indexes).
    // await queryInterface.addIndex('users', ['email'], { unique: true, name: 'users_email_unique' });
    // await queryInterface.addIndex('users', ['phone'], { unique: true, name: 'users_phone_unique' });
  },

  async down(queryInterface, Sequelize) {
    // Drop the table first
    await queryInterface.dropTable('users');

    // If using Postgres, also drop the ENUM type created for "role"
    // The implicit type name typically follows "enum_<table>_<column>"
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect === 'postgres') {
      await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_users_role";');
    }
  },
};
