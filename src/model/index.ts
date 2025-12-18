import { Sequelize } from 'sequelize';
import { sequelize } from '../config/connection/databaseConfig';
import User from './user';
import Session from './session';
import UserActivity from './userActivity';
import CategoryModel from './category';
import EventSectionModel from './eventSection';
import QuestionModel from './questionModel';
import Option from './optionModel';
import { Redemption } from './redemption';
import { LedgerEntry } from './ledgerEntry';
import { Position } from './position';
import { Order } from './order';
import { Wallet } from './wallet';


// Define associations
const defineAssociations = (): void => {

  User.hasMany(Session, { foreignKey: 'user_id', as: 'sessions', onDelete: 'CASCADE', onUpdate: 'CASCADE' });

  CategoryModel.hasMany(EventSectionModel, {
    foreignKey: 'category_id',
    as: 'event_section', onDelete: 'CASCADE', onUpdate: 'CASCADE'
  });
  EventSectionModel.belongsTo(CategoryModel, {
    foreignKey: 'category_id',
    as: 'categories', onDelete: 'CASCADE', onUpdate: 'CASCADE'
  });
  QuestionModel.hasMany(Option, {
    foreignKey: 'question_id',
    as: 'options', onDelete: 'CASCADE', onUpdate: 'CASCADE'
  });
  Option.belongsTo(QuestionModel, {
    foreignKey: 'question_id',
    as: 'question', onDelete: 'CASCADE', onUpdate: 'CASCADE'
  });

  // QuestionGroup associations
  EventSectionModel.hasMany(QuestionModel, {
    foreignKey: 'event_section_id',
    as: 'questions', onDelete: 'CASCADE', onUpdate: 'CASCADE'
  });
  // Question associations
  QuestionModel.belongsTo(EventSectionModel, {
    foreignKey: 'event_section_id',
    as: 'event_section', onDelete: 'CASCADE', onUpdate: 'CASCADE'
  });
  CategoryModel.hasMany(QuestionModel, {
    foreignKey: 'categories_id',
    as: 'questions', onDelete: 'CASCADE', onUpdate: 'CASCADE'
  });
  QuestionModel.belongsTo(CategoryModel, {
    foreignKey: 'categories_id',
    as: 'categories', onDelete: 'CASCADE', onUpdate: 'CASCADE'
  });

  // User -> Wallet
  // User.hasOne(Wallet, { foreignKey: "userId" });
  // Wallet.belongsTo(User, {name: "userId", foreignKey: "userId" });
  User.hasOne(Wallet, {
    foreignKey: { name: "userId", field: "user_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Wallet.belongsTo(User, {
    foreignKey: { name: "userId", field: "user_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });



  // User -> Orders
  // User.hasMany(Order, { foreignKey: "userId" });
  User.hasMany(Order, {
    foreignKey: { name: "userId", field: "user_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  // Order.belongsTo(User, { foreignKey: "userId" });
  Order.belongsTo(User, {
    foreignKey: { name: "userId", field: "user_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });



  // Question/Option -> Orders
  QuestionModel.hasMany(Order, {
    foreignKey: "questionId",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Order.belongsTo(QuestionModel, {
    foreignKey: "questionId",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Option.hasMany(Order, {
    foreignKey: "optionId",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Order.belongsTo(Option, {
    foreignKey: "optionId",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });

  User.hasMany(Position, {
    foreignKey: "userId",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Position.belongsTo(User, {
    foreignKey: "userId",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  QuestionModel.hasMany(Position, {
    foreignKey: "questionId",
     as: "positions",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Position.belongsTo(QuestionModel, {
    foreignKey: "questionId",
     as: "question",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Option.hasMany(Position, {
    foreignKey: "optionId",
    as: "positions",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Position.belongsTo(Option, {
    foreignKey: "optionId",
     as: "option",
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });


  User.hasMany(Redemption, {
    foreignKey: { name: "userId", field: "user_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Redemption.belongsTo(User, {
    foreignKey: { name: "userId", field: "user_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });

  QuestionModel.hasMany(Redemption, {
    foreignKey: { name: "questionId", field: "question_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  Redemption.belongsTo(QuestionModel, {
    foreignKey: { name: "questionId", field: "question_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });


  // User.hasMany(Redemption, { foreignKey: "userId" });
  // Redemption.belongsTo(User, { foreignKey: "userId" });
  // QuestionModel.hasMany(Redemption, { foreignKey: "questionId" });
  // Redemption.belongsTo(QuestionModel, { foreignKey: "questionId" });

  // User.hasMany(LedgerEntry, { foreignKey: "userId" });
  User.hasMany(LedgerEntry, {
    foreignKey: { name: "userId", field: "user_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });
  // LedgerEntry.belongsTo(User, { foreignKey: "userId" });
  LedgerEntry.belongsTo(User, {
    foreignKey: { name: "userId", field: "user_id" },
    onDelete: "CASCADE", onUpdate: "CASCADE"
  });


};
const syncDatabase = async (force: boolean = false): Promise<void> => {
  try {
    defineAssociations();

    // await User.sync({ force });
    // // Then sync Session
    // await Session.sync({ force });

    if (force) {
      // Drop child tables first
      await Order.drop(); // depends on Option, QuestionModel, User
      await Position.drop(); // depends on Option, QuestionModel, User
      await LedgerEntry.drop(); // depends on User
      await Wallet.drop(); // depends on User
      await Redemption.drop(); // depends on QuestionModel, User
      await UserActivity.drop(); // depends on User

      // Then drop Option, QuestionModel
      await Option.drop();
      await QuestionModel.drop();

      // Then event sections and categories
      await EventSectionModel.drop();
      await CategoryModel.drop();

      // Then session and user
      await Session.drop();
      await User.drop();
      await sequelize.sync({ force });
      console.log('✅ Database synced forcefully.');
    } else {
      await sequelize.sync({ alter: true });
      console.log('✅ Database synced successfully.');
    }
  } catch (error) {
    console.error('❌ Error syncing database:', error);
    process.exit(1);
  }
};

// Export models and functions
export {
  sequelize,
  User,
  Session,
  UserActivity,
  CategoryModel,
  EventSectionModel,
  Option,
  LedgerEntry,
  Wallet,
  QuestionModel,
  Redemption,
  Order,
  Position,
  syncDatabase
};