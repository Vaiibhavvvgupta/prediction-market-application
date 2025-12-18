import { col, fn, literal, Op } from 'sequelize';
import { CategoryModel, EventSectionModel, Option, Order, Position, QuestionModel } from '../../../model';
import { logger as adminLogger } from '../../../utils/logger';
import Category from '../../../model/category';
import Question, { QuestionStatus } from '../../../model/questionModel';
import { LMSR } from '../../../domain/lmsr';

export class CommonService {
    public async getCategory(categoryId: number): Promise<any> {
        try {
            const category = await CategoryModel.findByPk(categoryId, {
                include: [{
                    model: EventSectionModel,
                    as: 'event_section',
                    attributes: ['id', 'name', 'slug', 'isActive'],
                    where: { isActive: true },
                    required: false
                }]
            });

            if (!category) {
                throw new Error('Category not found');
            }

            return category;
        } catch (error) {
            adminLogger.error('Error getting category:', error);
            throw error;
        }
    }

    public async listCategories(page: number = 1, limit: number = 20, filters: any = {}): Promise<{ categories: any[]; total: number }> {
        try {
            const offset = (page - 1) * limit;
            const whereClause: any = {};

            if (filters.isActive !== undefined) {
                whereClause.isActive = filters.isActive;
            }

            if (filters.search) {
                whereClause[Op.or] = [
                    { name: { [Op.iLike]: `%${filters.search}%` } },
                    { description: { [Op.iLike]: `%${filters.search}%` } }
                ];
            }

            const { count, rows } = await CategoryModel.findAndCountAll({
                where: whereClause,
                limit,
                offset,
                // order: [['name', 'ASC']]
            });

            return {
                categories: rows,
                total: count
            };
        } catch (error) {
            adminLogger.error('Error listing categories:', error);
            throw error;
        }
    }

    public async listQuestionGroups(page: number = 1, limit: number = 20, filters: any = {}): Promise<{ questionGroups: any[]; total: number }> {
        try {
            const offset = (page - 1) * limit;
            const whereClause: any = {};

            if (filters.categoryId) {
                whereClause.categoryId = filters.categoryId;
            }

            if (filters.isActive !== undefined) {
                whereClause.isActive = filters.isActive;
            }

            if (filters.search) {
                whereClause[Op.or] = [
                    { name: { [Op.iLike]: `%${filters.search}%` } },
                    { description: { [Op.iLike]: `%${filters.search}%` } }
                ];
            }

            const { count, rows } = await EventSectionModel.findAndCountAll({
                where: whereClause,
                include: [{
                    model: Category,
                    as: 'category',
                    attributes: ['id', 'name', 'slug']
                }],
                limit,
                offset,
                order: [['start_date', 'DESC']]
            });

            return {
                questionGroups: rows,
                total: count
            };
        } catch (error) {
            adminLogger.error('Error listing question groups:', error);
            throw error;
        }
    }
    public async getQuestionGroup(questionGroupId: number): Promise<any> {
        try {
            const questionGroup = await EventSectionModel.findByPk(questionGroupId, {
                include: [
                    {
                        model: Category,
                        as: 'category',
                        attributes: ['id', 'name', 'slug']
                    },
                    {
                        model: Question,
                        as: 'questions',
                        attributes: ['id', 'question', 'type', 'status', 'endDate'],
                        order: [['created_at', 'DESC']],
                        limit: 50
                    }
                ]
            });

            if (!questionGroup) {
                throw new Error('Question group not found');
            }

            return questionGroup;
        } catch (error) {
            adminLogger.error('Error getting question group:', error);
            throw error;
        }
    }
    public async getQuestionGroupStats(questionGroupId: number): Promise<any> {
        try {
            const questionGroup = await EventSectionModel.findByPk(questionGroupId);
            if (!questionGroup) {
                throw new Error('Question group not found');
            }

            const questionStats = await Question.findAll({
                where: { questionGroupId },
                attributes: [
                    'status',
                    [Question.sequelize?.fn('COUNT', Question.sequelize?.col('id')), 'count'],
                    [Question.sequelize?.fn('SUM', Question.sequelize?.col('liquidity')), 'total_liquidity']
                ],
                group: ['status']
            });

            const totalQuestions = await Question.count({ where: { questionGroupId } });
            const activeQuestions = await Question.count({
                where: {
                    questionGroupId,
                    status: 'active'
                }
            });

            return {
                questionGroup,
                stats: {
                    byStatus: questionStats,
                    totalQuestions,
                    activeQuestions
                }
            };
        } catch (error) {
            adminLogger.error('Error getting question group stats:', error);
            throw error;
        }
    }

