import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import apiRoutes from './routes';
import { startSchedulers } from './utils/scheduler';

const app = express();

// 中间件
app.use(helmet());
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));
app.use(express.json());

// 请求日志
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// API 路由
app.use('/api/v1', apiRoutes);

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// 404 处理
app.use((req, res) => {
  res.status(404).json({
    code: 404,
    message: 'Not Found',
    data: null,
    timestamp: new Date().toISOString(),
  });
});

// 全局错误处理
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Error]', err);
  res.status(500).json({
    code: 500,
    message: err.message || 'Internal Server Error',
    data: null,
    timestamp: new Date().toISOString(),
  });
});

// 启动服务器
app.listen(config.port, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   A股流动性监控面板 - 后端服务                             ║
║                                                           ║
║   环境: ${config.nodeEnv.padEnd(46)}║
║   端口: ${config.port.toString().padEnd(46)}║
║   CORS: ${config.cors.origin.padEnd(46)}║
║                                                           ║
║   API 文档:                                               ║
║   - GET /api/v1/macro        宏观水压数据                 ║
║   - GET /api/v1/style        冰火温度计数据               ║
║   - GET /api/v1/sectors      板块拥挤度数据               ║
║   - GET /api/v1/stocks       个股筛查数据                 ║
║   - GET /health              健康检查                     ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);

  // 启动定时任务
  if (config.nodeEnv !== 'test') {
    startSchedulers();
  }
});

export default app;
