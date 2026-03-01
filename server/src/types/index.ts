// 宏观水压数据
export interface MacroData {
  usTreasuryYield: number; // 美债10年期收益率 (%)
  dollarIndex: number; // 美元指数
  m1Growth: number; // M1同比增速 (%)
  m2Growth: number; // M2同比增速 (%)
  totalMarketVolume: number; // A股总成交额 (亿元)
  date: string;
}

// 冰火温度计数据 (风格数据)
export interface StyleData {
  hs300DividendYield: number; // 沪深300股息率 (%)
  cn10yBondYield: number; // 中国10年期国债收益率 (%)
  marginTradingBalance: number; // 融资余额 (亿元)
  date: string;
}

// 板块拥挤度数据
export interface SectorData {
  sectorName: string;
  volume: number; // 板块成交额 (亿元)
  volumeRatio: number; // 占全市场总成交额比例 (%)
  trend: 'up' | 'down' | 'flat';
  // 新增：代表资金动态的字段
  netInflow: number; // 主力资金净流入 (亿元)，正数为流入，负数为流出
  volumeWoW: number; // 成交额环比增速 (%)，与上一交易日比较
  policyHeat: 'high' | 'medium' | 'low'; // 政策热度标签
  sectorType: 'hot' | 'potential' | 'sunset' | 'crowded'; // 板块类型：主线热点/潜伏期/夕阳产业/极度拥挤
}

// 个股筛查数据
export interface StockData {
  code: string;
  name: string;
  pool: 'ice' | 'fire'; // 冰山池(高股息) 或 火焰池(科技成长)
  dividendYield?: number; // 股息率 (冰山池专属)
  pb?: number; // 市净率 (冰山池专属)
  marketCap: number; // 总市值 (亿元)
  turnoverRate: number; // 换手率 (%)
  sector: string;
  // 新增：代表个股资金动态的字段
  mainForceNetInflow: number; // 个股主力净流入 (万元)
  netInflowRatio: number; // 净流入占成交额比例 (%)
}

// 统一的 API 响应格式
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}
