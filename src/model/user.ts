import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/connection/databaseConfig';
// import { generateAuthToken, generateOTP } from '../utils/helpers';

export enum Roles {
  AdminRole = 'super_admin',
  SuperAdmin = 'global_admin',
  USER = 'user_moderator',
}

interface UserAttributes {
  id: number;
  email: string;
  phone: string | null;
  password: string;
  role: Roles;
  isVerified: boolean;
  twoFactorEnabled: boolean;
  twoFactorSecret: string | null;
  preferences: object;
  createdAt: Date;
  updatedAt: Date;
}

interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'isVerified' | 'twoFactorEnabled' | 'twoFactorSecret' | 'createdAt' | 'updatedAt'> { }

class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: number;
  public email!: string;
  public phone!: string | null;
  public password!: string;
  public role!: Roles;
  public isVerified!: boolean;
  public twoFactorEnabled!: boolean;
  public twoFactorSecret!: string | null;
  public preferences!: object;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  //   public generateAuthToken(): string {
  //     return generateAuthToken(this.id);
  //   }

  //   public generateOTP(): string {
  //     return generateOTP();
  //   }
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM(...Object.values(Roles)),
      allowNull: false,
      defaultValue : Roles.USER
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    twoFactorEnabled: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    twoFactorSecret: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    preferences: {
      type: DataTypes.JSON,
      defaultValue: {},
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'users',
    sequelize,
  }
);

export default User;