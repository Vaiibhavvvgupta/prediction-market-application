// import { DataTypes, Model, Optional, Sequelize } from 'sequelize';

// export enum AdminRole {
//   SUPER_ADMIN = 'super_admin',
//   MARKET_MODERATOR = 'market_moderator',
//   USER_MODERATOR = 'user_moderator',
//   SUPPORT = 'support'
// }

// interface AdminRoleAttributes {
//   id: number;
//   userId: number;
//   role: AdminRole;
//   permissions: string[];
//   isActive: boolean;
//   createdAt: Date;
//   updatedAt: Date;
// }

// interface AdminRoleCreationAttributes extends Optional<AdminRoleAttributes, 'id' | 'isActive' | 'createdAt' | 'updatedAt'> {}

// // Define the model type
// interface AdminRoleModel extends Model<AdminRoleAttributes, AdminRoleCreationAttributes>, AdminRoleAttributes {}

// const AdminRole = function(sequelize: Sequelize) {
//   const AdminRoleModel = sequelize.define<AdminRoleModel>('AdminRole', {
//     id: {
//       type: DataTypes.INTEGER,
//       autoIncrement: true,
//       primaryKey: true,
//     },
//     userId: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       field: 'user_id',
//       references: {
//         model: 'users',
//         key: 'id'
//       }
//     },
//     role: {
//       type: DataTypes.ENUM(...Object.values(AdminRole)),
//       allowNull: false,
//     },
//     permissions: {
//       type: DataTypes.JSON,
//       defaultValue: [],
//     },
//     isActive: {
//       type: DataTypes.BOOLEAN,
//       defaultValue: true,
//       field: 'is_active'
//     },
//     createdAt: {
//       type: DataTypes.DATE,
//       field: 'created_at',
//       defaultValue: DataTypes.NOW,
//     },
//     updatedAt: {
//       type: DataTypes.DATE,
//       field: 'updated_at',
//       defaultValue: DataTypes.NOW,
//     },
//   }, {
//     tableName: 'admin_roles',
//     indexes: [
//       {
//         unique: true,
//         fields: ['user_id']
//       }
//     ]
//   });

//   return AdminRoleModel;
// };

// type AdminRoleModelStatic = ReturnType<typeof AdminRole> & {
//   associate?: (models: any) => void;
// };

// export default AdminRole as unknown as AdminRoleModelStatic;