    public async getQuestionStats(questionGroupId?: number): Promise<any> {
        try {
            const whereClause: any = {};
            if (questionGroupId) {
                whereClause.questionGroupId = questionGroupId;
            }

            const questionStats = await Question.findAll({
                where: whereClause,
                attributes: [
                    'status',
                    'type',
                    [Question.sequelize?.fn('COUNT', Question.sequelize?.col('id')), 'count'],
                    [Question.sequelize?.fn('SUM', Question.sequelize?.col('liquidity')), 'total_liquidity']
                ],
                group: ['status', 'type']
            });

            const totalQuestions = await Question.count({ where: whereClause });
            const activeQuestions = await Question.count({
                where: {
                    ...whereClause,
                    status: QuestionStatus.OPEN
                }
            });

            const totalLiquidity = await Question.sum('liquidity', { where: whereClause });

            return {
                byStatusAndType: questionStats,
                summary: {
                    totalQuestions,
                    activeQuestions,
                    totalLiquidity: totalLiquidity || 0
                }
            };
        } catch (error) {
            adminLogger.error('Error getting question stats:', error);
            throw error;
        }
    }

    public async getQuestion(questionId: number): Promise<any> {
        try {
            const question = await Question.findByPk(questionId, {
                include: [
                    {
                        model: EventSectionModel,
                        as: 'questionGroup',
                        include: [{
                            model: Category,
                            as: 'category',
                            attributes: ['id', 'name', 'slug']
                        }]
                    }
                ]
            });

            if (!question) {
                throw new Error('Question not found');
            }

            return question;
        } catch (error) {
            adminLogger.error('Error getting question:', error);
            throw error;
        }
    }

    public async listQuestions(page: number = 1, limit: number = 20, filters: any = {}): Promise<{ questions: any[]; total: number }> {
        try {
            const offset = (page - 1) * limit;
            const whereClause: any = {};

            if (filters.questionGroupId) {
                whereClause.questionGroupId = filters.questionGroupId;
            }

            if (filters.type) {
                whereClause.type = filters.type;
            }

            if (filters.status) {
                whereClause.status = filters.status;
            }

            if (filters.search) {
                whereClause[Op.or] = [
                    { question: { [Op.iLike]: `%${filters.search}%` } },
                    { description: { [Op.iLike]: `%${filters.search}%` } }
                ];
            }

            const { count, rows } = await Question.findAndCountAll({
                where: whereClause,
                include: [{
                    model: EventSectionModel,
                    as: 'questionGroup',
                    attributes: ['id', 'name', 'slug'],
                    include: [{
                        model: Category,
                        as: 'category',
                        attributes: ['id', 'name']
                    }]
                }],
                limit,
                offset,
                order: [['end_date', 'DESC']]
            });

            return {
                questions: rows,
                total: count
            };
        } catch (error) {
            adminLogger.error('Error listing questions:', error);
            throw error;
        }
    }

