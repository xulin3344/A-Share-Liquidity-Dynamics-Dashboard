import { Request, Response, NextFunction } from 'express';
import { getSectorData } from '../services/sectorService';
import { success } from '../utils/response';

/**
 * 获取板块拥挤度数据
 * GET /api/v1/sectors
 */
export const getSectors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getSectorData();
    res.json(success(data, '获取板块数据成功'));
  } catch (err) {
    next(err);
  }
};
