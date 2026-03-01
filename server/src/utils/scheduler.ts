import cron from 'node-cron';
import { sendDailyNotification, isNotifyConfigured } from '../services/notifyService';

/**
 * 定时任务调度器
 *
 * TODO: [用户补充] 后期可在此处调用真实 API 并将数据写入 Redis/数据库，以实现缓存
 *
 * 示例任务：
 * - 每天下午 15:30 抓取当日收盘数据
 * - 每小时更新宏观数据
 * - 每分钟更新实时行情
 */

// 存储所有定时任务的引用
const scheduledTasks: cron.ScheduledTask[] = [];

/**
 * 启动所有定时任务
 */
export const startSchedulers = () => {
  console.log('[Scheduler] 启动定时任务...');

  // 任务1: 每天下午 15:30 抓取收盘数据
  const dailyTask = cron.schedule('30 15 * * 1-5', () => {
    console.log('[Scheduler] 执行每日收盘数据抓取 -', new Date().toLocaleString('zh-CN'));
    // TODO: 调用真实 API 抓取数据
    // await fetchDailyData();
    // await saveToDatabase(data);
  }, {
    timezone: 'Asia/Shanghai',
  });

  // 任务2: 每小时更新宏观数据
  const hourlyTask = cron.schedule('0 * * * *', () => {
    console.log('[Scheduler] 执行每小时宏观数据更新 -', new Date().toLocaleString('zh-CN'));
    // TODO: 调用真实 API 更新宏观数据
    // await updateMacroData();
  }, {
    timezone: 'Asia/Shanghai',
  });

  // 任务3: 每5分钟更新板块数据
  const sectorTask = cron.schedule('*/5 * * * *', () => {
    console.log('[Scheduler] 执行板块数据更新 -', new Date().toLocaleString('zh-CN'));
    // TODO: 调用真实 API 更新板块数据
    // await updateSectorData();
  }, {
    timezone: 'Asia/Shanghai',
  });

  // 任务4: 每天下午 15:35 推送日报（收盘后5分钟，等数据就绪）
  if (isNotifyConfigured()) {
    const notifyTask = cron.schedule('35 15 * * 1-5', async () => {
      console.log('[Scheduler] 执行每日日报推送 -', new Date().toLocaleString('zh-CN'));
      await sendDailyNotification();
    }, {
      timezone: 'Asia/Shanghai',
    });
    scheduledTasks.push(notifyTask);
  } else {
    console.log('[Scheduler] 推送 Webhook 未配置，跳过日报推送任务');
  }

  scheduledTasks.push(dailyTask, hourlyTask, sectorTask);
  console.log('[Scheduler] 已启动', scheduledTasks.length, '个定时任务');
};

/**
 * 停止所有定时任务
 */
export const stopSchedulers = () => {
  console.log('[Scheduler] 停止所有定时任务...');
  scheduledTasks.forEach((task) => task.stop());
  scheduledTasks.length = 0;
};