    public async getCategoryQuestionsFull(categoryId: number, userId?: number) {
  try {
    // ======================
    // 1. Fake categories (1,2,3)
    // ======================
    let category: any = null;

    if (categoryId <= 3) {
      category = {
        id: categoryId,
        name:
          categoryId === 1
            ? "All"
            : categoryId === 2
            ? "New"
            : "Trending",
        slug:
          categoryId === 1
            ? "all"
            : categoryId === 2
            ? "new"
            : "trending",
      };
    } else {
      category = await CategoryModel.findByPk(categoryId);
      if (!category) throw new Error("Category not found");
    }

    // ======================
    // 2. Fetch questions
    // ======================
    let categoryQuestions: any[] = [];

    // ---------- ALL & NEW ----------
    if (categoryId === 1 || categoryId === 2) {
      categoryQuestions = await QuestionModel.findAll({
        where: {
          questionGroupId: null,
        },
        order: [["createdAt", "DESC"]],
        attributes: [
          "id",
          "question",
          "questionType",
          "status",
          "liquidity",
          "endDate",
          "metadata",
        ],
      });
    }

    // ---------- TRENDING ----------
    else if (categoryId === 3) {
      categoryQuestions = await QuestionModel.findAll({
        where: {
          questionGroupId: null,
        },
        attributes: [
          "id",
          "question",
          "questionType",
          "status",
          "liquidity",
          "endDate",
          "metadata",
          [fn("COUNT", col("orders.id")), "orderCount"],
        ],
        include: [
          {
            model: Order,
            attributes: [],
            where: {
              status: "FILLED",
            },
            required: true,
          },
        ],
        group: ["Question.id"],
        order: [[literal("orderCount"), "DESC"]],
        subQuery: false,
      });
    }

    // ---------- REAL CATEGORY ----------
    else {
      categoryQuestions = await QuestionModel.findAll({
        where: {
          categoryId,
          questionGroupId: null,
        },
        order: [["createdAt", "DESC"]],
        attributes: [
          "id",
          "question",
          "questionType",
          "status",
          "liquidity",
          "endDate",
          "metadata",
        ],
      });
    }

    // ======================
    // 3. Helper to enrich questions
    // ======================
    const enrichQuestion = async (q: any) => {
      const options = await Option.findAll({
        where: { questionId: q.id },
        order: [["index", "ASC"]],
      });

      const quantities = options.map(o => Number(o.quantity));
      const lmsr = new LMSR(Number(q.liquidity));
      const prices = lmsr.prices(quantities);

      // Question volume
      const buyVolume =
        (await Order.sum("shares", {
          where: {
            questionId: q.id,
            side: "BUY",
            status: "FILLED",
          },
        })) || 0;

      const sellVolume =
        (await Order.sum("shares", {
          where: {
            questionId: q.id,
            side: "SELL",
            status: "FILLED",
          },
        })) || 0;

      // User positions
      let userPositions = null;
      if (userId) {
        userPositions = await Position.findAll({
          where: { userId, questionId: q.id },
        });
      }

      // Option-level volume
      const enrichedOptions = [];

      for (let i = 0; i < options.length; i++) {
        const o = options[i];

        const buyVolOpt =
          (await Order.sum("shares", {
            where: {
              questionId: q.id,
              optionId: o.id,
              side: "BUY",
              status: "FILLED",
            },
          })) || 0;

        const sellVolOpt =
          (await Order.sum("shares", {
            where: {
              questionId: q.id,
              optionId: o.id,
              side: "SELL",
              status: "FILLED",
            },
          })) || 0;

        enrichedOptions.push({
          id: o.id,
          name: o.optionContent,
          price: prices[i],
          quantity: o.quantity,
          trading: {
            buyVolume: buyVolOpt,
            sellVolume: sellVolOpt,
            totalVolume: buyVolOpt + sellVolOpt,
          },
        });
      }

      return {
        id: q.id,
        question: q.question,
        questionType: q.questionType,
        status: q.status,
        liquidity: q.liquidity,
        endDate: q.endDate,
        options: enrichedOptions,
        stats: {
          buyVolume,
          sellVolume,
          totalVolume: buyVolume + sellVolume,
        },
        user: userPositions,
      };
    };

    // ======================
    // 4. Enrich all questions
    // ======================
    const questions = [];
    for (const q of categoryQuestions) {
      questions.push(await enrichQuestion(q));
    }

    return {
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
      },
      questions,
    };
  } catch (err) {
    console.error("Error fetching category questions:", err);
    throw err;
  }
}

//     public async getCategoryQuestionsFull(categoryId: number, userId?: number) {
//     try {
//       // ======================
//       // 1. Fetch category
//       // ======================
//       const category = await CategoryModel.findByPk(categoryId);
      
//       if (!category) throw new Error("Category not found");

//     //   // ======================
//     //   // 2. Fetch event sections under this category
//     //   // ======================
//     //   const sections = await EventSectionModel.findAll({
//     //     where: { categoryId, isActive: true },
//     //     include: [
//     //       {
//     //         model: QuestionModel,
//     //         as: "questions",
//     //         attributes: ["id", "question", "questionType", "status", "liquidity", "endDate"]
//     //       }
//     //     ]
//     //   });

//       // ======================
//       // 3. Fetch questions directly under this category (no event section)
//       // ======================
//       const categoryQuestions = await QuestionModel.findAll({
//         where: { categoryId, questionGroupId: null },
//         order: [["createdAt", "DESC"]],
//         attributes: ["id", "question", "questionType", "status", "liquidity", "endDate"]
//       });

