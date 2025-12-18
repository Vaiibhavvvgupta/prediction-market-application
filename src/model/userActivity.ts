import { DataTypes, Model, Optional, Sequelize } from 'sequelize';
import { sequelize } from '../config/connection/databaseConfig';

export enum ActivityType {
  LOGIN = 'login',
  LOGOUT = 'logout',
  PASSWORD_CHANGE = 'password_change',
  PROFILE_UPDATE = 'profile_update',
  TWO_FACTOR_ENABLED = 'two_factor_enabled',
  TWO_FACTOR_DISABLED = 'two_factor_disabled'
}

interface UserActivityAttributes {
  id: number;
  userId: number;
  activityType: ActivityType;
  description: string;
  ipAddress: string;
  userAgent: string;
  metadata: object;
  createdAt: Date;
}

interface UserActivityCreationAttributes extends Optional<UserActivityAttributes, 'id' | 'metadata' | 'createdAt'> {}

// Define the model type
// interface UserActivityModel extends Model<UserActivityAttributes, UserActivityCreationAttributes>, UserActivityAttributes {}


class UserActivity extends Model<UserActivityAttributes, UserActivityCreationAttributes> implements UserActivityAttributes {
  public id!: number;
  public userId!: number;
  public activityType!:ActivityType;
  public description!: string;
  public ipAddress!: string;
  public userAgent!: string;
  public metadata!: object;
  public readonly createdAt!: Date;

//   public generateAuthToken(): string {
//     return generateAuthToken(this.id);
//   }

//   public generateOTP(): string {
//     return generateOTP();
//   }
}

 UserActivity.init ({
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'user_id'
    },
    activityType: {
      type: DataTypes.ENUM(...Object.values(ActivityType)),
      allowNull: false,
      field: 'activity_type'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'ip_address'
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: 'user_agent'
    },
    metadata: {
      type: DataTypes.JSON,
      defaultValue: {},
    },
    createdAt: {
      type: DataTypes.DATE,
      field: 'created_at',
      defaultValue: DataTypes.NOW,
    },
  }, {
      
    tableName: 'user-activity',
    sequelize,
  
  });



export default UserActivity;