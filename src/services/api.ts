import type { MacroData, StyleData, SectorData, StockData } from '../types';
import {
  generateMacroData,
  generateStyleData,
  generateSectorData,
  generateStockData,
} from './mockData';

// API配置
export const API_CONFIG = {
  // 刷新间隔（毫秒），默认60秒
  REFRESH_INTERVAL: 60000,
  // 是否使用模拟数据（改为 false 以使用后端API）
  USE_MOCK: false,
  // 后端API基础URL
  BASE_URL: 'http://localhost:3001/api/v1',
};

// 后端API响应类型
interface BackendApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

// 前端API响应类型
export interface ApiResponse<T> {
  data: T;
  timestamp: string;
  success: boolean;
  message?: string;
}

// 模拟API延迟
const simulateDelay = (ms: number = 300): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// 通用API请求函数
const apiRequest = async <T>(url: string): Promise<ApiResponse<T>> => {
  try {
    const response = await fetch(url);
    const result: BackendApiResponse<T> = await response.json();
    
    if (result.code === 200) {
      return {
        data: result.data,
        timestamp: result.timestamp,
        success: true,
        message: result.message,
      };
    }
    
    return {
      data: null as T,
      timestamp: result.timestamp,
      success: false,
      message: result.message,
    };
  } catch (error) {
    return {
      data: null as T,
      timestamp: new Date().toISOString(),
      success: false,
      message: error instanceof Error ? error.message : '网络请求失败',
    };
  }
};

// ============ 宏观数据接口 ============
export const fetchMacroData = async (): Promise<ApiResponse<MacroData>> => {
  if (API_CONFIG.USE_MOCK) {
    await simulateDelay();
    const data = generateMacroData();
    return {
      data: data[data.length - 1],
      timestamp: new Date().toISOString(),
      success: true,
    };
  }
  
  return apiRequest<MacroData>(`${API_CONFIG.BASE_URL}/macro`);
};

export const fetchMacroHistory = async (): Promise<ApiResponse<MacroData[]>> => {
  if (API_CONFIG.USE_MOCK) {
    await simulateDelay();
    return {
      data: generateMacroData(),
      timestamp: new Date().toISOString(),
      success: true,
    };
  }
  
  return apiRequest<MacroData[]>(`${API_CONFIG.BASE_URL}/macro/history`);
};

// ============ 风格数据接口 ============
export const fetchStyleHistory = async (): Promise<ApiResponse<StyleData[]>> => {
  if (API_CONFIG.USE_MOCK) {
    await simulateDelay();
    return {
      data: generateStyleData(),
      timestamp: new Date().toISOString(),
      success: true,
    };
  }
  
  return apiRequest<StyleData[]>(`${API_CONFIG.BASE_URL}/style`);
};

// ============ 板块数据接口 ============
export const fetchSectorData = async (): Promise<ApiResponse<SectorData[]>> => {
  if (API_CONFIG.USE_MOCK) {
    await simulateDelay();
    return {
      data: generateSectorData(),
      timestamp: new Date().toISOString(),
      success: true,
    };
  }
  
  return apiRequest<SectorData[]>(`${API_CONFIG.BASE_URL}/sectors`);
};

// ============ 个股数据接口 ============
export const fetchStockData = async (): Promise<ApiResponse<StockData[]>> => {
  if (API_CONFIG.USE_MOCK) {
    await simulateDelay();
    return {
      data: generateStockData(),
      timestamp: new Date().toISOString(),
      success: true,
    };
  }
  
  return apiRequest<StockData[]>(`${API_CONFIG.BASE_URL}/stocks`);
};

// ============ 批量获取所有数据 ============
export const fetchAllData = async (): Promise<{
  macro: MacroData | null;
  style: StyleData[];
  sector: SectorData[];
  stock: StockData[];
  timestamp: string;
}> => {
  const [macroRes, styleRes, sectorRes, stockRes] = await Promise.all([
    fetchMacroData(),
    fetchStyleHistory(),
    fetchSectorData(),
    fetchStockData(),
  ]);

  return {
    macro: macroRes.data,
    style: styleRes.data || [],
    sector: sectorRes.data || [],
    stock: stockRes.data || [],
    timestamp: new Date().toISOString(),
  };
};
