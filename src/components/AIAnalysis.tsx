import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Loader2, AlertCircle, Copy, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface AIAnalysisProps {
  isOpen: boolean;
  onClose: () => void;
  macroData: any;
  styleData: any;
  sectorData: any[];
  stockData: any[];
}

interface AIResponse {
  code: number;
  message: string;
  data: {
    analysis: string;
    timestamp: string;
  };
}

const API_BASE_URL = 'http://localhost:3001/api/v1';

export default function AIAnalysis({
  isOpen,
  onClose,
  macroData,
  styleData,
  sectorData,
  stockData,
}: AIAnalysisProps) {
  const [analysis, setAnalysis] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const generateAnalysis = async () => {
    setIsLoading(true);
    setError('');
    setAnalysis('');

    try {
      const response = await fetch(`${API_BASE_URL}/ai/analysis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          macroData,
          styleData,
          sectorData,
          stockData,
        }),
      });

      const result: AIResponse = await response.json();

      if (result.code === 200 && result.data.analysis) {
        setAnalysis(result.data.analysis);
      } else {
        setError(result.message || 'AI 分析生成失败');
      }
    } catch (err: any) {
      setError(err.message || '网络请求失败，请检查后端服务是否启动');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (analysis) {
      await navigator.clipboard.writeText(analysis);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // 当弹窗打开时自动生成分析
  const handleOpen = () => {
    if (!analysis && !isLoading) {
      generateAnalysis();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* 遮罩层 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* 弹窗 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-4 md:inset-8 lg:inset-16 z-50 flex items-center justify-center"
            onAnimationComplete={handleOpen}
          >
            <div className="w-full h-full max-w-5xl bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
              {/* 头部 */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-zinc-100">
                      AI 智能操盘策略
                    </h2>
                    <p className="text-xs text-zinc-500">
                      基于水流动力学框架的量化分析
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {analysis && (
                    <button
                      onClick={copyToClipboard}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 transition-all"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          已复制
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          复制
                        </>
                      )}
                    </button>
                  )}
                  <button
                    onClick={onClose}
                    className="p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* 内容区域 */}
              <div className="flex-1 overflow-auto p-6">
                {isLoading && (
                  <div className="flex flex-col items-center justify-center h-full">
                    <Loader2 className="w-12 h-12 text-purple-500 animate-spin mb-4" />
                    <p className="text-zinc-400 text-sm">AI 正在分析市场数据...</p>
                    <p className="text-zinc-600 text-xs mt-2">预计需要 10-30 秒</p>
                  </div>
                )}

                {error && (
                  <div className="flex flex-col items-center justify-center h-full">
                    <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                    <p className="text-red-400 text-sm mb-4">{error}</p>
                    <button
                      onClick={generateAnalysis}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-all"
                    >
                      重新生成
                    </button>
                  </div>
                )}

                {!isLoading && !error && !analysis && (
                  <div className="flex flex-col items-center justify-center h-full">
                    <Sparkles className="w-12 h-12 text-zinc-600 mb-4" />
                    <p className="text-zinc-500 text-sm">点击下方按钮生成 AI 分析报告</p>
                    <button
                      onClick={generateAnalysis}
                      className="mt-4 px-6 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg text-sm font-medium hover:from-purple-700 hover:to-pink-700 transition-all"
                    >
                      生成今日策略
                    </button>
                  </div>
                )}

                {analysis && !isLoading && (
                  <div className="prose prose-invert prose-zinc max-w-none">
                    <ReactMarkdown
                      components={{
                        h3: ({ children }) => (
                          <h3 className="text-lg font-bold text-zinc-100 mt-6 mb-3 flex items-center gap-2">
                            {children}
                          </h3>
                        ),
                        h4: ({ children }) => (
                          <h4 className="text-base font-semibold text-zinc-200 mt-4 mb-2">
                            {children}
                          </h4>
                        ),
                        p: ({ children }) => (
                          <p className="text-zinc-300 leading-relaxed mb-3">
                            {children}
                          </p>
                        ),
                        ul: ({ children }) => (
                          <ul className="list-disc list-inside text-zinc-300 space-y-1 mb-4">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="list-decimal list-inside text-zinc-300 space-y-2 mb-4">
                            {children}
                          </ol>
                        ),
                        li: ({ children }) => (
                          <li className="text-zinc-300">{children}</li>
                        ),
                        strong: ({ children }) => (
                          <strong className="text-zinc-100 font-semibold">
                            {children}
                          </strong>
                        ),
                        hr: () => (
                          <hr className="border-zinc-700 my-6" />
                        ),
                        code: ({ className, children }) => {
                          const isInline = !className;
                          return isInline ? (
                            <code className="bg-zinc-800 text-cyan-400 px-1.5 py-0.5 rounded text-sm">
                              {children}
                            </code>
                          ) : (
                            <code className="block bg-zinc-800 p-4 rounded-lg text-sm overflow-x-auto">
                              {children}
                            </code>
                          );
                        },
                      }}
                    >
                      {analysis}
                    </ReactMarkdown>
                  </div>
                )}
              </div>

              {/* 底部 */}
              {analysis && !isLoading && (
                <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-between">
                  <p className="text-xs text-zinc-600">
                    仅供学习研究使用，不构成投资建议
                  </p>
                  <button
                    onClick={generateAnalysis}
                    className="flex items-center gap-2 px-4 py-2 bg-zinc-800 text-zinc-300 rounded-lg text-sm font-medium hover:bg-zinc-700 transition-all border border-zinc-700"
                  >
                    <Sparkles className="w-4 h-4" />
                    重新生成
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
