import { Op } from 'sequelize';
import { CategoryModel, EventSectionModel } from '../../../model';
import slugify from 'slugify';
import { logger as adminLogger } from '../../../utils/logger';
import Category from '../../../model/category';
import Question, { QuestionStatus } from '../../../model/questionModel';
import Option from '../../../model/optionModel';

export class AdminService {
  public async createCategory(categoryData: any, createdBy: number): Promise<any> {
    try {
      const slug = slugify(categoryData.name, { lower: true, strict: true });

      const category = await CategoryModel.create({
        ...categoryData,
        slug,
        userId: createdBy
      });

      adminLogger.info(`Category created by admin ${createdBy}`, {
        categoryId: category.id,
        name: category.name,
        createdBy
      });

      return category;
    } catch (error) {
      adminLogger.error('Error creating category:', error);
      throw error;
    }
  }

  public async updateCategory(categoryId: number, updates: any, updatedBy: number): Promise<any> {
    try {
      const category = await CategoryModel.findByPk(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }
      if (updatedBy != category.userId) {
        throw new Error('Unauthorized');
      }

      // Generate new slug if name is being updated
      if (updates.name && updates.name !== category.name) {
        updates.slug = slugify(updates.name, { lower: true, strict: true });
      }

      await category.update(updates);

      adminLogger.info(`Category ${categoryId} updated by admin ${updatedBy}`, {
        categoryId,
        updates,
        updatedBy
      });

      return category;
    } catch (error) {
      adminLogger.error('Error updating category:', error);
      throw error;
    }
  }

  public async createQuestionGroup(questionGroupData: any, createdBy: number): Promise<any> {
    try {
      const slug = slugify(questionGroupData.name, { lower: true, strict: true });


      const questionGroup = await EventSectionModel.create({
        ...questionGroupData,
        slug,
        userId: createdBy
      });

      adminLogger.info(`Question group created by admin ${createdBy}`, {
        questionGroupId: questionGroup.id,
        name: questionGroup.name,
        categoryId: questionGroup.categoryId,
        createdBy
      });

      return questionGroup;
    } catch (error) {
      adminLogger.error('Error creating question group:', error);
      throw error;
    }
  }

  public async updateQuestionGroup(questionGroupId: number, updates: any, updatedBy: number): Promise<any> {
    try {
      const questionGroup = await EventSectionModel.findByPk(questionGroupId);
      if (!questionGroup) {
        throw new Error('Question group not found');
      }
      if (updatedBy != questionGroup.userId) {
        throw new Error('Unauthorized');
      }


      // Generate new slug if name is being updated
      if (updates.name && updates.name !== questionGroup.name) {
        updates.slug = slugify(updates.name, { lower: true, strict: true });
      }

      await questionGroup.update(updates);

      adminLogger.info(`Question group ${questionGroupId} updated by admin ${updatedBy}`, {
        questionGroupId,
        updates,
        updatedBy
      });

      return questionGroup;
    } catch (error) {
      adminLogger.error('Error updating question group:', error);
      throw error;
    }
  }

  public async deleteQuestionGroup(questionGroupId: number, deletedBy: number): Promise<void> {
    try {
      const questionGroup = await EventSectionModel.findByPk(questionGroupId);
      if (!questionGroup) {
        throw new Error('Question group not found');
      }
      if (deletedBy != questionGroup.userId) {
        throw new Error('Unauthorized');
      }


      // Check if question group has questions
      const questionCount = await Question.count({
        where: { questionGroupId: questionGroupId }
      });

      if (questionCount > 0) {
        throw new Error('Cannot delete question group with existing questions');
      }

      await questionGroup.destroy();

      adminLogger.info(`Question group ${questionGroupId} deleted by admin ${deletedBy}`, {
        questionGroupId,
        deletedBy
      });
    } catch (error) {
      adminLogger.error('Error deleting question group:', error);
      throw error;
    }
  }




  public async deleteCategory(categoryId: number, deletedBy: number): Promise<void> {
    try {
      const category = await CategoryModel.findByPk(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }
      if (deletedBy != category.userId) {
        throw new Error('Unauthorized');
      }


      // Check if category has question groups
      const questionGroupCount = await EventSectionModel.count({
        where: { categoryId: categoryId }
      });

      if (questionGroupCount > 0) {
        throw new Error('Cannot delete category with existing question groups');
      }

      await category.destroy();

      adminLogger.info(`Category ${categoryId} deleted by admin ${deletedBy}`, {
        categoryId,
        deletedBy
      });
    } catch (error) {
      adminLogger.error('Error deleting category:', error);
      throw error;
    }
  }

