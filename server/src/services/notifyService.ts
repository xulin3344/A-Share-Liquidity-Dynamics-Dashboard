import axios from 'axios';
import { config } from '../config';
import { getMacroData } from './macroService';
import { getStyleHistory } from './styleService';
import { getSectorData } from './sectorService';
import { getStockData } from './stockService';
import type { MacroData, StyleData, SectorData, StockData } from '../types';

// ==================== 消息格式化 ====================

/**
 * 汇总所有模块数据，生成 Markdown 日报
 */
const buildDailyReport = (
  macro: MacroData,
  style: StyleData,
  sectors: SectorData[],
  stocks: StockData[],
): string => {
  const date = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Shanghai',
  });

  const iceStocks = stocks.filter((s) => s.pool === 'ice').slice(0, 5);
  const fireStocks = stocks.filter((s) => s.pool === 'fire').slice(0, 5);
  const topSectors = sectors
    .sort((a, b) => b.volumeRatio - a.volumeRatio)
    .slice(0, 5);

  const lines: string[] = [
    `📊 **A股流动性日报 ${date}**`,
    '',
    '---',
    '',
    '**【宏观水压】**',
    `> 美债收益率: ${macro.usTreasuryYield}% | M2增速: ${macro.m2Growth}%`,
    `> A股成交额: ${macro.totalMarketVolume.toLocaleString()}亿`,
    '',
    '**【冰火温度计】**',
    `> 沪深300股息率: ${style.hs300DividendYield}% | 10Y国债: ${style.cn10yBondYield}%`,
    `> 融资余额: ${style.marginTradingBalance.toLocaleString()}亿`,
    '',
    '**【板块拥挤度 Top5】**',
    topSectors
      .map((s) => {
        const icon = s.trend === 'up' ? '🔴' : s.trend === 'down' ? '🟢' : '⚪';
        return `> ${icon} ${s.sectorName} ${s.volumeRatio}%`;
      })
      .join('\n'),
    '',
    '**【捕鱼筛查器】**',
    `> 🧊 冰山池: ${iceStocks.map((s) => `${s.name}(${s.dividendYield}%)`).join(' | ') || '无'}`,
    `> 🔥 火焰池: ${fireStocks.map((s) => `${s.name}(${s.turnoverRate}%)`).join(' | ') || '无'}`,
  ];

  return lines.join('\n');
};

// ==================== 企业微信推送 ====================

/**
 * 发送企业微信机器人消息
 * 文档: https://developer.work.weixin.qq.com/document/path/91770
 */
const sendWecom = async (content: string): Promise<boolean> => {
  const url = config.webhook.wecomUrl;
  if (!url) {
    console.log('[Notify] 企业微信 Webhook 未配置，跳过');
    return false;
  }

  try {
    const response = await axios.post(url, {
      msgtype: 'markdown',
      markdown: { content },
    }, { timeout: 10000 });

    if (response.data?.errcode === 0) {
      console.log('[Notify] 企业微信推送成功');
      return true;
    }

    console.error('[Notify] 企业微信推送失败:', response.data);
    return false;
  } catch (err) {
    console.error('[Notify] 企业微信推送异常:', err instanceof Error ? err.message : err);
    return false;
  }
};

// ==================== 飞书推送 ====================

/**
 * 发送飞书机器人消息
 * 文档: https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot
 */
const sendFeishu = async (content: string): Promise<boolean> => {
  const url = config.webhook.feishuUrl;
  if (!url) {
    console.log('[Notify] 飞书 Webhook 未配置，跳过');
    return false;
  }

  try {
    const response = await axios.post(url, {
      msg_type: 'interactive',
      card: {
        header: {
          title: { tag: 'plain_text', content: '📊 A股流动性日报' },
          template: 'blue',
        },
        elements: [
          {
            tag: 'markdown',
            content,
          },
        ],
      },
    }, { timeout: 10000 });

    if (response.data?.code === 0) {
      console.log('[Notify] 飞书推送成功');
      return true;
    }

    console.error('[Notify] 飞书推送失败:', response.data);
    return false;
  } catch (err) {
    console.error('[Notify] 飞书推送异常:', err instanceof Error ? err.message : err);
    return false;
  }
};

// ==================== 公开接口 ====================

/**
 * 执行每日推送
 * 拉取全部数据 → 格式化 → 推送到已配置的渠道
 */
export const sendDailyNotification = async (): Promise<{
  success: boolean;
  results: { wecom: boolean; feishu: boolean };
}> => {
  console.log('[Notify] 开始执行每日推送...');

  try {
    // 1. 拉取全部数据
    const [macro, styleHistory, sectors, stocks] = await Promise.all([
      getMacroData(),
      getStyleHistory(1),
      getSectorData(),
      getStockData(),
    ]);

    const latestStyle = styleHistory[styleHistory.length - 1] || styleHistory[0];

    // 2. 格式化消息
    const report = buildDailyReport(macro, latestStyle, sectors, stocks);
    console.log('[Notify] 日报内容已生成');

    // 3. 并行推送到各渠道
    const [wecomResult, feishuResult] = await Promise.all([
      sendWecom(report),
      sendFeishu(report),
    ]);

    const results = { wecom: wecomResult, feishu: feishuResult };
    const anySuccess = wecomResult || feishuResult;

    console.log(`[Notify] 推送完成 - 企微:${wecomResult ? '✅' : '❌'} 飞书:${feishuResult ? '✅' : '❌'}`);
    return { success: anySuccess, results };
  } catch (err) {
    console.error('[Notify] 推送流程异常:', err instanceof Error ? err.message : err);
    return { success: false, results: { wecom: false, feishu: false } };
  }
};

/**
 * 检查是否有任何推送渠道已配置
 */
export const isNotifyConfigured = (): boolean => {
  return !!(config.webhook.wecomUrl || config.webhook.feishuUrl);
};
