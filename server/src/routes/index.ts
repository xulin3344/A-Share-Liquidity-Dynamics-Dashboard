import { Router } from 'express';
import { getMacro, getMacroHistoryHandler } from '../controllers/macroController';
import { getStyle, getLatestStyle } from '../controllers/styleController';
import { getSectors } from '../controllers/sectorController';
import { getStocks } from '../controllers/stockController';
import { getAIAnalysis } from '../controllers/aiController';
import { triggerNotification, getNotifyConfig } from '../controllers/notifyController';

const router = Router();

// 宏观数据路由
router.get('/macro', getMacro);
router.get('/macro/history', getMacroHistoryHandler);

// 风格数据路由
router.get('/style', getStyle);
router.get('/style/latest', getLatestStyle);

// 板块数据路由
router.get('/sectors', getSectors);

// 个股数据路由
router.get('/stocks', getStocks);

// AI 分析路由
router.post('/ai/analysis', getAIAnalysis);

// 推送通知路由
router.post('/notify/trigger', triggerNotification);
router.get('/notify/config', getNotifyConfig);

export default router;
