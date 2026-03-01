import axios from 'axios';
import { config } from '../config';

// ==================== Tushare API 配置 ====================
const TUSHARE_API = {
  BASE_URL: config.tushare.baseUrl,
  TOKEN: config.tushare.token,
};

// ==================== 频率限制配置 ====================
// 2000 积分账号：每分钟约 500 次，即每秒约 8 次
// 设置 10 秒保护窗口，单次最多请求 50 次
const RATE_LIMIT = {
  WINDOW_MS: 10000,        // 10 秒窗口
  MAX_REQUESTS_PER_WINDOW: 50,  // 每窗口最多 50 次请求
  MIN_INTERVAL_MS: 200,    // 最小请求间隔 200ms
};

// 请求队列和时间戳记录
let requestTimestamps: number[] = [];
let lastRequestTime = 0;

/**
 * 频率限制检查
 * 确保不会超过 Tushare API 的调用限制
 */
const checkRateLimit = async (): Promise<void> => {
  const now = Date.now();

  // 清理 10 秒窗口外的旧记录
  requestTimestamps = requestTimestamps.filter(ts => now - ts < RATE_LIMIT.WINDOW_MS);

  // 如果窗口内请求数已达上限，等待
  if (requestTimestamps.length >= RATE_LIMIT.MAX_REQUESTS_PER_WINDOW) {
    const oldestInWindow = requestTimestamps[0];
    const waitTime = RATE_LIMIT.WINDOW_MS - (now - oldestInWindow) + 100;
    console.log(`[Rate Limit] 达到频率上限，等待 ${waitTime}ms`);
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }

  // 确保最小请求间隔
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < RATE_LIMIT.MIN_INTERVAL_MS) {
    await new Promise(resolve => setTimeout(resolve, RATE_LIMIT.MIN_INTERVAL_MS - timeSinceLastRequest));
  }

  // 记录本次请求时间
  lastRequestTime = Date.now();
  requestTimestamps.push(lastRequestTime);
};

// ==================== 缓存配置 ====================
const CACHE_TTL = 5 * 60 * 1000; // 5 分钟缓存

interface TushareCache<T> {
  data: T | null;
  lastUpdateTime: number;
}

const stockBasicCache: TushareCache<any[]> = { data: null, lastUpdateTime: 0 };
const dailyBasicCache: TushareCache<any[]> = { data: null, lastUpdateTime: 0 };

// ==================== Tushare API 请求 ====================

interface TushareRequest {
  api_name: string;
  token?: string;
  params?: Record<string, any>;
  fields?: string;
}

interface TushareResponse {
  request_id: string;
  code: number;
  msg: string;
  data: {
    fields: string[];
    items: any[][];
  };
}

/**
 * 通用 Tushare API 调用方法（带频率限制）
 */
const callTushareApi = async (
  apiName: string,
  params: Record<string, any> = {},
  fields: string = ''
): Promise<any[]> => {
  if (!TUSHARE_API.TOKEN || TUSHARE_API.TOKEN === 'your_tushare_token_here') {
    console.warn('[Tushare] Token 未配置，跳过 API 调用');
    throw new Error('Tushare Token 未配置');
  }

  // 频率限制检查
  await checkRateLimit();

  console.log(`[Tushare API Request] ${apiName}`, params);

  try {
    const requestBody: TushareRequest = {
      api_name: apiName,
      token: TUSHARE_API.TOKEN,
      params,
      fields,
    };

    const response = await axios.post<TushareResponse>(
      TUSHARE_API.BASE_URL,
      requestBody,
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
      }
    );

    if (response.data.code !== 0) {
      console.error(`[Tushare Error] ${response.data.msg}`);
      throw new Error(response.data.msg);
    }

    // 将数据转换为对象数组
    const { fields: fieldNames, items } = response.data.data;
    const result = items.map((item) => {
      const obj: Record<string, any> = {};
      fieldNames.forEach((field, index) => {
        obj[field] = item[index];
      });
      return obj;
    });

    console.log(`[Tushare Success] ${apiName} 返回 ${result.length} 条数据`);
    return result;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(`[Tushare Network Error] ${error.message}`);
    }
    throw error;
  }
};

// ==================== stock_basic 接口 ====================

/**
 * 获取股票列表
 */
