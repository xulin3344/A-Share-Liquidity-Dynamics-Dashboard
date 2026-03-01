import { Request, Response, NextFunction } from 'express';
import { generateAIAnalysis } from '../services/aiService';
import { success, error } from '../utils/response';

interface AIAnalysisRequestBody {
  macroData: any;
  styleData: any;
  sectorData: any[];
  stockData: any[];
}

/**
 * 生成 AI 分析报告
 */
export const getAIAnalysis = async (
  req: Request<{}, {}, AIAnalysisRequestBody>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { macroData, styleData, sectorData, stockData } = req.body;

    // 验证请求数据
    if (!macroData || !styleData || !sectorData || !stockData) {
      res.status(400).json(error('缺少必要的数据参数'));
      return;
    }

    const result = await generateAIAnalysis({
      macroData,
      styleData,
      sectorData,
      stockData,
    });

    if (result.code === 200) {
      res.json(success(result.data, result.message));
    } else {
      res.status(500).json(error(result.message));
    }
  } catch (err) {
    next(err);
  }
};
