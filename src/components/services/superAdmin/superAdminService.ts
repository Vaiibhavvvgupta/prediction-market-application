import { Op } from 'sequelize';
import { CategoryModel, EventSectionModel, User } from '../../../model';
import slugify from 'slugify';
import { logger as adminLogger } from '../../../utils/logger';
import Category from '../../../model/category';
import Question, { QuestionStatus } from '../../../model/questionModel';
import Option from '../../../model/optionModel';
import { Roles } from '../../../model/user';
// import User from '../../../model';

export class SuperAdminService {
  public async createAdmin(bodyData: any): Promise<any> {
    try {
      const { email, userId, phone } = bodyData;
      if (email) {
        const fountData = await User.findOne({ where: { email } });
        if (!fountData) {
          throw new Error('user not found');
        }
        await User.update({ role: Roles.AdminRole }, { where: { email } })
        return;
      }
      else if (userId) {
        const fountData = await User.findOne({ where: { id: userId } });
        if (!fountData) {
          throw new Error('user not found');
        }
        await User.update({ role: Roles.AdminRole }, { where: { id: userId } })
        return;
      }
      else if (phone) {
        const fountData = await User.findOne({ where: { phone } });
        if (!fountData) {
          throw new Error('user not found');
        }
        await User.update({ role: Roles.AdminRole }, { where: { phone } })
        return;
      }
    } catch (error) {
      adminLogger.error('Error creating category:', error);
      throw error;
    }
  }

}

export default new SuperAdminService();