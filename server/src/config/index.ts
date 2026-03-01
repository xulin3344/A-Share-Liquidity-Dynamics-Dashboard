import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5174',
  },
  tushare: {
    token: process.env.TUSHARE_TOKEN || '',
    baseUrl: 'https://api.tushare.pro',
  },
  webhook: {
    wecomUrl: process.env.WECOM_WEBHOOK_URL || '',
    feishuUrl: process.env.FEISHU_WEBHOOK_URL || '',
  },
  ai: {
    apiKey: process.env.AI_API_KEY || '',
    baseUrl: process.env.AI_BASE_URL || 'https://api.deepseek.com/v1',
    model: process.env.AI_MODEL || 'deepseek-chat',
  },
};
