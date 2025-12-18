import { DataTypes, Model, Optional, Sequelize } from 'sequelize';
import { sequelize } from '../config/connection/databaseConfig';
import User from './user';


interface CategoryAttributes {
  id: number;
  name: string;
  userId: number;
  description: string;
  slug: string;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface CategoryCreationAttributes extends Optional<CategoryAttributes, 'id' | 'imageUrl' | 'isActive' | 'createdAt' | 'updatedAt'> { }

// Define the model type
// interface CategoryModel extends Model<CategoryAttributes, CategoryCreationAttributes>, CategoryAttributes {}

class Category extends Model<CategoryAttributes, CategoryCreationAttributes> implements CategoryAttributes {
  public id!: number;
  public name!: string;
  public userId!: number;
  public description!: string;
  public password!: string;
  public slug!: string;
  public isActive!: boolean;
  public imageUrl!: string | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  //   public generateAuthToken(): string {
  //     return generateAuthToken(this.id);
  //   }

  //   public generateOTP(): string {
  //     return generateOTP();
  //   }
}

Category.init({
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
     userId: {
        type: DataTypes.INTEGER, allowNull: false, field: "user_id", references: { model: User, key: "id" }, onDelete: "CASCADE",
        onUpdate: "CASCADE",
    },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      len: [2, 100]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      len: [0, 500]
    }
  },
  slug: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      len: [2, 100]
    }
  },
  imageUrl: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'image_url'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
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
  tableName: 'categories',
  sequelize,
  indexes: [
    {
      fields: ['user_id']
    },
    {
      fields: ['slug']
    },
    {
      fields: ['is_active']
    }
  ],
}
);


export default Category;