import { Request, Response, NextFunction } from 'express';
import { getStockData } from '../services/stockService';
import { success } from '../utils/response';

/**
 * 获取个股筛查数据
 * GET /api/v1/stocks?pool=ice|fire|all
 */
export const getStocks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pool = req.query.pool as 'ice' | 'fire' | 'all' | undefined;
    const data = await getStockData(pool);
    res.json(success(data, '获取个股数据成功'));
  } catch (err) {
    next(err);
  }
};
