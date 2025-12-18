import { body, param, query } from 'express-validator';
import Category  from '../../../model/category';
import { Op } from 'sequelize';

export class UserValidator {
      private static instance: UserValidator;

  public static getInstance(): UserValidator {
    if (!UserValidator.instance) {
      UserValidator.instance = new UserValidator();
    }
    return UserValidator.instance;
  }

  public getProfile() {
  return [
    param("userId").isInt({ min: 1 }).withMessage("Invalid userId")
  ];
}

public getBalance() {
  return [ param("userId").isInt({ min: 1 }) ];
}
public getPositions() {
  return [
    param("userId").isInt({ min: 1 }).withMessage("Invalid userId")
  ];
}


}

export default UserValidator.getInstance();