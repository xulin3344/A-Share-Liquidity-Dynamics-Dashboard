import axios from 'axios';
import type { StyleData } from '../types';

// ==================== AKShare Python 服务配置 ====================
const AKSHARE_SERVICE = {
  STYLE: 'http://127.0.0.1:8080/style',
};

// ==================== 内存缓存变量 ====================
let cachedStyleData: StyleData[] | null = null;
let lastUpdateTime: number = 0;

// 缓存有效期（3分钟）
const CACHE_TTL = 3 * 60 * 1000;

// ==================== 公开接口 ====================

/**
 * 获取冰火温度计历史数据
 */
export const getStyleHistory = async (days: number = 30): Promise<StyleData[]> => {
  const now = Date.now();

  if (cachedStyleData && (now - lastUpdateTime < CACHE_TTL)) {
    console.log('[Cache Hit] 返回内存中的风格数据');
    return cachedStyleData;
  }

  try {
    return await refreshStyleData(days);
  } catch (error) {
    console.error('[Cache Error] 风格数据抓取失败，降级使用旧数据或 Mock');
    return cachedStyleData || getMockData(days);
  }
};

/**
 * 获取最新风格数据
 */
export const getLatestStyleData = async (): Promise<StyleData> => {
  const history = await getStyleHistory(1);
  return history[0];
};

// ==================== 数据刷新逻辑 ====================

/**
 * 刷新风格数据（调用 Python AKShare 服务）
 */
const refreshStyleData = async (days: number): Promise<StyleData[]> => {
  console.log('[API Request] 正在请求 AKShare 风格数据...');

  try {
    const response = await axios.get(AKSHARE_SERVICE.STYLE, {
      params: { days },
      timeout: 60000,
    });

    if (response.data && response.data.code === 200 && response.data.data) {
      console.log('[API Success] 成功获取 AKShare 风格数据');
      const parsedData = parseStyleData(response.data.data);
      cachedStyleData = parsedData;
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
 * 解析风格数据
 */
const parseStyleData = (data: any[]): StyleData[] => {
  if (!Array.isArray(data)) return [];

  return data.map((item: any) => ({
    hs300DividendYield: Number(item.hs300DividendYield || item.hs300_dividend_yield || 3.4),
    cn10yBondYield: Number(item.cn10yBondYield || item.cn10y_bond_yield || 2.5),
    marginTradingBalance: Number(item.marginTradingBalance || item.margin_balance || 15000),
    date: item.date || new Date().toISOString(),
  }));
};

// ==================== Mock 数据 ====================

const getMockData = (days: number): StyleData[] => {
  const data: StyleData[] = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    data.push({
      hs300DividendYield: 3.4,
      cn10yBondYield: 2.5,
      marginTradingBalance: 15000,
      date: date.toISOString(),
    });
  }

  return data;
};
