import type { MacroData, StyleData, SectorData, StockData } from '../types';

// 生成过去30天的日期
const generateDates = (days: number): string[] => {
  const dates: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    dates.push(date.toISOString().split('T')[0]);
  }
  return dates;
};

// 宏观水压模拟数据
export const generateMacroData = (): MacroData[] => {
  const dates = generateDates(30);
  return dates.map((date, index) => {
    // 模拟美债收益率在4.0%-4.5%之间波动
    const baseYield = 4.3;
    const yieldVariation = Math.sin(index * 0.2) * 0.15 + (Math.random() - 0.5) * 0.1;
    const usTreasuryYield = Number((baseYield + yieldVariation).toFixed(2));

    // 美元指数在103-106之间波动
    const dollarIndex = Number((104.5 + Math.sin(index * 0.15) * 1.5 + (Math.random() - 0.5) * 0.5).toFixed(2));

    // M1增速 -1% 到 3%
    const m1Growth = Number((1.5 + Math.sin(index * 0.1) * 2 + (Math.random() - 0.5) * 0.5).toFixed(2));

    // M2增速 6% 到 9%
    const m2Growth = Number((7.5 + Math.sin(index * 0.08) * 1.5 + (Math.random() - 0.5) * 0.3).toFixed(2));

    // A股成交额 7000-10000亿
    const totalMarketVolume = Number((8500 + Math.sin(index * 0.25) * 1500 + (Math.random() - 0.5) * 500).toFixed(0));

    return {
      usTreasuryYield,
      dollarIndex,
      m1Growth,
      m2Growth,
      totalMarketVolume,
      date,
    };
  });
};

// 冰火温度计模拟数据
export const generateStyleData = (): StyleData[] => {
  const dates = generateDates(30);
  return dates.map((date, index) => {
    // 沪深300股息率 3.0% - 3.8%
    const hs300DividendYield = Number((3.4 + Math.sin(index * 0.12) * 0.4 + (Math.random() - 0.5) * 0.1).toFixed(2));

    // 中国10年期国债收益率 2.2% - 2.8%
    const cn10yBondYield = Number((2.5 + Math.sin(index * 0.1) * 0.3 + (Math.random() - 0.5) * 0.05).toFixed(2));

    // 融资余额 14000-16000亿
    const marginTradingBalance = Number((15000 + Math.sin(index * 0.18) * 1000 + (Math.random() - 0.5) * 200).toFixed(0));

    return {
      hs300DividendYield,
      cn10yBondYield,
      marginTradingBalance,
      date,
    };
  });
};

// 板块拥挤度模拟数据
export const generateSectorData = (): SectorData[] => {
  const sectors = [
    { name: '半导体', baseRatio: 22, trend: 'up' as const, netInflow: 689.4, volumeWoW: 15.2 },
    { name: '人工智能', baseRatio: 18, trend: 'up' as const, netInflow: 523.8, volumeWoW: 12.5 },
    { name: '新能源', baseRatio: 12, trend: 'down' as const, netInflow: -156.3, volumeWoW: -8.2 },
    { name: '医药生物', baseRatio: 8, trend: 'flat' as const, netInflow: 45.6, volumeWoW: 2.1 },
    { name: '银行', baseRatio: 4, trend: 'up' as const, netInflow: 67.5, volumeWoW: 3.5 },
    { name: '白酒', baseRatio: 6, trend: 'down' as const, netInflow: -89.2, volumeWoW: -5.8 },
    { name: '房地产', baseRatio: 3, trend: 'down' as const, netInflow: -234.5, volumeWoW: -12.3 },
    { name: '军工', baseRatio: 7, trend: 'up' as const, netInflow: 178.9, volumeWoW: 8.6 },
    { name: '有色金属', baseRatio: 5, trend: 'flat' as const, netInflow: 34.2, volumeWoW: 1.5 },
    { name: '电力', baseRatio: 4, trend: 'up' as const, netInflow: 45.2, volumeWoW: 4.2 },
  ];

  return sectors.map((sector) => {
    const variation = (Math.random() - 0.5) * 2;
    const volumeRatio = Number((sector.baseRatio + variation).toFixed(1));
    // 根据比例计算成交额（假设总成交额8500亿）
    const volume = Number((volumeRatio * 85).toFixed(0));

    // 根据资金流向判定板块类型
    let sectorType: 'hot' | 'potential' | 'sunset' | 'crowded' = 'potential';
    if (volumeRatio > 20) {
      sectorType = 'crowded';
    } else if (sector.netInflow < -50) {
      sectorType = 'sunset';
    } else if (sector.netInflow > 100) {
      sectorType = 'hot';
    }

    // 根据资金流向判定政策热度
    let policyHeat: 'high' | 'medium' | 'low' = 'medium';
    if (sector.netInflow > 200) {
      policyHeat = 'high';
    } else if (sector.netInflow < -100) {
      policyHeat = 'low';
    }

    return {
      sectorName: sector.name,
      volume,
      volumeRatio,
      trend: sector.trend,
      netInflow: sector.netInflow,
      volumeWoW: sector.volumeWoW,
      policyHeat,
      sectorType,
    };
  });
};

