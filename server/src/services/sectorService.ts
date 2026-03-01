import axios from 'axios';
import type { SectorData } from '../types';

// ==================== AKShare Python 服务配置 ====================
const AKSHARE_SERVICE = {
  SECTORS: 'http://127.0.0.1:8080/sectors',
};

// ==================== 内存缓存变量 ====================
let cachedSectorData: SectorData[] | null = null;
let lastUpdateTime: number = 0;

// 缓存有效期（3分钟）
const CACHE_TTL = 3 * 60 * 1000;

// ==================== 公开接口 ====================

/**
 * 获取板块拥挤度数据
 */
export const getSectorData = async (): Promise<SectorData[]> => {
  const now = Date.now();

  if (cachedSectorData && (now - lastUpdateTime < CACHE_TTL)) {
    console.log('[Cache Hit] 返回内存中的板块数据');
    return cachedSectorData;
  }

  try {
    return await refreshSectorData();
  } catch (error) {
    console.error('[Cache Error] 板块数据抓取失败，降级使用旧数据或 Mock');
    return cachedSectorData || getMockData();
  }
};

// ==================== 数据刷新逻辑 ====================

/**
 * 刷新板块数据（调用 Python AKShare 服务）
 */
const refreshSectorData = async (): Promise<SectorData[]> => {
  console.log('[API Request] 正在请求 AKShare 板块数据...');

  try {
    const response = await axios.get(AKSHARE_SERVICE.SECTORS, {
      timeout: 60000,
    });

    if (response.data && response.data.code === 200 && response.data.data) {
      console.log('[API Success] 成功获取 AKShare 板块数据');
      const parsedData = parseSectorData(response.data.data);
      cachedSectorData = parsedData;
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
 * 解析板块数据
 */
const parseSectorData = (data: any[]): SectorData[] => {
  if (!Array.isArray(data)) return [];

  return data.map((item: any) => {
    let trend: 'up' | 'down' | 'flat' = 'flat';
    const trendValue = item.trend || '';
    if (trendValue === 'up' || trendValue === 1) {
      trend = 'up';
    } else if (trendValue === 'down' || trendValue === -1) {
      trend = 'down';
    }

    let policyHeat: 'high' | 'medium' | 'low' = 'low';
    const heatValue = item.policyHeat || '';
    if (heatValue === 'high') {
      policyHeat = 'high';
    } else if (heatValue === 'medium') {
      policyHeat = 'medium';
    }

    let sectorType: 'hot' | 'potential' | 'sunset' | 'crowded' = 'potential';
    const typeValue = item.sectorType || '';
    if (typeValue === 'hot') {
      sectorType = 'hot';
    } else if (typeValue === 'sunset') {
      sectorType = 'sunset';
    } else if (typeValue === 'crowded') {
      sectorType = 'crowded';
    }

    return {
      sectorName: item.sectorName || item.sector_name || item.name || '未知板块',
      volume: Number(item.volume || 0),
      volumeRatio: Number(item.volumeRatio || item.volume_ratio || 0),
      trend,
      netInflow: Number(item.netInflow || 0),
      volumeWoW: Number(item.volumeWoW || 0),
      policyHeat,
      sectorType,
    };
  });
};

// ==================== Mock 数据 ====================

const getMockData = (): SectorData[] => [
  { sectorName: '半导体', volume: 1870, volumeRatio: 22.0, trend: 'up', netInflow: 156.8, volumeWoW: 12.5, policyHeat: 'high', sectorType: 'crowded' },
  { sectorName: '电气设备', volume: 1530, volumeRatio: 18.0, trend: 'up', netInflow: 89.2, volumeWoW: 8.3, policyHeat: 'high', sectorType: 'hot' },
  { sectorName: '软件服务', volume: 1020, volumeRatio: 12.0, trend: 'down', netInflow: -45.6, volumeWoW: -5.2, policyHeat: 'high', sectorType: 'hot' },
  { sectorName: '医药生物', volume: 680, volumeRatio: 8.0, trend: 'flat', netInflow: 23.4, volumeWoW: 2.1, policyHeat: 'medium', sectorType: 'potential' },
  { sectorName: '银行', volume: 340, volumeRatio: 4.0, trend: 'up', netInflow: 67.5, volumeWoW: 1.8, policyHeat: 'medium', sectorType: 'potential' },
  { sectorName: '白酒', volume: 510, volumeRatio: 6.0, trend: 'down', netInflow: -32.1, volumeWoW: -3.5, policyHeat: 'low', sectorType: 'potential' },
  { sectorName: '区域地产', volume: 255, volumeRatio: 3.0, trend: 'down', netInflow: -89.3, volumeWoW: -12.4, policyHeat: 'low', sectorType: 'sunset' },
  { sectorName: '电力', volume: 340, volumeRatio: 4.0, trend: 'up', netInflow: 45.2, volumeWoW: 3.2, policyHeat: 'medium', sectorType: 'potential' },
  { sectorName: '煤炭', volume: 280, volumeRatio: 3.3, trend: 'flat', netInflow: 28.6, volumeWoW: 0.5, policyHeat: 'low', sectorType: 'potential' },
  { sectorName: '建筑工程', volume: 180, volumeRatio: 2.1, trend: 'down', netInflow: -56.7, volumeWoW: -8.9, policyHeat: 'low', sectorType: 'sunset' },
];