  public async bulkCreateCategories(categoriesData: any[], createdBy: number): Promise<{ success: number; failed: number; errors: any[] }> {
    try {
      const results = {
        success: 0,
        failed: 0,
        errors: [] as any
      };

      for (const categoryData of categoriesData) {
        try {
          const slug = slugify(categoryData.name, { lower: true, strict: true });

          await CategoryModel.create({
            ...categoryData,
            slug,
            userId: createdBy
          });
          results.success++;
        } catch (error: any) {
          results.failed++;
          results.errors.push({
            category: categoryData.name,
            error: error.message
          });
        }
      }

      adminLogger.info(`Bulk categories import completed by admin ${createdBy}`, {
        createdBy,
        success: results.success,
        failed: results.failed
      });

      return results;
    } catch (error) {
      adminLogger.error('Error in bulk categories import:', error);
      throw error;
    }
  }

  public async createQuestion(questionData: any, createdBy: number, initialLiquidity : any): Promise<any> {
    try {
      const { options, endDate: date , ...questionInfo } = questionData;
      const endDate = new Date(date);
      // const {intialLiquidity} = questionData;
      console.log(initialLiquidity);
      const question = await Question.create({
        ...questionInfo,
        liquidity : initialLiquidity,
        userId: createdBy,
        endDate,

        status: QuestionStatus.DRAFT
      });

      if (options && Array.isArray(options) && options.length > 0) {
        for (const optionContent of options) {
          const max = await Option.max("index", { where: { questionId: question.id } }) as number | null;
          const idx = (max == null) ? 0 : max + 1;
          await Option.create({
            questionId: question.id,
            optionContent,
            index: idx
          });
        }
      }

      adminLogger.info(`Question created by admin ${createdBy}`, {
        questionId: question.id,
        question: question.question,
        createdBy
      });

      // Fetch with options
      return await Question.findByPk(question.id, {
        include: [{
          model: Option,
          as: 'options'
        }]
      });
    } catch (error) {
      adminLogger.error('Error creating question:', error);
      throw error;
    }
  }

  public async updateQuestion(questionId: number, updates: any, updatedBy: number): Promise<any> {
    try {
      const { options, ...questionUpdates } = updates;
      const question = await Question.findByPk(questionId);
      if (!question) {
        throw new Error('Question not found');
      }
      if (updatedBy != question.userId) {
        throw new Error('Unauthorized');
      }


      // Don't allow updates to resolved or cancelled questions
      if ([QuestionStatus.RESOLVED, QuestionStatus.CLOSED].includes(question.status)) {
        throw new Error('Cannot update resolved or cancelled questions');
      }

      await question.update(questionUpdates);

      if (options && Array.isArray(options)) {
        // Replace existing options
        await Option.destroy({
          where: { questionId: questionId }
        });
        for (const optionContent of options) {
          await Option.create({
            questionId: questionId,
            optionContent
          });
        }
      }

      adminLogger.info(`Question ${questionId} updated by admin ${updatedBy}`, {
        questionId,
        updates,
        updatedBy
      });

      // Fetch with options
      return await Question.findByPk(questionId, {
        include: [Option]
      });
    } catch (error) {
      adminLogger.error('Error updating question:', error);
      throw error;
    }
  }

  public async updateQuestionStatus(questionId: number, status: QuestionStatus, updatedBy: number): Promise<any> {
    try {
      const question = await Question.findByPk(questionId);
      if (!question) {
        throw new Error('Question not found');
      }
      if (updatedBy != question.userId) {
        throw new Error('Unauthorized');
      }

      await question.update({ status });

      adminLogger.info(`Question ${questionId} status updated to ${status} by admin ${updatedBy}`, {
        questionId,
        status,
        updatedBy
      });

      return question;
    } catch (error) {
      adminLogger.error('Error updating question status:', error);
      throw error;
    }
  }

  // public async resolveQuestion(questionId: number, correctAnswer: string, resolutionSource: string, resolvedBy: number): Promise<any> {
  //   try {
  //     const question = await Question.findByPk(questionId, {
  //       include: [Option]
  //     });
  //     if (!question) {
  //       throw new Error('Question not found');
  //     }

  //     if (question.status !== QuestionStatus.OPEN) {
  //       throw new Error('Only active questions can be resolved');
  //     }

