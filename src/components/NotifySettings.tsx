import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bell, Send, Check, AlertCircle, Loader2 } from 'lucide-react';

interface NotifySettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NotifyConfig {
  wecomConfigured: boolean;
  feishuConfigured: boolean;
  anyConfigured: boolean;
}

const API_BASE_URL = 'http://localhost:3001/api/v1';

export default function NotifySettings({ isOpen, onClose }: NotifySettingsProps) {
  const [config, setConfig] = useState<NotifyConfig | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 获取推送配置
  useEffect(() => {
    if (isOpen) {
      fetchConfig();
    }
  }, [isOpen]);

  const fetchConfig = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/notify/config`);
      const result = await response.json();
      if (result.code === 200) {
        setConfig(result.data);
      }
    } catch (err) {
      console.error('获取推送配置失败:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendNotification = async () => {
    setIsSending(true);
    setMessage(null);

    try {
      const response = await fetch(`${API_BASE_URL}/notify/trigger`, {
        method: 'POST',
      });
      const result = await response.json();

      if (result.code === 200) {
        setMessage({ type: 'success', text: '日报推送成功！' });
      } else {
        setMessage({ type: 'error', text: result.message || '推送失败' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || '网络请求失败' });
    } finally {
      setIsSending(false);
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
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md"
          >
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl overflow-hidden">
              {/* 头部 */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-zinc-100">推送设置</h2>
                    <p className="text-xs text-zinc-500">企业微信 / 飞书日报推送</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 内容 */}
              <div className="p-6 space-y-6">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 text-zinc-500 animate-spin" />
                  </div>
                ) : (
                  <>
                    {/* 配置状态 */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-medium text-zinc-300">推送渠道状态</h3>

                      <div className="grid grid-cols-2 gap-4">
                        {/* 企业微信 */}
                        <div className={`p-4 rounded-xl border ${
                          config?.wecomConfigured
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-zinc-800/50 border-zinc-700'
                        }`}>
                          <div className="flex items-center gap-2 mb-2">
                            {config?.wecomConfigured ? (
                              <Check className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-zinc-500" />
                            )}
                            <span className="text-sm font-medium text-zinc-200">企业微信</span>
                          </div>
                          <p className="text-xs text-zinc-500">
                            {config?.wecomConfigured ? '已配置' : '未配置'}
                          </p>
                        </div>

                        {/* 飞书 */}
                        <div className={`p-4 rounded-xl border ${
                          config?.feishuConfigured
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-zinc-800/50 border-zinc-700'
                        }`}>
                          <div className="flex items-center gap-2 mb-2">
                            {config?.feishuConfigured ? (
                              <Check className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-zinc-500" />
                            )}
                            <span className="text-sm font-medium text-zinc-200">飞书</span>
                          </div>
                          <p className="text-xs text-zinc-500">
                            {config?.feishuConfigured ? '已配置' : '未配置'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 配置说明 */}
                    <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700">
                      <h4 className="text-sm font-medium text-zinc-300 mb-2">配置方法</h4>
                      <p className="text-xs text-zinc-500 leading-relaxed">
                        在后端 <code className="px-1 py-0.5 bg-zinc-700 rounded text-cyan-400">.env</code> 文件中配置：
                      </p>
                      <pre className="mt-2 p-3 bg-zinc-900 rounded-lg text-xs text-zinc-400 overflow-x-auto">
{`WECOM_WEBHOOK_URL=https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxx
FEISHU_WEBHOOK_URL=https://open.feishu.cn/open-apis/bot/v2/hook/xxx`}
                      </pre>
                    </div>

                    {/* 消息提示 */}
                    {message && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex items-center gap-2 px-4 py-3 rounded-lg ${
                          message.type === 'success'
                            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                            : 'bg-red-500/10 border border-red-500/30 text-red-400'
                        }`}
                      >
                        {message.type === 'success' ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <AlertCircle className="w-4 h-4" />
                        )}
                        <span className="text-sm">{message.text}</span>
                      </motion.div>
                    )}

                    {/* 手动推送按钮 */}
                    <button
                      onClick={handleSendNotification}
                      disabled={!config?.anyConfigured || isSending}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:from-blue-700 hover:to-cyan-700"
                    >
                      {isSending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {isSending ? '推送中...' : '立即推送日报'}
                    </button>

                    {!config?.anyConfigured && (
                      <p className="text-xs text-center text-zinc-500">
                        请先配置至少一个推送渠道
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* 底部 */}
              <div className="px-6 py-4 border-t border-zinc-800">
                <p className="text-xs text-center text-zinc-600">
                  定时推送：每个交易日 15:35 自动推送
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