// 个股筛查模拟数据
export const generateStockData = (): StockData[] => {
  const iceStocks: StockData[] = [
    { code: '601398', name: '工商银行', pool: 'ice', dividendYield: 6.2, pb: 0.52, marketCap: 18500, turnoverRate: 0.15, sector: '银行', mainForceNetInflow: 12500, netInflowRatio: 2.3 },
    { code: '601288', name: '农业银行', pool: 'ice', dividendYield: 5.8, pb: 0.48, marketCap: 14200, turnoverRate: 0.12, sector: '银行', mainForceNetInflow: 8900, netInflowRatio: 1.8 },
    { code: '601939', name: '建设银行', pool: 'ice', dividendYield: 5.5, pb: 0.55, marketCap: 12800, turnoverRate: 0.18, sector: '银行', mainForceNetInflow: 7200, netInflowRatio: 1.5 },
    { code: '601328', name: '交通银行', pool: 'ice', dividendYield: 5.3, pb: 0.45, marketCap: 4200, turnoverRate: 0.22, sector: '银行', mainForceNetInflow: 5600, netInflowRatio: 1.2 },
    { code: '600028', name: '中国石化', pool: 'ice', dividendYield: 5.1, pb: 0.72, marketCap: 6800, turnoverRate: 0.28, sector: '石油石化', mainForceNetInflow: 4800, netInflowRatio: 1.8 },
    { code: '600019', name: '宝钢股份', pool: 'ice', dividendYield: 4.8, pb: 0.68, marketCap: 1350, turnoverRate: 0.35, sector: '钢铁', mainForceNetInflow: 3200, netInflowRatio: 0.8 },
    { code: '601668', name: '中国建筑', pool: 'ice', dividendYield: 4.5, pb: 0.52, marketCap: 1650, turnoverRate: 0.42, sector: '建筑装饰', mainForceNetInflow: 2100, netInflowRatio: 0.5 },
    { code: '600900', name: '长江电力', pool: 'ice', dividendYield: 4.2, pb: 2.85, marketCap: 6200, turnoverRate: 0.25, sector: '电力', mainForceNetInflow: 6500, netInflowRatio: 2.1 },
  ];

  const fireStocks: StockData[] = [
    { code: '300750', name: '宁德时代', pool: 'fire', marketCap: 8500, turnoverRate: 2.8, sector: '新能源', mainForceNetInflow: 45000, netInflowRatio: 3.5 },
    { code: '002475', name: '立讯精密', pool: 'fire', marketCap: 2800, turnoverRate: 3.2, sector: '消费电子', mainForceNetInflow: 28000, netInflowRatio: 4.2 },
    { code: '300059', name: '东方财富', pool: 'fire', marketCap: 2400, turnoverRate: 4.5, sector: '证券', mainForceNetInflow: 18000, netInflowRatio: 2.8 },
    { code: '002415', name: '海康威视', pool: 'fire', marketCap: 3200, turnoverRate: 2.1, sector: '人工智能', mainForceNetInflow: 22000, netInflowRatio: 3.1 },
    { code: '300124', name: '汇川技术', pool: 'fire', marketCap: 1800, turnoverRate: 3.8, sector: '工业自动化', mainForceNetInflow: 15000, netInflowRatio: 4.5 },
    { code: '002594', name: '比亚迪', pool: 'fire', marketCap: 6800, turnoverRate: 2.5, sector: '新能源汽车', mainForceNetInflow: 35000, netInflowRatio: 3.1 },
    { code: '300014', name: '亿纬锂能', pool: 'fire', marketCap: 1200, turnoverRate: 4.2, sector: '锂电池', mainForceNetInflow: 12000, netInflowRatio: 5.2 },
    { code: '002371', name: '北方华创', pool: 'fire', marketCap: 2100, turnoverRate: 3.5, sector: '半导体', mainForceNetInflow: 22000, netInflowRatio: 4.5 },
    { code: '300661', name: '圣邦股份', pool: 'fire', marketCap: 850, turnoverRate: 5.2, sector: '半导体', mainForceNetInflow: 8500, netInflowRatio: 6.2 },
    { code: '688981', name: '中芯国际', pool: 'fire', marketCap: 4800, turnoverRate: 2.8, sector: '半导体', mainForceNetInflow: 28000, netInflowRatio: 3.8 },
  ];

  return [...iceStocks, ...fireStocks];
};

// 导出当前数据
export const getCurrentMacroData = (): MacroData => {
  const data = generateMacroData();
  return data[data.length - 1];
};

export const getMacroHistory = (): MacroData[] => {
  return generateMacroData();
};

export const getStyleHistory = (): StyleData[] => {
  return generateStyleData();
};

export const getSectorData = (): SectorData[] => {
  return generateSectorData();
};

export const getStockData = (): StockData[] => {
  return generateStockData();
};
