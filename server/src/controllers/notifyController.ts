import { Request, Response, NextFunction } from 'express';
import { sendDailyNotification, isNotifyConfigured } from '../services/notifyService';
import { success, error } from '../utils/response';
import { config } from '../config';

/**
 * 手动触发日报推送
 */
export const triggerNotification = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!isNotifyConfigured()) {
      res.status(400).json(error('未配置任何推送渠道，请先在 .env 中配置 WECOM_WEBHOOK_URL 或 FEISHU_WEBHOOK_URL'));
      return;
    }

    const result = await sendDailyNotification();

    if (result.success) {
      res.json(success(result, '日报推送成功'));
    } else {
      res.status(500).json(error('日报推送失败，请检查 Webhook 配置'));
    }
  } catch (err) {
    next(err);
  }
};

/**
 * 获取推送配置状态
 */
export const getNotifyConfig = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const wecomConfigured = !!config.webhook.wecomUrl;
    const feishuConfigured = !!config.webhook.feishuUrl;

    res.json(success({
      wecomConfigured,
      feishuConfigured,
      anyConfigured: wecomConfigured || feishuConfigured,
    }, '获取推送配置成功'));
  } catch (err) {
    next(err);
  }
};