//       // ======================
//       // Helper to enrich question data
//       // ======================
//       const enrichQuestion = async (q: any) => {
//         const options = await Option.findAll({
//           where: { questionId: q.id },
//           order: [["index", "ASC"]]
//         });

//         const quantities = options.map(o => Number(o.quantity));
//         const lmsr = new LMSR(Number(q.liquidity));
//         const prices = lmsr.prices(quantities);

//         const buyVolume = await Order.sum("shares", {
//           where: { questionId: q.id, side: "BUY", status: "FILLED" }
//         });

//         const sellVolume = await Order.sum("shares", {
//           where: { questionId: q.id, side: "SELL", status: "FILLED" }
//         });

//         let userPositions = null;
//         if (userId) {
//           userPositions = await Position.findAll({
//             where: { userId, questionId: q.id }
//           });
//         }

//         return {
//           id: q.id,
//           question: q.question,
//           questionType: q.questionType,
//           status: q.status,
//           liquidity: q.liquidity,
//           endDate: q.endDate,

//           options: options.map((o, i) => ({
//             id: o.id,
//             name: o.optionContent,
//             price: prices[i],
//             quantity: o.quantity
//           })),

//           stats: {
//             buyVolume: buyVolume || 0,
//             sellVolume: sellVolume || 0
//           },

//           user: userPositions
//         };
//       };

//       // ======================
//       // 4. Enrich both category-level & section-level questions
//       // ======================

//       // Category-level questions
//       const categoryQuestionsFull = [];
//       for (const q of categoryQuestions) {
//         categoryQuestionsFull.push(await enrichQuestion(q));
//       }

//     //   // Section-level questions
//     //   const sectionData = [];
//     //   for (const sec of sections) {
//     //     const secQuestions = [];
//     //     for (const q of sec.questions) {
//     //       secQuestions.push(await enrichQuestion(q));
//     //     }

//     //     sectionData.push({
//     //       id: sec.id,
//     //       name: sec.name,
//     //       description: sec.description,
//     //       startDate: sec.startDate,
//     //       endDate: sec.endDate,
//     //       questions: secQuestions
//     //     });
//     //   }

//       return {
//         category: {
//           id: category.id,
//           name: category.name,
//           slug: category.slug
//         },
//         questions: categoryQuestionsFull,
//         // sections: sectionData
//       };

//     } catch (err) {
//       console.error("Error fetching category questions:", err);
//       throw err;
//     }
//   }

// public async getCategoryQuestionsFull(categoryId: number, userId?: number) {
//   try {
//     // ======================
//     // 1. Fetch category
//     // ======================
//     const category = await CategoryModel.findByPk(categoryId);
//     if (!category) throw new Error("Category not found");

//     // ======================
//     // 2. Fetch questions without event section
//     // ======================
//     const categoryQuestions = await QuestionModel.findAll({
//       where: { categoryId, questionGroupId: null },
//       order: [["createdAt", "DESC"]],
//       attributes: ["id", "question", "questionType", "status", "liquidity", "endDate","metadata"]
//     });

//     // ======================
//     // Helper to enrich question
//     // ======================
//     const enrichQuestion = async (q: any) => {
//       const options = await Option.findAll({
//         where: { questionId: q.id },
//         order: [["index", "ASC"]]
//       });

//       const quantities = options.map(o => Number(o.quantity));
//       const lmsr = new LMSR(Number(q.liquidity));
//       const prices = lmsr.prices(quantities);

//       // Question-level volume
//       const buyVolume = await Order.sum("shares", {
//         where: { questionId: q.id, side: "BUY", status: "FILLED" }
//       });

//       const sellVolume = await Order.sum("shares", {
//         where: { questionId: q.id, side: "SELL", status: "FILLED" }
//       });

//       // User positions
//       let userPositions = null;
//       if (userId) {
//         userPositions = await Position.findAll({
//           where: { userId, questionId: q.id }
//         });
//       }

//       // ======================
//       // OPTION-LEVEL VOLUME
//       // ======================
//       const enrichedOptions = [];
//       for (let i = 0; i < options.length; i++) {
//         const o = options[i];

