import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/connection/databaseConfig";

export class LedgerEntry extends Model<{ id: number; userId: number; amount: string; reason: string; refId: string | null; createdAt: Date; }> {
  public id!: number; public userId!: number; public amount!: string;
  public reason!: string; public refId!: string | null; public readonly createdAt!: Date;
}
LedgerEntry.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: {
    type: DataTypes.INTEGER,                // <-- SIGNED (matches users.id)
    allowNull: false,
    field: "user_id",
    references: { model: "users", key: "id" },
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  },
  amount: { type: DataTypes.DECIMAL(32, 16), allowNull: false }, // +credit / -debit
  reason: { type: DataTypes.STRING(160), allowNull: false },
  refId: { type: DataTypes.STRING(80), allowNull: true },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: "ledger_entries", sequelize ,indexes: [
      {
        fields: ['user_id']
      }
    ]});
