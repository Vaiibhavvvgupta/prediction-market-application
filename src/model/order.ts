// src/models/order.ts
import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/connection/databaseConfig";
import Question from "./questionModel";
import Option from "./optionModel";

export enum OrderType { MARKET = "MARKET", LIMIT = "LIMIT" }
export enum OrderSide { BUY = "BUY", SELL = "SELL" }
export enum OrderStatus { NEW = "NEW", PARTIALLY_FILLED = "PARTIALLY_FILLED", FILLED = "FILLED", CANCELLED = "CANCELLED", EXPIRED = "EXPIRED" }
export enum TimeInForce { GTC = "GTC", IOC = "IOC" } // Good-Till-Cancel or Immediate-Or-Cancel

interface OrderAttrs {
  id: number;
  userId: number;
  questionId: number;
  optionId: number;
  ocoGroupId: string | null;
  triggerPrice: string | null;
  saleAtPrice: string | null;

  type: OrderType;
  side: OrderSide;
  status: OrderStatus;
  timeInForce: TimeInForce;

  shares: string;           // requested shares
  remainingShares: string;  // remaining to fill
  cost: string;             // total cost paid (buy) or proceeds received (sell) so far
  fee: string;             // total cost paid (buy) or proceeds received (sell) so far

  // LIMIT guards
  maxCost: string | null;     // BUY guard
  minProceeds: string | null; // SELL guard

  idempotencyKey: string | null;
  createdAt: Date; updatedAt: Date;
}
type OrderCreate = Optional<OrderAttrs,
  "id" | "status" | "timeInForce" | "remainingShares" | "cost" | "maxCost" | "minProceeds" | "idempotencyKey" | "createdAt" | "updatedAt">;

export class Order extends Model<OrderAttrs, OrderCreate> implements OrderAttrs {
  public id!: number; public userId!: number; public questionId!: number; public optionId!: number; public ocoGroupId!: string;
  public type!: OrderType; public side!: OrderSide; public status!: OrderStatus; public timeInForce!: TimeInForce;
  public shares!: string; public remainingShares!: string; public cost!: string; public fee!: string;
  public maxCost!: string | null; public minProceeds!: string | null;
  public idempotencyKey!: string | null;public triggerPrice !: string;public saleAtPrice !: string;
  public readonly createdAt!: Date; public readonly updatedAt!: Date;
}

Order.init({
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  userId: {
    type: DataTypes.INTEGER,                // <-- SIGNED (matches users.id)
    allowNull: false,
    field: "user_id",
    references: { model: "users", key: "id" },
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  },
  triggerPrice: {
    type: DataTypes.DECIMAL(32, 16),
    allowNull: true
  },
   saleAtPrice: {
    type: DataTypes.DECIMAL(32, 16),
    allowNull: true
  },
  ocoGroupId: {
    type: DataTypes.STRING(128),
    allowNull: true
  },
  questionId: {
    type: DataTypes.INTEGER, allowNull: false, field: "question_id", references: { model: Question, key: "id" }, onDelete: "CASCADE",
    onUpdate: "CASCADE", 
  },
  optionId: { type: DataTypes.INTEGER, allowNull: false, references: { model: Option, key: "id" }, onDelete: "CASCADE",
    onUpdate: "CASCADE", field : "option_id"}, 

  type: { type: DataTypes.ENUM(...Object.values(OrderType)), allowNull: false },
  side: { type: DataTypes.ENUM(...Object.values(OrderSide)), allowNull: false },
  status: { type: DataTypes.ENUM(...Object.values(OrderStatus)), allowNull: false, defaultValue: OrderStatus.NEW },
  timeInForce: { type: DataTypes.ENUM(...Object.values(TimeInForce)), allowNull: false, defaultValue: TimeInForce.GTC },
  fee: {
    type: DataTypes.DECIMAL(32, 16),
    allowNull: false,
    defaultValue: "0"
  },

  shares: { type: DataTypes.DECIMAL(32, 16), allowNull: false },
  remainingShares: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: "0" },
  cost: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: "0" },

  maxCost: { type: DataTypes.DECIMAL(32, 16), allowNull: true },
  minProceeds: { type: DataTypes.DECIMAL(32, 16), allowNull: true },

  idempotencyKey: { type: DataTypes.STRING(100), allowNull: true, unique: true },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: "orders", sequelize });
