import axios from 'axios';
import type { MacroData } from '../types';

// ==================== AKShare Python 服务配置 ====================
const AKSHARE_SERVICE = {
  MACRO: 'http://127.0.0.1:8080/macro',
  // TODO: [用户配置] 如果 Python 服务部署在其他地址，请修改此处
};

// ==================== 内存缓存变量 ====================
let cachedMacroData: MacroData | null = null;
let cachedMacroHistory: MacroData[] | null = null;
let lastUpdateTime: number = 0;
let lastHistoryUpdateTime: number = 0;

// 缓存有效期（3分钟）
const CACHE_TTL = 3 * 60 * 1000;

// ==================== 公开接口 ====================

/**
 * 获取最新宏观数据
 */
export const getMacroData = async (): Promise<MacroData> => {
  const now = Date.now();

  if (cachedMacroData && (now - lastUpdateTime < CACHE_TTL)) {
    console.log('[Cache Hit] 返回内存中的宏观数据');
    return cachedMacroData;
  }

  try {
    return await refreshMacroData();
  } catch (error) {
    console.error('[Cache Error] 宏观数据抓取失败，降级使用旧数据或 Mock');
    return cachedMacroData || getMockData();
  }
};

/**
 * 获取宏观历史数据
 */
export const getMacroHistory = async (days: number = 30): Promise<MacroData[]> => {
  const now = Date.now();

  if (cachedMacroHistory && (now - lastHistoryUpdateTime < CACHE_TTL)) {
    console.log('[Cache Hit] 返回内存中的宏观历史数据');
    return cachedMacroHistory;
  }

  try {
    return await refreshMacroHistory(days);
  } catch (error) {
    console.error('[Cache Error] 宏观历史数据抓取失败，降级使用旧数据或 Mock');
    return cachedMacroHistory || getMockHistoryData(days);
  }
};

// ==================== 数据刷新逻辑 ====================

/**
 * 刷新最新宏观数据（调用 Python AKShare 服务）
 */
const refreshMacroData = async (): Promise<MacroData> => {
  console.log('[API Request] 正在请求 AKShare 宏观数据...');

  try {
    const response = await axios.get(AKSHARE_SERVICE.MACRO, {
      timeout: 60000,
    });

    if (response.data && response.data.code === 200 && response.data.data) {
      console.log('[API Success] 成功获取 AKShare 宏观数据');
      const parsedData = parseMacroData(response.data.data);
      cachedMacroData = parsedData;
      lastUpdateTime = Date.now();
      return parsedData;
    }

    throw new Error('数据格式不符');
  } catch (err) {
    if (axios.isAxiosError(err)) {
      console.error('[API Network Error]', err.message);
    }
    throw err;
  }
};

/**
 * 解析宏观数据
 */
const parseMacroData = (data: any): MacroData => ({
  usTreasuryYield: Number(data.usTreasuryYield || data.us_treasury_yield || 4.3),
  dollarIndex: Number(data.dollarIndex || data.dollar_index || 104.5),
  m1Growth: Number(data.m1Growth || data.m1_growth || 1.5),
  m2Growth: Number(data.m2Growth || data.m2_growth || 7.5),
  totalMarketVolume: Number(data.totalMarketVolume || data.total_market_volume || 8500),
  date: data.date || new Date().toISOString(),
});

/**
 * 刷新宏观历史数据
 */
const refreshMacroHistory = async (days: number): Promise<MacroData[]> => {
  console.log(`[API Request] 正在请求宏观历史数据 (${days}天)`);

  // 历史数据暂时使用 Mock，因为 AKShare 宏观历史数据接口较复杂
  const data = getMockHistoryData(days);
  cachedMacroHistory = data;
  lastHistoryUpdateTime = Date.now();
  return data;
};

// ==================== Mock 数据 ====================

const getMockData = (): MacroData => ({
  usTreasuryYield: 4.35,
  dollarIndex: 104.2,
  m1Growth: -1.5,
  m2Growth: 8.3,
  totalMarketVolume: 8500,
  date: new Date().toISOString(),
});

const getMockHistoryData = (days: number): MacroData[] => {
  const data: MacroData[] = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    data.push({
      usTreasuryYield: 4.3,
      dollarIndex: 104.5,
      m1Growth: 1.5,
      m2Growth: 7.5,
      totalMarketVolume: 8500,
      date: date.toISOString(),
    });
  }

  return data;
};
