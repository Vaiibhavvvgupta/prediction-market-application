import { Request, Response } from 'express';
import  UserService  from '../../services/user/userService';

export class UserController {

    public async getProfile(req: Request, res: Response) {
  try {
    const userId = Number(req.body.userId);
    const data = await UserService.getUserProfile(userId);

    res.json({ success: true, data });
  } catch (err: any) {
    res.status(404).json({ success: false, message: err.message });
  }
}
public async getBalance(req: Request, res: Response) {
  try {
    const userId = Number(req.body.userId);
    const balance = await UserService.getUserBalance(userId);

    res.json({ success: true, data: balance });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
}

public async getPositions(req: Request, res: Response) {
  try {
    const userId = Number(req.body.userId);
    const data = await UserService.getUserPositions(userId);
    if(data.length == 0 ){
        res.json({success : true , message : "No position found"})
    }

    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
}



}

export default new UserController();