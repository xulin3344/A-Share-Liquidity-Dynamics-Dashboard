import { Request, Response, NextFunction } from 'express';
import { getMacroData, getMacroHistory } from '../services/macroService';
import { success, error } from '../utils/response';

/**
 * 获取最新宏观水压数据
 * GET /api/v1/macro
 */
export const getMacro = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getMacroData();
    res.json(success(data, '获取宏观数据成功'));
  } catch (err) {
    next(err);
  }
};

/**
 * 获取宏观历史数据
 * GET /api/v1/macro/history?days=30
 */
export const getMacroHistoryHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const data = await getMacroHistory(days);
    res.json(success(data, '获取宏观历史数据成功'));
  } catch (err) {
    next(err);
  }
};