export const getStockBasic = async (
  listStatus: 'L' | 'D' | 'P' = 'L',
  exchange: string = ''
): Promise<any[]> => {
  const now = Date.now();

  // 检查缓存
  if (stockBasicCache.data && (now - stockBasicCache.lastUpdateTime < CACHE_TTL)) {
    console.log('[Cache Hit] 返回缓存的 stock_basic 数据');
    return stockBasicCache.data;
  }

  try {
    const params: Record<string, any> = {
      list_status: listStatus,
    };
    if (exchange) {
      params.exchange = exchange;
    }

    const data = await callTushareApi(
      'stock_basic',
      params,
      'ts_code,symbol,name,area,industry,market,list_date'
    );

    // 更新缓存
    stockBasicCache.data = data;
    stockBasicCache.lastUpdateTime = now;

    return data;
  } catch (error) {
    console.error('[Tushare] stock_basic 获取失败，使用缓存或空数组');
    return stockBasicCache.data || [];
  }
};

// ==================== daily_basic 接口 ====================

/**
 * 获取每日基本面指标
 * 包含：pe(市盈率), pb(市净率), dv_ttm(股息率), turnover_rate(换手率), total_mv(总市值)
 * 
 * @param tradeDate 交易日期 (YYYYMMDD)
 * @param tsCode 股票代码 (可选，不传则获取全市场)
 */
export const getDailyBasic = async (
  tradeDate: string,
  tsCode?: string
): Promise<any[]> => {
  const now = Date.now();

  // 检查缓存（按日期缓存）
  const cacheKey = tradeDate;
  if (dailyBasicCache.data && 
      (now - dailyBasicCache.lastUpdateTime < CACHE_TTL)) {
    console.log(`[Cache Hit] 返回缓存的 daily_basic 数据: ${tradeDate}`);
    return dailyBasicCache.data;
  }

  try {
    const params: Record<string, any> = {
      trade_date: tradeDate,
    };
    if (tsCode) {
      params.ts_code = tsCode;
    }

    // 核心字段：pe, pb, dv_ttm, turnover_rate, total_mv
    const data = await callTushareApi(
      'daily_basic',
      params,
      'ts_code,trade_date,close,pe,pe_ttm,pb,ps,ps_ttm,dv_ttm,turnover_rate,total_mv,circ_mv'
    );

    // 更新缓存
    dailyBasicCache.data = data;
    dailyBasicCache.lastUpdateTime = now;

    return data;
  } catch (error) {
    console.error(`[Tushare] daily_basic 获取失败: ${tradeDate}`);
    return dailyBasicCache.data || [];
  }
};

// ==================== 批量获取日线数据 ====================

/**
 * 批量获取多只股票的日线数据
 * 带频率限制保护
 */
export const getDailyBatch = async (
  tsCodes: string[],
  tradeDate: string = ''
): Promise<Map<string, any>> => {
  const result = new Map<string, any>();

  // 限制并发数量
  const BATCH_SIZE = 10;
  const BATCH_DELAY = 1000; // 每批次间隔 1 秒

  for (let i = 0; i < tsCodes.length; i += BATCH_SIZE) {
    const batch = tsCodes.slice(i, i + BATCH_SIZE);

    const promises = batch.map(async (tsCode) => {
      try {
        const dailyData = await getDaily(tsCode, tradeDate);
        if (dailyData && dailyData.length > 0) {
          result.set(tsCode, dailyData[0]);
        }
      } catch (error) {
        console.warn(`[Tushare] 获取 ${tsCode} 日线失败`);
      }
    });

    await Promise.all(promises);

    // 批次间延迟
    if (i + BATCH_SIZE < tsCodes.length) {
      await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY));
    }
  }

  return result;
};

/**
 * 获取单只股票日线数据
 */
export const getDaily = async (
  tsCode: string,
  startDate: string = '',
  endDate: string = ''
): Promise<any[]> => {
  const params: Record<string, any> = {
    ts_code: tsCode,
  };
  if (startDate) params.start_date = startDate;
  if (endDate) params.end_date = endDate;

  return callTushareApi(
    'daily',
    params,
    'ts_code,trade_date,open,high,low,close,pre_close,change,pct_chg,vol,amount'
  );
};

// ==================== 辅助方法 ====================

/**
 * 获取最近一个交易日的日期（格式：YYYYMMDD）
 */
export const getLatestTradeDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

/**
 * 获取前 N 个交易日的日期
 */
export const getPreviousTradeDate = (days: number = 1): string => {
  const now = new Date();
  now.setDate(now.getDate() - days);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

/**
 * 判断是否配置了 Tushare Token
 */
export const isTushareConfigured = (): boolean => {
  return !!TUSHARE_API.TOKEN && TUSHARE_API.TOKEN !== 'your_tushare_token_here';
};

/**
 * 清除所有缓存
 */
export const clearCache = (): void => {
  stockBasicCache.data = null;
  stockBasicCache.lastUpdateTime = 0;
  dailyBasicCache.data = null;
  dailyBasicCache.lastUpdateTime = 0;
  requestTimestamps = [];
  console.log('[Tushare] 缓存已清除');
};
