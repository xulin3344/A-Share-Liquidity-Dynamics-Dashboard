import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react';
import type { SectorData } from '../types';

interface SectorRadarProps {
  data: SectorData[];
}

const SectorRadar = ({ data }: SectorRadarProps) => {
  // 获取拥挤度状态
  const getCrowdednessStatus = (ratio: number) => {
    if (ratio < 5) {
      return { 
        label: '潜伏期', 
        color: 'bg-emerald-500', 
        textColor: 'text-emerald-400',
        bgColor: 'bg-emerald-500/10',
        borderColor: 'border-emerald-500/30'
      };
    }
    if (ratio <= 15) {
      return { 
        label: '主升浪', 
        color: 'bg-yellow-500', 
        textColor: 'text-yellow-400',
        bgColor: 'bg-yellow-500/10',
        borderColor: 'border-yellow-500/30'
      };
    }
    if (ratio <= 20) {
      return { 
        label: '拥挤', 
        color: 'bg-orange-500', 
        textColor: 'text-orange-400',
        bgColor: 'bg-orange-500/10',
        borderColor: 'border-orange-500/30'
      };
    }
    return { 
      label: '极度拥挤', 
      color: 'bg-red-500', 
      textColor: 'text-red-400',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/30',
      alert: true
    };
  };

  // 获取趋势图标
  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />;
      case 'down':
        return <TrendingDown className="w-3.5 h-3.5 text-red-400" />;
      default:
        return <Minus className="w-3.5 h-3.5 text-zinc-400" />;
    }
  };

  // 按成交额占比排序
  const sortedData = [...data].sort((a, b) => b.volumeRatio - a.volumeRatio);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-zinc-900 border border-zinc-800 rounded-lg p-5"
    >
      <h2 className="text-lg font-semibold text-zinc-200 flex items-center gap-2 mb-4">
        <span className="text-xl">🌪️</span>
        电风扇雷达
        <span className="text-xs text-zinc-500 font-normal ml-2">板块拥挤度监控</span>
      </h2>

      <div className="space-y-3">
        {sortedData.map((sector, index) => {
          const status = getCrowdednessStatus(sector.volumeRatio);
          
          return (
            <motion.div
              key={sector.sectorName}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`p-3 rounded-lg border ${status.bgColor} ${status.borderColor}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-200 font-medium text-sm">{sector.sectorName}</span>
                  {getTrendIcon(sector.trend)}
                  {status.alert && (
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    >
                      <AlertTriangle className="w-4 h-4 text-red-400" />
                    </motion.div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded ${status.bgColor} ${status.textColor}`}>
                    {status.label}
                  </span>
                  <span className="font-mono text-sm text-zinc-300">
                    {sector.volumeRatio.toFixed(1)}%
                  </span>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(sector.volumeRatio * 4, 100)}%` }}
                    transition={{ duration: 0.8, delay: index * 0.05 + 0.2 }}
                    className={`h-full rounded-full ${status.color} ${status.alert ? 'animate-pulse' : ''}`}
                  />
                </div>
                <span className="text-xs text-zinc-500 w-16 text-right">
                  {sector.volume}亿
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 图例说明 */}
      <div className="mt-4 pt-4 border-t border-zinc-800">
        <div className="flex flex-wrap gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="text-zinc-500">潜伏期 (&lt;5%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
            <span className="text-zinc-500">主升浪 (5-15%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            <span className="text-zinc-500">拥挤 (15-20%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <span className="text-zinc-500">极度拥挤 (&gt;20%)</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default SectorRadar;
