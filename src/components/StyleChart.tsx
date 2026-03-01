import { motion } from 'framer-motion';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';
import { Shield, Flame } from 'lucide-react';
import type { StyleData } from '../types';

interface StyleChartProps {
  data: StyleData[];
}

const StyleChart = ({ data }: StyleChartProps) => {
  // 计算最新的Spread
  const latestData = data[data.length - 1];
  const spread = latestData.hs300DividendYield - latestData.cn10yBondYield;
  const isIceZone = spread > 1.0;

  // 格式化日期
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  // 自定义Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-800 border border-zinc-700 rounded-lg p-3 shadow-lg">
          <p className="text-zinc-400 text-xs mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toFixed(2)}%
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-zinc-900 border border-zinc-800 rounded-lg p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-zinc-200 flex items-center gap-2">
          <span className="text-xl">🔥</span>
          冰火温度计
        </h2>
        {isIceZone && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/10 border border-cyan-500/30 rounded-full"
          >
            <Shield className="w-4 h-4 text-cyan-400" />
            <span className="text-cyan-400 text-sm font-medium">冰山防御区间</span>
          </motion.div>
        )}
      </div>

      {/* Spread 指标 */}
      <div className="mb-4 p-3 bg-zinc-800/50 rounded-lg">
        <div className="flex items-center justify-between">
          <span className="text-zinc-400 text-sm">股息率-国债利差 (Spread)</span>
          <span className={`font-mono text-lg font-bold ${isIceZone ? 'text-cyan-400' : 'text-zinc-300'}`}>
            {spread.toFixed(2)}%
          </span>
        </div>
        <div className="mt-2 h-1.5 bg-zinc-700 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(spread * 30, 100)}%` }}
            transition={{ duration: 1, delay: 0.5 }}
            className={`h-full rounded-full ${isIceZone ? 'bg-cyan-500' : 'bg-zinc-500'}`}
          />
        </div>
      </div>

      {/* 冰山吸引力图表 */}
      <div className="mb-6">
        <h3 className="text-sm text-zinc-400 mb-3 flex items-center gap-2">
          <span className="text-cyan-400">🧊</span>
          冰山吸引力 (股息率 vs 国债收益率)
        </h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.slice(-15)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis 
                dataKey="date" 
                tickFormatter={formatDate}
                stroke="#52525b" 
                tick={{ fill: '#71717a', fontSize: 11 }}
              />
              <YAxis 
                stroke="#52525b" 
                tick={{ fill: '#71717a', fontSize: 11 }}
                domain={['auto', 'auto']}
                tickFormatter={(value) => `${value.toFixed(1)}%`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ fontSize: '12px' }}
                formatter={(value) => <span className="text-zinc-400">{value}</span>}
              />
              <ReferenceLine y={0} stroke="#52525b" strokeDasharray="3 3" />
              <Line 
                type="monotone" 
                dataKey="hs300DividendYield" 
                name="沪深300股息率"
                stroke="#22d3ee" 
                strokeWidth={2}
                dot={false}
              />
              <Line 
                type="monotone" 
                dataKey="cn10yBondYield" 
                name="10年期国债收益率"
                stroke="#f97316" 
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 火焰生存度图表 */}
      <div>
        <h3 className="text-sm text-zinc-400 mb-3 flex items-center gap-2">
          <Flame className="w-4 h-4 text-orange-400" />
          火焰生存度 (融资余额)
        </h3>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.slice(-15)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis 
                dataKey="date" 
                tickFormatter={formatDate}
                stroke="#52525b" 
                tick={{ fill: '#71717a', fontSize: 11 }}
              />
              <YAxis 
                stroke="#52525b" 
                tick={{ fill: '#71717a', fontSize: 11 }}
                tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip 
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-zinc-800 border border-zinc-700 rounded-lg p-3 shadow-lg">
                        <p className="text-zinc-400 text-xs mb-1">{label}</p>
                        <p className="text-orange-400 text-sm">
                          融资余额: {payload[0].value?.toLocaleString()}亿
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar 
                dataKey="marginTradingBalance" 
                fill="#f97316" 
                radius={[4, 4, 0, 0]}
                opacity={0.8}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
};

export default StyleChart;
