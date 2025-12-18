import { DataTypes, Model, Optional, } from 'sequelize';
import { sequelize } from '../config/connection/databaseConfig';
import User from './user';


interface SessionAttributes {
  id: number;
  userId: number;
  token: string;
  deviceInfo: object;
  ipAddress: string;
  expiresAt: Date;
  isRevoked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface SessionCreationAttributes extends Optional<SessionAttributes, 'id' | 'isRevoked' | 'createdAt' | 'updatedAt'> { }

// Define the model type
// interface SessionModel extends Model<SessionAttributes, SessionCreationAttributes>, SessionAttributes {}

class Session extends Model<SessionAttributes, SessionCreationAttributes> implements SessionAttributes {
  public id!: number;
  public userId!: number;
  public token!: string | null;
  public deviceInfo!: object;
  public ipAddress!: string;
  public expiresAt!: Date;
  public isRevoked!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  //   public generateAuthToken(): string {
  //     return generateAuthToken(this.id);
  //   }

  //   public generateOTP(): string {
  //     return generateOTP();
  //   }
}

Session.init({
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: User,
      key: "id"
    },
    onDelete: 'CASCADE', // Delete sessions when the referenced user is deleted
    onUpdate: 'CASCADE',
    field: 'user_id'
  },
  token: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  deviceInfo: {
    type: DataTypes.JSON,
    defaultValue: {},
    field: 'device_info'
  },
  ipAddress: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'ip_address'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'expires_at'
  },
  isRevoked: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_revoked'
  },
  createdAt: {
    type: DataTypes.DATE,
    field: 'created_at',
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    field: 'updated_at',
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'session',
  sequelize,

});


export default Session 