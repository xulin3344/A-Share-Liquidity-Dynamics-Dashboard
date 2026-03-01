import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, RefreshCw, Play, Pause, AlertCircle, Sparkles, Bell } from 'lucide-react';
import MacroCards from './components/MacroCards';
import StyleChart from './components/StyleChart';
import SectorRadar from './components/SectorRadar';
import StockTable from './components/StockTable';
import AIAnalysis from './components/AIAnalysis';
import NotifySettings from './components/NotifySettings';
import { useDataRefresh } from './hooks/useDataRefresh';

function App() {
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [isNotifyOpen, setIsNotifyOpen] = useState(false);
  const {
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
  } = useDataRefresh(true);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-zinc-100">
                  A股流动性全景监控
                </h1>
                <p className="text-xs text-zinc-500">
                  水流动力学量化分析系统
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* AI 分析按钮 */}
              <button
                onClick={() => setIsAIOpen(true)}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700 transition-all shadow-lg shadow-purple-500/20"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI 操盘策略
              </button>

              {/* 推送设置按钮 */}
              <button
                onClick={() => setIsNotifyOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 transition-all"
              >
                <Bell className="w-3.5 h-3.5" />
                推送
              </button>

              {/* 自动刷新控制 */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAutoRefreshEnabled(!autoRefreshEnabled)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    autoRefreshEnabled
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                  }`}
                >
                  {autoRefreshEnabled ? (
                    <Play className="w-3.5 h-3.5" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                  {autoRefreshEnabled ? '自动刷新中' : '已暂停'}
                </button>

                <button
                  onClick={refresh}
                  disabled={isLoading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  刷新
                </button>
              </div>

              {/* 更新时间 */}
              <div className="text-right">
                <p className="text-xs text-zinc-500">数据更新时间</p>
                <p className="text-sm font-mono text-zinc-400">
                  {lastUpdate
                    ? new Date(lastUpdate).toLocaleString('zh-CN')
                    : '--'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      {/* 错误提示 */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4"
          >
            <div className="flex items-center gap-2 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">{error}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 加载状态 */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed top-0 left-0 right-0 h-0.5 bg-zinc-800 z-50"
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              className="h-full w-1/3 bg-gradient-to-r from-transparent via-cyan-500 to-transparent"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {macroData ? (
          <div className="space-y-6">
            {/* 模块1: 宏观水压计 - 顶部全宽 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">🌊</span>
                <h2 className="text-base font-semibold text-zinc-300">宏观水压计</h2>
                <span className="text-xs text-zinc-600">全局流动性监控</span>
              </div>
              <MacroCards data={macroData} />
            </section>

            {/* 模块2 & 3: 冰火温度计 + 电风扇雷达 - 左右布局 */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <StyleChart data={styleData} />
              <SectorRadar data={sectorData} />
            </section>

            {/* 模块4: 捕鱼筛查器 - 底部全宽 */}
            <section>
              <StockTable data={stockData} />
            </section>
          </div>
        ) : (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 text-zinc-600 animate-spin mx-auto mb-4" />
              <p className="text-zinc-500">数据加载中...</p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-600">
            <p>
              基于水流动力学投资框架 · 仅供学习研究使用
            </p>
            <p>
              数据为模拟数据，不构成投资建议
            </p>
          </div>
        </div>
      </footer>

      {/* AI 分析弹窗 */}
      <AIAnalysis
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        macroData={macroData}
        styleData={styleData}
        sectorData={sectorData}
        stockData={stockData}
      />

      {/* 推送设置弹窗 */}
      <NotifySettings
        isOpen={isNotifyOpen}
        onClose={() => setIsNotifyOpen(false)}
      />
    </div>
  );
}

export default App;
