import { Request, Response, NextFunction } from 'express';
import { getStyleHistory, getLatestStyleData } from '../services/styleService';
import { success } from '../utils/response';

/**
 * 获取冰火温度计历史数据
 * GET /api/v1/style?days=30
 */
export const getStyle = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const data = await getStyleHistory(days);
    res.json(success(data, '获取风格数据成功'));
  } catch (err) {
    next(err);
  }
};

/**
 * 获取最新风格数据
 * GET /api/v1/style/latest
 */
export const getLatestStyle = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getLatestStyleData();
    res.json(success(data, '获取最新风格数据成功'));
  } catch (err) {
    next(err);
  }
};