  //     // const optionContents = question.Options ? question.Options.map(opt => opt.optionContent) : [];
  //     // if (!optionContents.includes(correctAnswer)) {
  //     //   throw new Error('Correct answer must be one of the available options');
  //     // }

  //     await question.update({
  //       status: QuestionStatus.RESOLVED,
  //       resolvedOptionId,
  //       resolutionSource
  //     });

  //     // TODO: Process payouts to winners based on correct answer

  //     adminLogger.info(`Question ${questionId} resolved by admin ${resolvedBy}`, {
  //       questionId,
  //       correctAnswer,
  //       resolvedBy
  //     });

  //     return question;
  //   } catch (error) {
  //     adminLogger.error('Error resolving question:', error);
  //     throw error;
  //   }
  // }

  public async bulkCreateQuestions(questionsData: any[], createdBy: number): Promise<{ success: number; failed: number; errors: any[] }> {
    try {
      const results = {
        success: 0,
        failed: 0,
        errors: [] as any[]
      };

      for (const questionData of questionsData) {
        try {
          const { options, ...questionInfo } = questionData;
          const question = await Question.create({
            ...questionInfo,
            userId: createdBy,
            status: QuestionStatus.DRAFT
          });

          if (options && Array.isArray(options) && options.length > 0) {
            for (const optionContent of options) {
              await Option.create({
                questionId: question.id,
                optionContent
              });
            }
          }
          results.success++;
        } catch (error: any) {
          results.failed++;
          results.errors.push({
            question: questionData.question,
            error: error.message
          });
        }
      }

      adminLogger.info(`Bulk questions import completed by admin ${createdBy}`, {
        createdBy,
        success: results.success,
        failed: results.failed
      });

      return results;
    } catch (error) {
      adminLogger.error('Error in bulk questions import:', error);
      throw error;
    }
  }

  public async createOption(questionId: number, optionContent: string, createdBy: number): Promise<any> {
    try {
      const question = await Question.findByPk(questionId);
      if (!question) {
        throw new Error('Question not found');
      }
      if (createdBy != question.userId) {
        throw new Error('Unauthorized');
      }

      if ([QuestionStatus.RESOLVED, QuestionStatus.CLOSED].includes(question.status)) {
        throw new Error('Cannot add option to resolved or cancelled questions');
      }
      const max = await Option.max("index", { where: { questionId } }) as number | null;
      const idx = (max == null) ? 0 : max + 1;

      const option = await Option.create({
        questionId,
        optionContent,
        index: idx,
        quantity: "0"
      });

      adminLogger.info(`Option created for question ${questionId} by admin ${createdBy}`, {
        optionId: option.id,
        optionContent,
        createdBy
      });

      return option;
    } catch (error) {
      adminLogger.error('Error creating option:', error);
      throw error;
    }
  }

  public async updateOption(optionId: number, updates: { optionContent?: string }, updatedBy: number): Promise<any> {
    try {
      const option = await Option.findByPk(optionId);
      if (!option) {
        throw new Error('Option not found');
      }


      const question = await Question.findByPk(option.questionId);
      if (!question) {
        throw new Error('Question not found');
      }
      if (updatedBy != question.userId) {
        throw new Error('Unauthorized');
      }


      if ([QuestionStatus.RESOLVED, QuestionStatus.CLOSED].includes(question.status)) {
        throw new Error('Cannot update option in resolved or cancelled questions');
      }

      await option.update(updates);

      adminLogger.info(`Option ${optionId} updated by admin ${updatedBy}`, {
        optionId,
        updates,
        updatedBy
      });

      return option;
    } catch (error) {
      adminLogger.error('Error updating option:', error);
      throw error;
    }
  }

  public async deleteOption(optionId: number, deletedBy: number): Promise<void> {
    try {
      const option = await Option.findByPk(optionId);
      if (!option) {
        throw new Error('Option not found');
      }

      const question = await Question.findByPk(option.questionId);
      if (!question) {
        throw new Error('Question not found');
      }
      if (deletedBy != question.userId) {
        throw new Error('Unauthorized');
      }


      if ([QuestionStatus.RESOLVED, QuestionStatus.CLOSED].includes(question.status)) {
        throw new Error('Cannot delete option from resolved or cancelled questions');
      }

      await option.destroy();

      adminLogger.info(`Option ${optionId} deleted by admin ${deletedBy}`, {
        optionId,
        deletedBy
      });
    } catch (error) {
      adminLogger.error('Error deleting option:', error);
      throw error;
    }
  }

}

export default new AdminService();