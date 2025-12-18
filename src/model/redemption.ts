// src/model/redemption.ts
import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/connection/databaseConfig";

export class Redemption extends Model {
  public id!: number;
  public userId!: number;      // field: user_id
  public questionId!: number;  // field: question_id
  public payout!: string;      // DECIMAL as string
}

Redemption.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    userId: {
      type: DataTypes.INTEGER,                // <-- SIGNED (matches users.id)
      allowNull: false,
      field: "user_id",
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    questionId: {
      type: DataTypes.INTEGER,                // <-- SIGNED (matches questions.id)
      allowNull: false,
      field: "question_id",
      references: { model: "questions", key: "id" },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    payout: { type: DataTypes.DECIMAL(32,16), allowNull: false },
    createdAt: { type: DataTypes.DATE, field: "created_at" },
    updatedAt: { type: DataTypes.DATE, field: "updated_at", allowNull: false, defaultValue: DataTypes.NOW },
  },
  { tableName: "redemptions", sequelize, underscored: true }
);
