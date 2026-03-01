# A股流动性动态监控面板

基于"水流动力学"理念的 A 股量化分析 Dashboard，实时追踪资金流向，AI 智能推荐投资策略。

## 核心特性

- **真实数据驱动**：接入 AKShare + Tushare 双数据源，资金流向、宏观指标均为实时数据
- **AI 四步法推导**：读水压→看温度→扫雷达→捞大鱼，严格过滤"死水股"
- **活水板块筛选**：自动剔除夕阳产业和拥挤板块，锁定资金关注领域
- **日报自动推送**：支持企业微信/飞书 Webhook 推送

## 功能模块

| 模块 | 核心指标 | 数据源 | 数据质量 |
|------|----------|--------|----------|
| **宏观水压** | M1/M2增速、美债收益率、美元指数 | AKShare | 95% 真实 |
| **冰火温度计** | 沪深300股息率、融资余额、利差 | AKShare | 100% 真实 |
| **板块雷达** | 30行业资金净流入、成交占比、板块类型 | AKShare + Tushare | 85% 真实 |
| **捕鱼筛查器** | 冰山池(高股息)/火焰池(高成长)个股 | Tushare | 70% 真实 |

## AI 推荐逻辑

```
┌─────────────────────────────────────────────────────────────┐
│                    四步法推导流程                            │
├─────────────────────────────────────────────────────────────┤
│  铁律一：读水压 → 定仓位                                     │
│  ├─ 美债 > 4.2% 且 M1 < 0 → 减量熊市，仓位 < 30%            │
│  └─ 美债 < 4.0% 且 M1 > M2 → 增量牛市，仓位 > 80%           │
│                                                             │
│  铁律二：看温度 → 定风格                                     │
│  ├─ 利差 > 1.0% → 冰山防御模式                              │
│  └─ 成交额 > 9000亿 + 融资上升 → 火焰进攻模式               │
│                                                             │
│  铁律三：扫雷达 → 定板块 【核心过滤门】                      │
│  ├─ ☠️ 剔除死水：房地产、水泥、钢铁等夕阳产业               │
│  ├─ 🚨 剔除拥挤：成交占比 > 20% 的过热板块                  │
│  └─ 🌊 锁定活水：资金净流入 > 0 的潜力板块                  │
│                                                             │
│  铁律四：捞大鱼 → 定个股                                     │
│  ├─ 🛡️ 活冰山：股息率 > 5%、PB < 1.2、有资金流入           │
│  └─ 🔥 活火焰：换手率 5%-15%、有资金关注                    │
└─────────────────────────────────────────────────────────────┘
```

## 技术架构

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   前端应用    │────▶│  Node.js     │────▶│  Python      │
│  React + TS  │     │  后端服务     │     │  数据服务     │
│  TailwindCSS │     │  Express     │     │  FastAPI     │
│  Recharts    │     │  AI 分析      │     │  AKShare     │
│  :5173       │     │  :3001       │     │  :8080       │
└──────────────┘     └──────────────┘     └──────────────┘
                            │                     │
                            │              ┌──────┴──────┐
                            │              ▼             ▼
                            │       ┌──────────┐  ┌──────────┐
                            │       │ Tushare  │  │ 本地缓存  │
                            │       │ 5000+股票 │  │ Parquet  │
                            │       └──────────┘  └──────────┘
                            │
                            ▼
                     ┌──────────────┐
                     │  DeepSeek    │
                     │  AI 服务     │
                     └──────────────┘
```

## 项目结构

```
├── src/                          # React 前端
│   ├── components/               # UI 组件
│   │   ├── MacroCards.tsx        # 宏观水压
│   │   ├── StyleChart.tsx        # 冰火温度计
│   │   ├── SectorRadar.tsx       # 板块雷达
│   │   └── StockTable.tsx        # 捕鱼筛查器
│   └── types/index.ts            # 类型定义
│
├── server/                       # Express 后端
│   └── src/
│       ├── services/
│       │   ├── aiService.ts      # AI 分析服务
│       │   ├── sectorService.ts  # 板块数据
│       │   └── stockService.ts   # 个股数据
│       └── types/index.ts        # 类型定义
│
└── akshare-service/              # Python 数据服务
    ├── main.py                   # FastAPI + 数据接口
    └── requirements.txt          # Python 依赖
```

## 快速开始

### 环境要求

- Node.js >= 18
- Python >= 3.10
- Tushare Pro Token（[免费注册](https://tushare.pro/register?reg=7)）

### 安装步骤

```bash
# 1. 安装前端依赖
npm install

# 2. 安装后端依赖
cd server && npm install

# 3. 安装 Python 依赖
cd ../akshare-service && pip install -r requirements.txt
```

### 配置环境变量

创建 `server/.env`：

```env
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

# Tushare Token（必填）
TUSHARE_TOKEN=your_token_here

# AI 服务（选填）
DEEPSEEK_API_KEY=your_api_key

# 推送 Webhook（选填）
WECOM_WEBHOOK_URL=
FEISHU_WEBHOOK_URL=
```

### 启动服务

```bash
# 终端 1 - Python 数据服务
cd akshare-service && python main.py
# → http://localhost:8080

# 终端 2 - Node.js 后端
cd server && npm run dev
# → http://localhost:3001

# 终端 3 - React 前端
npm run dev
# → http://localhost:5173
```

访问 http://localhost:5173 查看面板。

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/macro` | 宏观水压数据 |
| GET | `/api/v1/style` | 冰火温度计数据 |
| GET | `/api/v1/sectors` | 板块拥挤度数据 |
| GET | `/api/v1/stocks?pool=ice\|fire` | 个股筛查数据 |
| GET | `/api/v1/ai/analyze` | AI 智能分析 |
| POST | `/api/v1/notify/daily` | 手动触发日报推送 |
| GET | `/health` | 健康检查 |

Python 服务 Swagger 文档：http://localhost:8080/docs

## 数据缓存策略

| 数据类型 | 缓存方式 | 更新频率 |
|----------|----------|----------|
| 5000+ 股票基础数据 | 本地 Parquet 文件 | 每日一次 |
| 宏观/风格指标 | 无缓存，实时调用 | 每次请求 |
| 资金流向数据 | 内存缓存 | 3 分钟 |

## 推送配置

### 企业微信

1. 群设置 → 群机器人 → 添加机器人
2. 复制 Webhook 地址到 `.env`：
   ```env
   WECOM_WEBHOOK_URL=https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxx
   ```

### 飞书

1. 群设置 → 群机器人 → 添加自定义机器人
2. 复制 Webhook 地址到 `.env`：
   ```env
   FEISHU_WEBHOOK_URL=https://open.feishu.cn/open-apis/bot/v2/hook/xxx
   ```

配置后，每个交易日 15:35 自动推送日报。

## 核心算法说明

### 板块类型判定

```python
if volumeRatio > 20:           # 成交占比超 20%
    sectorType = 'crowded'      # 极度拥挤 → 清仓
elif netInflow < -50:          # 资金大幅流出
    sectorType = 'sunset'       # 夕阳产业 → 禁止选股
elif netInflow > 20:           # 资金大幅流入
    sectorType = 'hot'          # 主升浪 → 右侧跟随
else:
    sectorType = 'potential'    # 潜伏期 → 左侧布局
```

### 个股筛选条件

**冰山池（活冰山）**：
- PB < 1.2 且 股息率 > 5%
- 主力资金净流入 > 0
- 排除房地产、建筑工程等死冰山板块

**火焰池（活火焰）**：
- 换手率 3%-15%
- 主力资金净流入 > 0
- 所属板块为活水板块

## License

MIT
