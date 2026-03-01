import { useState, useEffect, useCallback, useRef } from 'react';
import type { MacroData, StyleData, SectorData, StockData } from '../types';
import { fetchAllData, API_CONFIG } from '../services/api';

interface UseDataRefreshReturn {
  macroData: MacroData | null;
  styleData: StyleData[];
  sectorData: SectorData[];
  stockData: StockData[];
  isLoading: boolean;
  error: string | null;
  lastUpdate: string | null;
  refresh: () => Promise<void>;
  autoRefreshEnabled: boolean;
  setAutoRefreshEnabled: (enabled: boolean) => void;
  refreshInterval: number;
  setRefreshInterval: (ms: number) => void;
}

export const useDataRefresh = (initialAutoRefresh: boolean = true): UseDataRefreshReturn => {
  // 数据状态
  const [macroData, setMacroData] = useState<MacroData | null>(null);
  const [styleData, setStyleData] = useState<StyleData[]>([]);
  const [sectorData, setSectorData] = useState<SectorData[]>([]);
  const [stockData, setStockData] = useState<StockData[]>([]);
  
  // UI状态
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  
  // 刷新配置
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(initialAutoRefresh);
  const [refreshInterval, setRefreshInterval] = useState(API_CONFIG.REFRESH_INTERVAL);
  
  // 定时器引用
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 获取数据
  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await fetchAllData();
      setMacroData(result.macro);
      setStyleData(result.style);
      setSectorData(result.sector);
      setStockData(result.stock);
      setLastUpdate(result.timestamp);
    } catch (err) {
      setError(err instanceof Error ? err.message : '数据获取失败');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 初始加载
  useEffect(() => {
    refresh();
  }, [refresh]);

  // 自动刷新定时器
  useEffect(() => {
    if (autoRefreshEnabled && refreshInterval > 0) {
      intervalRef.current = setInterval(() => {
        refresh();
      }, refreshInterval);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [autoRefreshEnabled, refreshInterval, refresh]);

  return {
    macroData,
    styleData,
    sectorData,
    stockData,
    isLoading,
    error,
    lastUpdate,
    refresh,
    autoRefreshEnabled,
    setAutoRefreshEnabled,
    refreshInterval,
    setRefreshInterval,
  };
};
