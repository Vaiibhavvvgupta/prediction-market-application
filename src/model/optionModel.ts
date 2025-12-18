import { DataTypes, Model, Optional, } from 'sequelize';
import { sequelize } from '../config/connection/databaseConfig';
import User from './user';
import Question from './questionModel';


interface OptionAttributes {
  id: number;
  questionId: number;
  optionContent: string;
  index: number;
  shareY: number;
  shareN: number;
  quantity: string;
  createdAt: Date;
  updatedAt: Date;
}

interface OptionCreationAttributes extends Optional<OptionAttributes, 'id' | 'questionId' | 'createdAt' | 'updatedAt'> { }

class Option extends Model<OptionAttributes, OptionCreationAttributes> implements OptionAttributes {
  public id!: number;
  public questionId!: number;
  public optionContent!: string;
  public index!: number;
  public shareY!: number;
  public shareN!: number;
  public quantity!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

}

Option.init({
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  questionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: Question,
      key: "id"
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
    field: 'question_id'
  }, index: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  quantity: { type: DataTypes.DECIMAL(32, 16), allowNull: false, defaultValue: "0" },
  optionContent: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  shareN: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  shareY: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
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
  tableName: 'options',
  sequelize,

});


export default Option 