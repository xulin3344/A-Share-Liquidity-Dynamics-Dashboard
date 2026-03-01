import axios from 'axios';
import type { StockData } from '../types';
import {
  getStockBasic,
  getDailyBasic,
  isTushareConfigured,
  getPreviousTradeDate,
} from './tushareService';

// ==================== 数据源配置 ====================
const AKSHARE_SERVICE = {
  STOCKS: 'http://127.0.0.1:8080/stocks',
};

// ==================== 内存缓存变量 ====================
let cachedStockData: StockData[] | null = null;
let lastUpdateTime: number = 0;

// 缓存有效期（3分钟）
const CACHE_TTL = 3 * 60 * 1000;

// ==================== 公开接口 ====================

/**
 * 获取个股筛查数据
 * 优先级：Tushare > AKShare > Mock
 */
export const getStockData = async (pool?: 'ice' | 'fire' | 'all'): Promise<StockData[]> => {
  const now = Date.now();

  if (cachedStockData && (now - lastUpdateTime < CACHE_TTL)) {
    console.log('[Cache Hit] 返回内存中的个股数据');
    return filterByPool(cachedStockData, pool);
  }

  try {
    // 优先尝试 AKShare Python 服务
    console.log('[Data Source] 使用 AKShare Python 服务获取个股数据');
    const allData = await fetchFromAkshare();
    cachedStockData = allData;
    lastUpdateTime = now;
    return filterByPool(allData, pool);
  } catch (error) {
    console.error('[Cache Error] 个股数据抓取失败，降级使用旧数据或 Mock');
    const fallbackData = cachedStockData || getMockData();
    return filterByPool(fallbackData, pool);
  }
};

/**
 * 根据池类型过滤数据
 */
const filterByPool = (data: StockData[], pool?: 'ice' | 'fire' | 'all'): StockData[] => {
  if (pool === 'ice') {
    return data.filter((stock) => stock.pool === 'ice');
  }
  if (pool === 'fire') {
    return data.filter((stock) => stock.pool === 'fire');
  }
  return data;
};

// ==================== AKShare 数据获取 ====================

/**
 * 从 AKShare Python 服务获取个股数据
 */
const fetchFromAkshare = async (): Promise<StockData[]> => {
  console.log('[API Request] 正在请求 AKShare 个股数据...');

  try {
    const response = await axios.get(AKSHARE_SERVICE.STOCKS, {
      timeout: 60000,
    });

    if (response.data && response.data.code === 200 && response.data.data) {
      console.log('[API Success] 成功获取 AKShare 个股数据');
      return parseStockData(response.data.data);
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
 * 解析个股数据
 */
const parseStockData = (data: any[]): StockData[] => {
  if (!Array.isArray(data)) return [];

  return data.map((item: any) => {
    let pool: 'ice' | 'fire' = 'fire';
    if (item.pool === 'ice' || item.pool === 0) {
      pool = 'ice';
    }

    return {
      code: item.code || item.stock_code || '',
      name: item.name || item.stock_name || '',
      pool,
      dividendYield: item.dividendYield ? Number(item.dividendYield) : undefined,
      pb: item.pb ? Number(item.pb) : undefined,
      marketCap: Number(item.marketCap || item.market_cap || 0),
      turnoverRate: Number(item.turnoverRate || item.turnover_rate || 0),
      sector: item.sector || item.industry || '',
      mainForceNetInflow: Number(item.mainForceNetInflow || 0),
      netInflowRatio: Number(item.netInflowRatio || 0),
    };
  });
};

// ==================== Mock 数据 ====================

const getMockData = (): StockData[] => [
  { code: '601398', name: '工商银行', pool: 'ice', dividendYield: 6.2, pb: 0.52, marketCap: 18500, turnoverRate: 0.15, sector: '银行', mainForceNetInflow: 12500, netInflowRatio: 2.3 },
  { code: '601288', name: '农业银行', pool: 'ice', dividendYield: 5.8, pb: 0.48, marketCap: 14200, turnoverRate: 0.12, sector: '银行', mainForceNetInflow: 8900, netInflowRatio: 1.8 },
  { code: '601939', name: '建设银行', pool: 'ice', dividendYield: 5.5, pb: 0.55, marketCap: 12800, turnoverRate: 0.18, sector: '银行', mainForceNetInflow: 7200, netInflowRatio: 1.5 },
  { code: '600028', name: '中国石化', pool: 'ice', dividendYield: 5.1, pb: 0.72, marketCap: 6800, turnoverRate: 0.28, sector: '石油石化', mainForceNetInflow: 5600, netInflowRatio: 1.2 },
  { code: '600900', name: '长江电力', pool: 'ice', dividendYield: 4.2, pb: 2.85, marketCap: 6200, turnoverRate: 0.25, sector: '电力', mainForceNetInflow: 4800, netInflowRatio: 1.8 },
  { code: '300750', name: '宁德时代', pool: 'fire', marketCap: 8500, turnoverRate: 2.8, sector: '新能源', mainForceNetInflow: 45000, netInflowRatio: 3.5 },
  { code: '002475', name: '立讯精密', pool: 'fire', marketCap: 2800, turnoverRate: 3.2, sector: '消费电子', mainForceNetInflow: 28000, netInflowRatio: 4.2 },
  { code: '300059', name: '东方财富', pool: 'fire', marketCap: 2400, turnoverRate: 4.5, sector: '证券', mainForceNetInflow: 18000, netInflowRatio: 2.8 },
  { code: '002594', name: '比亚迪', pool: 'fire', marketCap: 6800, turnoverRate: 2.5, sector: '新能源', mainForceNetInflow: 35000, netInflowRatio: 3.1 },
  { code: '002371', name: '北方华创', pool: 'fire', marketCap: 2100, turnoverRate: 3.5, sector: '半导体', mainForceNetInflow: 22000, netInflowRatio: 4.5 },
];