//         const buyVolOpt = await Order.sum("shares", {
//           where: {
//             questionId: q.id,
//             optionId: o.id,
//             side: "BUY",
//             status: "FILLED"
//           }
//         });

//         const sellVolOpt = await Order.sum("shares", {
//           where: {
//             questionId: q.id,
//             optionId: o.id,
//             side: "SELL",
//             status: "FILLED"
//           }
//         });

//         enrichedOptions.push({
//           id: o.id,
//           name: o.optionContent,
//           price: prices[i],
//           quantity: o.quantity,

//           trading: {
//             buyVolume: buyVolOpt || 0,
//             sellVolume: sellVolOpt || 0,
//             totalVolume: (buyVolOpt || 0) + (sellVolOpt || 0)
//           }
//         });
//       }

//       return {
//         id: q.id,
//         question: q.question,
//         questionType: q.questionType,
//         status: q.status,
//         liquidity: q.liquidity,
//         endDate: q.endDate,

//         options: enrichedOptions,

//         stats: {
//           buyVolume: buyVolume || 0,
//           sellVolume: sellVolume || 0,
//           totalVolume: (buyVolume || 0) + (sellVolume || 0)
//         },

//         user: userPositions
//       };
//     };

//     // ======================
//     // Enrich all questions
//     // ======================
//     const categoryQuestionsFull = [];
//     for (const q of categoryQuestions) {
//       categoryQuestionsFull.push(await enrichQuestion(q));
//     }

//     return {
//       category: {
//         id: category.id,
//         name: category.name,
//         slug: category.slug
//       },
//       questions: categoryQuestionsFull
//     };

//   } catch (err) {
//     console.error("Error fetching category questions:", err);
//     throw err;
//   }
// }
  public async getQuestionById(questionId: number, userId?: number) {
    // 1️⃣ Fetch question
    const question = await QuestionModel.findByPk(questionId, {
      attributes: [
        "id", "question", "description",
        "status", "questionType", "liquidity",
        "endDate", "createdAt"
      ]
    });

    if (!question) throw new Error("Question not found");

    // 2️⃣ Fetch options
    const options = await Option.findAll({
      where: { questionId },
      order: [["index", "ASC"]]
    });

    if (!options.length) throw new Error("Options not found");

    // 3️⃣ LMSR PRICE CALCULATION
    const quantities = options.map(opt => Number(opt.quantity));
    const lmsr = new LMSR(Number(question.liquidity));
    const prices = lmsr.prices(quantities); // winning probabilities

    // 4️⃣ OPTION LEVEL BUY/SELL VOLUMES
    const enrichedOptions = [];
    let totalMarketVolume = 0;

    for (let i = 0; i < options.length; i++) {
      const opt = options[i];

      const buyVolume = await Order.sum("shares", {
        where: { questionId, optionId: opt.id, side: "BUY", status: "FILLED" }
      });

      const sellVolume = await Order.sum("shares", {
        where: { questionId, optionId: opt.id, side: "SELL", status: "FILLED" }
      });

      const totalVol = (buyVolume || 0) + (sellVolume || 0);
      totalMarketVolume += totalVol;

      enrichedOptions.push({
        id: opt.id,
        name: opt.optionContent,
        index: opt.index,
        price: prices[i],
        winningProbability: prices[i], // same as LMSR price
        quantity: opt.quantity,
        trading: {
          buyVolume: buyVolume || 0,
          sellVolume: sellVolume || 0,
          totalVolume: totalVol
        }
      });
    }

    // 5️⃣ GRAPH DATA — PRICE HISTORY
    // Every order represents a point on the timeline
    const rawGraphData = await Order.findAll({
      where: { questionId, status: "FILLED" },
      attributes: [
        "optionId",
        "saleAtPrice",
        "createdAt"
      ],
      order: [["createdAt", "ASC"]]
    });

    const graphData = rawGraphData.map(row => ({
      optionId: row.optionId,
      price: Number(row.saleAtPrice),
      timestamp: row.createdAt
    }));

    return {
      question: {
        id: question.id,
        question: question.question,
        description: question.description,
        status: question.status,
        questionType: question.questionType,
        liquidity: question.liquidity,
        endDate: question.endDate,
        createdAt: question.createdAt
      },
      options: enrichedOptions,
      market: {
        totalMarketVolume
      },
      graphData
    };
  }



}

export default new CommonService();