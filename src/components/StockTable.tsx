import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Snowflake, Flame, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import type { StockData } from '../types';

interface StockTableProps {
  data: StockData[];
}

type SortField = 'dividendYield' | 'pb' | 'marketCap' | 'turnoverRate';
type SortDirection = 'asc' | 'desc';

const StockTable = ({ data }: StockTableProps) => {
  const [activeTab, setActiveTab] = useState<'ice' | 'fire'>('ice');
  const [sortField, setSortField] = useState<SortField>('dividendYield');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // 过滤和排序数据
  const filteredData = useMemo(() => {
    const filtered = data.filter(stock => stock.pool === activeTab);
    
    return [...filtered].sort((a, b) => {
      let aValue = 0;
      let bValue = 0;
      
      if (activeTab === 'ice') {
        aValue = a.dividendYield || 0;
        bValue = b.dividendYield || 0;
      } else {
        aValue = a.turnoverRate;
        bValue = b.turnoverRate;
      }
      
      if (sortDirection === 'desc') {
        return bValue - aValue;
      }
      return aValue - bValue;
    });
  }, [data, activeTab, sortDirection]);

  // 处理排序
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // 排序图标
  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-zinc-600" />;
    }
    return sortDirection === 'desc' 
      ? <ChevronDown className="w-3.5 h-3.5 text-cyan-400" />
      : <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden"
    >
      {/* 标题和Tabs */}
      <div className="p-5 border-b border-zinc-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-zinc-200 flex items-center gap-2">
            <span className="text-xl">🐟</span>
            捕鱼筛查器
          </h2>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('ice')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'ice'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-transparent'
            }`}
          >
            <Snowflake className="w-4 h-4" />
            冰山池 (防御收息)
            <span className="text-xs opacity-70">
              {data.filter(s => s.pool === 'ice').length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('fire')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'fire'
                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-transparent'
            }`}
          >
            <Flame className="w-4 h-4" />
            火焰池 (进攻弹性)
            <span className="text-xs opacity-70">
              {data.filter(s => s.pool === 'fire').length}
            </span>
          </button>
        </div>
      </div>

      {/* 表格 */}
      <div className="overflow-x-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'ice' ? (
            <motion.table
              key="ice-table"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              <thead>
                <tr className="bg-zinc-800/50">
                  <th className="text-left text-xs font-medium text-zinc-400 px-5 py-3">代码</th>
                  <th className="text-left text-xs font-medium text-zinc-400 px-5 py-3">名称</th>
                  <th 
                    className="text-right text-xs font-medium text-zinc-400 px-5 py-3 cursor-pointer hover:text-cyan-400 transition-colors"
                    onClick={() => handleSort('dividendYield')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      股息率
                      <SortIcon field="dividendYield" />
                    </div>
                  </th>
                  <th 
                    className="text-right text-xs font-medium text-zinc-400 px-5 py-3 cursor-pointer hover:text-cyan-400 transition-colors"
                    onClick={() => handleSort('pb')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      市净率
                      <SortIcon field="pb" />
                    </div>
                  </th>
                  <th 
                    className="text-right text-xs font-medium text-zinc-400 px-5 py-3 cursor-pointer hover:text-cyan-400 transition-colors"
                    onClick={() => handleSort('marketCap')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      总市值
                      <SortIcon field="marketCap" />
                    </div>
                  </th>
                  <th className="text-left text-xs font-medium text-zinc-400 px-5 py-3">板块</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((stock, index) => (
                  <motion.tr
                    key={stock.code}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="border-t border-zinc-800 hover:bg-zinc-800/50 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <span className="font-mono text-sm text-zinc-300">{stock.code}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-sm text-zinc-200">{stock.name}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-mono text-sm text-cyan-400">
                        {(stock.dividendYield || 0).toFixed(2)}%
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-mono text-sm text-zinc-300">
                        {(stock.pb || 0).toFixed(2)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-mono text-sm text-zinc-300">
                        {stock.marketCap.toLocaleString()}亿
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-zinc-500 px-2 py-0.5 bg-zinc-800 rounded">
                        {stock.sector}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </motion.table>
          ) : (
            <motion.table
              key="fire-table"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              <thead>
                <tr className="bg-zinc-800/50">
                  <th className="text-left text-xs font-medium text-zinc-400 px-5 py-3">代码</th>
                  <th className="text-left text-xs font-medium text-zinc-400 px-5 py-3">名称</th>
                  <th className="text-left text-xs font-medium text-zinc-400 px-5 py-3">所属概念</th>
                  <th 
                    className="text-right text-xs font-medium text-zinc-400 px-5 py-3 cursor-pointer hover:text-orange-400 transition-colors"
                    onClick={() => handleSort('turnoverRate')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      换手率
                      <SortIcon field="turnoverRate" />
                    </div>
                  </th>
                  <th 
                    className="text-right text-xs font-medium text-zinc-400 px-5 py-3 cursor-pointer hover:text-orange-400 transition-colors"
                    onClick={() => handleSort('marketCap')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      总市值
                      <SortIcon field="marketCap" />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((stock, index) => (
                  <motion.tr
                    key={stock.code}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="border-t border-zinc-800 hover:bg-zinc-800/50 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <span className="font-mono text-sm text-zinc-300">{stock.code}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-sm text-zinc-200">{stock.name}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-orange-400 px-2 py-0.5 bg-orange-500/10 border border-orange-500/20 rounded">
                        {stock.sector}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-mono text-sm text-orange-400">
                        {stock.turnoverRate.toFixed(2)}%
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-mono text-sm text-zinc-300">
                        {stock.marketCap.toLocaleString()}亿
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </motion.table>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default StockTable;
