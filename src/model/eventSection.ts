import { DataTypes, Model, Optional, Sequelize } from 'sequelize';
import { sequelize } from '../config/connection/databaseConfig';
import User from './user';


interface QuestionGroupAttributes {
  id: number;
  categoryId: number;
  userId: number;
  name: string;
  description: string;
  slug: string;
  imageUrl: string | null;
  isActive: boolean;
  startDate: Date;
  endDate: Date;
  metadata: object;
  createdAt: Date;
  updatedAt: Date;
}

interface QuestionGroupCreationAttributes extends Optional<QuestionGroupAttributes, 'id' | 'imageUrl' | 'isActive' | 'metadata' | 'createdAt' | 'updatedAt'> { }


class EventSection extends Model<QuestionGroupAttributes, QuestionGroupCreationAttributes> implements QuestionGroupAttributes {
  public id!: number;
  public categoryId!: number;
  public userId!: number;
  public name!: string;
  public description!: string;
  public password!: string;
  public slug!: string;
  public startDate!: Date;
  public endDate!: Date;
  public metadata!: object;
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
// Define the model type
// interface QuestionGroupModel extends Model<QuestionGroupAttributes, QuestionGroupCreationAttributes>, QuestionGroupAttributes {}

EventSection.init({
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.INTEGER, allowNull: false, field: "user_id", references: { model: User, key: "id" }, onDelete: "CASCADE",
    onUpdate: "CASCADE",
  },
  categoryId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'category_id',
    onDelete: 'CASCADE', // Delete sessions when the referenced user is deleted
    onUpdate: 'CASCADE',
    references: {
      model: 'categories',
      key: 'id'
    }
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [2, 200]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      len: [0, 1000]
    }
  },
  slug: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [2, 200]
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
  startDate: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'start_date'
  },
  endDate: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'end_date'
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
  updatedAt: {
    type: DataTypes.DATE,
    field: 'updated_at',
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'event_section',
  sequelize,
  indexes: [
    {
      fields: ['category_id']
    },
    {
      fields: ['slug']
    },
    {
      fields: ['is_active']
    },
    {
      fields: ['start_date', 'end_date']
    }
  ]
});


export default EventSection;