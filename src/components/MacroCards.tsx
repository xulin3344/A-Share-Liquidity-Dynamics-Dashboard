import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Droplets, Flame, AlertTriangle, CheckCircle, Snowflake } from 'lucide-react';
import type { MacroData } from '../types';

interface MacroCardsProps {
  data: MacroData;
}

const MacroCards = ({ data }: MacroCardsProps) => {
  // 外部水泵状态判断
  const getPumpStatus = (yield_: number) => {
    if (yield_ > 4.2) return { status: 'danger', icon: TrendingUp, color: 'text-red-500', label: '抽水' };
    if (yield_ < 4.0) return { status: 'safe', icon: TrendingDown, color: 'text-emerald-500', label: '放水' };
    return { status: 'neutral', icon: TrendingUp, color: 'text-yellow-500', label: '中性' };
  };

  // 内部水管状态判断
  const getPipeStatus = (m1: number, m2: number) => {
    if (m1 < 0) return { status: 'frozen', icon: Snowflake, color: 'text-yellow-500', label: '结冰' };
    if (m1 > m2) return { status: 'flowing', icon: CheckCircle, color: 'text-emerald-500', label: '活水' };
    return { status: 'stagnant', icon: AlertTriangle, color: 'text-yellow-500', label: '停滞' };
  };

  // 大盘成交额状态判断
  const getVolumeStatus = (volume: number) => {
    if (volume < 7000) return { status: 'dry', icon: Droplets, color: 'text-cyan-500', label: '枯水期' };
    if (volume > 9000) return { status: 'abundant', icon: Flame, color: 'text-red-500', label: '丰水期' };
    return { status: 'normal', icon: Droplets, color: 'text-blue-400', label: '正常' };
  };

  const pumpStatus = getPumpStatus(data.usTreasuryYield);
  const pipeStatus = getPipeStatus(data.m1Growth, data.m2Growth);
  const volumeStatus = getVolumeStatus(data.totalMarketVolume);

  const PumpIcon = pumpStatus.icon;
  const PipeIcon = pipeStatus.icon;
  const VolumeIcon = volumeStatus.icon;

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.1, duration: 0.5 }
    })
  };

  const cards = [
    {
      title: '外部水泵',
      subtitle: '美债10年期收益率',
      value: `${data.usTreasuryYield.toFixed(2)}%`,
      status: pumpStatus,
      icon: PumpIcon,
      extra: `美元指数 ${data.dollarIndex.toFixed(2)}`
    },
    {
      title: '内部水管',
      subtitle: 'M1-M2 剪刀差',
      value: `${(data.m1Growth - data.m2Growth).toFixed(2)}%`,
      status: pipeStatus,
      icon: PipeIcon,
      extra: `M1 ${data.m1Growth.toFixed(1)}% / M2 ${data.m2Growth.toFixed(1)}%`
    },
    {
      title: '水池水位',
      subtitle: 'A股总成交额',
      value: `${data.totalMarketVolume.toLocaleString()}亿`,
      status: volumeStatus,
      icon: VolumeIcon,
      extra: `${new Date(data.date).toLocaleDateString('zh-CN')}`
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          custom={index}
          initial="hidden"
          animate="visible"
          variants={cardVariants}
          className="bg-zinc-900 border border-zinc-800 rounded-lg p-5 hover:border-zinc-700 transition-colors"
        >
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-zinc-400 text-sm font-medium">{card.title}</h3>
              <p className="text-zinc-500 text-xs mt-0.5">{card.subtitle}</p>
            </div>
            <card.icon className={`w-5 h-5 ${card.status.color}`} />
          </div>
          
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-mono font-bold ${card.status.color}`}>
              {card.value}
            </span>
            <span className="text-xs text-zinc-500 px-1.5 py-0.5 bg-zinc-800 rounded">
              {card.status.label}
            </span>
          </div>
          
          <p className="text-zinc-500 text-xs mt-2">{card.extra}</p>
        </motion.div>
      ))}
    </div>
  );
};

export default MacroCards;
