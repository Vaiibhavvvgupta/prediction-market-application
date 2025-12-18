import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/connection/databaseConfig";

export class Wallet extends Model<{ userId: number; balance: string;
  // lockedBalance: string; 
  createdAt: Date; updatedAt: Date; }> {
  public userId!: number; public balance!: string; 
  // public lockedBalance!: string;

  public readonly createdAt!: Date; public readonly updatedAt!: Date;
}
Wallet.init({
  userId: {
    type: DataTypes.INTEGER,                // <-- SIGNED (matches users.id)
    allowNull: false,
    field: "user_id",
    references: { model: "users", key: "id" },
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  },
  // lockedBalance: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: "0" },      
  balance: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: "0" },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: "wallets", sequelize });
