import { LMSR } from "../../../domain/lmsr";
import { Option, Position, QuestionModel, User, Wallet } from "../../../model";

export class UserService {
  async getUserProfile(userId: number) {
    const user = await User.findByPk(userId, {
      attributes: ["id", "email", "createdAt" ,"is_verified","two_factor_enabled"]
    });

    if (!user) throw new Error("User not found");

    return user;
  }

  async getUserBalance(userId: number) {
  const wallet = await Wallet.findOne({ where: { userId } });
  if (!wallet) throw new Error("Wallet not found");

  return {
    userId,
    balance: wallet.balance
  };
}

  public async getUserPositions(userId: number) {
    // fetch all user positions
    const positions = await Position.findAll({
      where: { userId },
      include: [
        {
          model: QuestionModel,
          as: "question"
        //   attributes: ["id", "question", "status", "liquidity", "endDate", "questionType"]
        },
        {
          model: Option,
           as: "option"
        //   attributes: ["id", "optionContent", "index", "quantity"]
        }
      ],
      order: [["updatedAt", "DESC"]]
    });

    const result = [];

    for (const pos of positions) {
      const q = pos.question;
      if (!q) continue; // safety

      // fetch all options for this question
      const options = await Option.findAll({
        where: { questionId: q.id },
        order: [["index", "ASC"]]
      });

      // prepare LMSR pricing
      const quantities = options.map(o => Number(o.quantity));
      const lmsr = new LMSR(Number(q.liquidity));
      const prices = lmsr.prices(quantities);

      // user-specific option
      const userOptionIndex = pos.option.index;
      const currentPrice = prices[userOptionIndex];

      // user shares & position value
      const userShares = Number(pos.shares);
      const positionValue = userShares * currentPrice;

      // add formatted data
      result.push({
        marketId: q.id,
        question: q.question,
        questionType: q.questionType,
        status: q.status,
        endDate: q.endDate,

        option: {
          optionId: pos.optionId,
          name: pos.option.optionContent,
          index: pos.option.index,
          shares: userShares,
          currentPrice,
          positionValue
        },

        allOptions: options.map((o, i) => ({
          id: o.id,
          name: o.optionContent,
          price: prices[i],
          quantity: o.quantity
        }))
      });
    }

    return result;
  }


}

export default new UserService();