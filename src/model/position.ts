import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/connection/databaseConfig";
import User from "./user";
import Question from "./questionModel";
import Option from "./optionModel";
import { QuestionModel } from ".";

interface PositionAttrs {
  id: number; userId: number; questionId: number; optionId: number;
  // reservedShares: string;

  shares: string; createdAt: Date; updatedAt: Date;
}
type PositionCreate = Optional<PositionAttrs, "id" | "createdAt" | "updatedAt">;

export class Position extends Model<PositionAttrs, PositionCreate> implements PositionAttrs {
  public id!: number; public userId!: number; public questionId!: number; public optionId!: number;
  // public reservedShares!: string;
  public shares!: string; public readonly createdAt!: Date; public readonly updatedAt!: Date;
    public question?: QuestionModel;
  public option?: Option;
}
Position.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: {
    type: DataTypes.INTEGER, allowNull: false, field: "user_id" , references: { model: User, key: "id" }, onDelete: "CASCADE",
    onUpdate: "CASCADE",
  },
  questionId: {
    type: DataTypes.INTEGER, allowNull: false, references: { model: Question, key: "id" }, onDelete: "CASCADE",
    onUpdate: "CASCADE", field : "question_id"
  },
  optionId: {
    type: DataTypes.INTEGER, allowNull: false, references: { model: Option, key: "id" }, onDelete: "CASCADE",
    onUpdate: "CASCADE", field : "option_id"
  },
  // reservedShares: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: "0" }, // NEW
  shares: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: "0" },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: "positions",
  sequelize,indexes: [
      {
        fields: ['user_id']
      },
      {
        fields: ['question_id']
      },
      {
        fields: ['option_id']
      }]
});
