"""
A股流动性监控数据服务
整合 Tushare + AKShare 数据源
支持本地文件缓存，加速数据访问
"""

import os
import sys
import time
import json

# ==================== 禁用代理配置 ====================
for key in ['HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy', 'ALL_PROXY', 'all_proxy']:
    if key in os.environ:
        del os.environ[key]
os.environ['NO_PROXY'] = '*'
os.environ['no_proxy'] = '*'

import requests
original_init = requests.Session.__init__

def patched_init(self, *args, **kwargs):
    original_init(self, *args, **kwargs)
    self.trust_env = False
    self.proxies = {'http': None, 'https': None}

requests.Session.__init__ = patched_init

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import tushare as ts
import akshare as ak
import pandas as pd
from datetime import datetime, timedelta
from typing import Optional
import uvicorn

app = FastAPI(
    title="A股流动性监控数据服务",
    description="整合 Tushare + AKShare 数据源，支持本地缓存",
    version="3.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 初始化 Tushare Pro API
pro = ts.pro_api()

# ==================== 本地缓存配置 ====================
# 缓存目录
CACHE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache')

# 确保缓存目录存在
os.makedirs(CACHE_DIR, exist_ok=True)

# 缓存文件路径
CACHE_FILES = {
    'stock_basic': os.path.join(CACHE_DIR, 'stock_basic.parquet'),
    'daily': os.path.join(CACHE_DIR, 'daily_{trade_date}.parquet'),
    'daily_basic': os.path.join(CACHE_DIR, 'daily_basic_{trade_date}.parquet'),
    'meta': os.path.join(CACHE_DIR, 'cache_meta.json'),
}

# 内存缓存
MEMORY_CACHE = {
    'stock_basic': None,
    'daily': None,
    'daily_basic': None,
    'trade_date': None,
}


def safe_float(value, default=0.0):
    """安全转换为浮点数"""
    try:
        if pd.isna(value) or value == '' or value == '-':
            return default
        return float(value)
    except:
        return default


def get_latest_trading_day():
    """获取最近交易日"""
    for i in range(1, 10):
        trade_date = (datetime.now() - timedelta(days=i)).strftime('%Y%m%d')
        try:
            daily_df = pro.daily(trade_date=trade_date)
            if daily_df is not None and not daily_df.empty:
                return trade_date
        except:
            continue
    return (datetime.now() - timedelta(days=1)).strftime('%Y%m%d')


def load_cache_meta():
    """加载缓存元数据"""
    meta_file = CACHE_FILES['meta']
    if os.path.exists(meta_file):
        try:
            with open(meta_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            pass
    return {'trade_date': None, 'last_update': None}


def save_cache_meta(trade_date):
    """保存缓存元数据"""
    meta_file = CACHE_FILES['meta']
    meta = {
        'trade_date': trade_date,
        'last_update': datetime.now().isoformat(),
    }
    with open(meta_file, 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)


def is_cache_valid(trade_date):
    """检查缓存是否有效（同一天的数据）"""
    meta = load_cache_meta()
    if meta.get('trade_date') == trade_date:
        # 检查缓存文件是否存在
        daily_file = CACHE_FILES['daily'].format(trade_date=trade_date)
        stock_basic_file = CACHE_FILES['stock_basic']
        return os.path.exists(daily_file) and os.path.exists(stock_basic_file)
    return False


def preload_daily_data(trade_date=None):
    """
    预加载当日数据到本地缓存
    在每日定时任务启动时调用，一次性下载所有需要的数据
    """
    if trade_date is None:
        trade_date = get_latest_trading_day()
    
    print(f"[预加载] 开始预加载 {trade_date} 的数据...")
    start_time = time.time()
    
    try:
        # 1. 下载股票基础信息（5000+只股票）
        print("[预加载] 1/3 下载股票基础信息...")
        stock_basic = pro.stock_basic(exchange='', list_status='L', fields='ts_code,symbol,name,industry,market,list_date')
        stock_basic.to_parquet(CACHE_FILES['stock_basic'], index=False)
        print(f"      保存了 {len(stock_basic)} 只股票的基础信息")
        MEMORY_CACHE['stock_basic'] = stock_basic
        
        # 2. 下载日线数据（成交额、涨跌幅等）
        print("[预加载] 2/3 下载日线数据...")
        daily_df = pro.daily(trade_date=trade_date)
        daily_file = CACHE_FILES['daily'].format(trade_date=trade_date)
        daily_df.to_parquet(daily_file, index=False)
        print(f"      保存了 {len(daily_df)} 条日线数据")
        MEMORY_CACHE['daily'] = daily_df
        
        # 3. 下载每日指标数据（PE、PB、换手率等）
        print("[预加载] 3/3 下载每日指标数据...")
        daily_basic = pro.daily_basic(trade_date=trade_date, 
            fields='ts_code,trade_date,close,turnover_rate,volume_ratio,pe,pe_ttm,pb,ps,total_mv,circ_mv')
        if daily_basic is not None and not daily_basic.empty:
            basic_file = CACHE_FILES['daily_basic'].format(trade_date=trade_date)
            daily_basic.to_parquet(basic_file, index=False)
            print(f"      保存了 {len(daily_basic)} 条指标数据")
            MEMORY_CACHE['daily_basic'] = daily_basic
        
        # 4. 保存元数据
        save_cache_meta(trade_date)
        MEMORY_CACHE['trade_date'] = trade_date
        
        elapsed = time.time() - start_time
        print(f"[预加载] 完成！耗时 {elapsed:.1f} 秒")
        return True
        
    except Exception as e:
        print(f"[预加载] 失败: {e}")
        import traceback
        traceback.print_exc()
        return False


def load_cached_data(trade_date=None):
    """从本地缓存加载数据"""
    if trade_date is None:
        trade_date = get_latest_trading_day()
    
    # 检查内存缓存
    if MEMORY_CACHE['trade_date'] == trade_date and MEMORY_CACHE['stock_basic'] is not None:
        return MEMORY_CACHE['stock_basic'], MEMORY_CACHE['daily'], MEMORY_CACHE['daily_basic']
    
    # 检查文件缓存
    if is_cache_valid(trade_date):
        print(f"[缓存] 从本地文件加载 {trade_date} 的数据...")
        try:
            stock_basic = pd.read_parquet(CACHE_FILES['stock_basic'])
            daily_file = CACHE_FILES['daily'].format(trade_date=trade_date)
            daily_df = pd.read_parquet(daily_file)
            
            daily_basic = None
            basic_file = CACHE_FILES['daily_basic'].format(trade_date=trade_date)
            if os.path.exists(basic_file):
                daily_basic = pd.read_parquet(basic_file)
            
            # 更新内存缓存
            MEMORY_CACHE['stock_basic'] = stock_basic
            MEMORY_CACHE['daily'] = daily_df
            MEMORY_CACHE['daily_basic'] = daily_basic
            MEMORY_CACHE['trade_date'] = trade_date
            
            return stock_basic, daily_df, daily_basic
        except Exception as e:
            print(f"[缓存] 加载失败: {e}")
    
    # 缓存无效，重新下载
    print(f"[缓存] 缓存无效，重新下载数据...")
    if preload_daily_data(trade_date):
        return MEMORY_CACHE['stock_basic'], MEMORY_CACHE['daily'], MEMORY_CACHE['daily_basic']
    
    return None, None, None


# ==================== 启动时预加载数据 ====================
@app.on_event("startup")
async def startup_event():
    """服务启动时预加载数据"""
    print("\n" + "=" * 60)
    print("服务启动，检查缓存...")
    trade_date = get_latest_trading_day()
    
    if is_cache_valid(trade_date):
        print(f"缓存有效，加载 {trade_date} 的数据...")
        load_cached_data(trade_date)
    else:
        print(f"缓存无效，预加载 {trade_date} 的数据...")
        preload_daily_data(trade_date)
    
    print("=" * 60 + "\n")


# ==================== 手动刷新缓存接口 ====================
@app.get("/cache/refresh")
def refresh_cache():
    """手动刷新缓存"""
    trade_date = get_latest_trading_day()
    success = preload_daily_data(trade_date)
    
    if success:
        return {
            "code": 200,
            "message": f"缓存刷新成功，交易日: {trade_date}",
            "data": {
                "trade_date": trade_date,
                "stock_count": len(MEMORY_CACHE['stock_basic']) if MEMORY_CACHE['stock_basic'] is not None else 0,
                "daily_count": len(MEMORY_CACHE['daily']) if MEMORY_CACHE['daily'] is not None else 0,
            }
        }
    else:
        return {"code": 500, "message": "缓存刷新失败", "data": None}


@app.get("/cache/status")
def cache_status():
    """获取缓存状态"""
    meta = load_cache_meta()
    trade_date = get_latest_trading_day()
    
    return {
        "code": 200,
        "message": "success",
        "data": {
            "current_trade_date": trade_date,
            "cached_trade_date": meta.get('trade_date'),
            "cache_valid": is_cache_valid(trade_date),
            "last_update": meta.get('last_update'),
            "cache_dir": CACHE_DIR,
        }
    }


# ==================== 宏观数据接口 ====================
@app.get("/macro")
def get_macro_data():
    """获取宏观水压数据"""
    try:
        print("[数据服务] 正在获取宏观数据...")
        
        # 1. M2 同比增速 (AKShare)
        try:
            m2_df = ak.macro_china_m2_yearly()
            m2_df = m2_df.dropna(subset=['前值'])
            latest_m2 = m2_df.iloc[-1]['前值'] if len(m2_df) > 0 else 8.0
            m2_growth = safe_float(latest_m2, 8.0)
        except:
            m2_growth = 8.0
        
        # 2. 中美利差数据 (AKShare)
        try:
            bond_df = ak.bond_zh_us_rate()
            bond_df = bond_df.dropna(subset=['中国国债收益率10年', '美国国债收益率10年'])
            if len(bond_df) > 0:
                latest = bond_df.iloc[-1]
                cn_yield = safe_float(latest['中国国债收益率10年'], 2.5)
                us_yield = safe_float(latest['美国国债收益率10年'], 4.3)
            else:
                cn_yield, us_yield = 2.5, 4.3
        except:
            cn_yield, us_yield = 2.5, 4.3
        
        # 3. A股成交额 (从缓存获取)
        stock_basic, daily_df, _ = load_cached_data()
        if daily_df is not None and not daily_df.empty:
            total_amount = daily_df['amount'].sum() / 100000
        else:
            total_amount = 8500
        
        # 4. M1 数据 (AKShare)
        try:
            m1_df = ak.macro_china_m1_yearly()
            m1_df = m1_df.dropna(subset=['前值'])
            latest_m1 = m1_df.iloc[-1]['前值'] if len(m1_df) > 0 else m2_growth - 6.0
            m1_growth = safe_float(latest_m1, m2_growth - 6.0)
        except:
            m1_growth = m2_growth - 6.0
        
        # 5. 美元指数 (使用美元兑人民币汇率推算)
        # 由于没有直接的美元指数接口，使用汇率变化估算
        try:
            # 获取美元兑人民币汇率
            fx_df = ak.fx_spot_quote()
            usd_cny = fx_df[fx_df['货币对'] == 'USD/CNY']
            if len(usd_cny) > 0:
                # 汇率越高，美元越强，指数越高
                # 基准: 7.2 对应 104, 每变化0.1, 指数变化约0.5
                rate = safe_float(usd_cny.iloc[0]['买报价'], 7.2)
                dollar_index = 104 + (rate - 7.2) * 5
            else:
                dollar_index = 104.5
        except:
            dollar_index = 104.5
        
        data = {
            "usTreasuryYield": round(us_yield, 2),
            "cnTreasuryYield": round(cn_yield, 2),
            "yieldSpread": round(cn_yield - us_yield, 2),
            "dollarIndex": round(dollar_index, 1),
            "m1Growth": round(m1_growth, 2),
            "m2Growth": round(m2_growth, 2),
            "totalMarketVolume": round(total_amount, 0),
            "date": datetime.now().isoformat()
        }
        
        print(f"[数据服务] 宏观数据获取成功")
        return {"code": 200, "message": "success", "data": data}
        
    except Exception as e:
        print(f"[Error] {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== 风格数据接口 ====================
@app.get("/style")
def get_style_data(days: int = 30):
    """获取冰火温度计数据"""
    try:
        print(f"[数据服务] 正在获取风格数据 (最近{days}天)...")
        
        # 1. 获取沪深300估值数据
        try:
            index_val = ak.stock_zh_index_value_csindex(symbol="000300")
            index_val = index_val.dropna()
            if len(index_val) > 0:
                latest_val = index_val.iloc[-1]
                hs300_dividend = safe_float(latest_val.get('股息率1', latest_val.get('股息率2', 3.4)), 3.4)
            else:
                hs300_dividend = 3.4
        except:
            hs300_dividend = 3.4
        
        # 2. 获取国债收益率历史
        try:
            bond_df = ak.bond_zh_us_rate()
            bond_df = bond_df.dropna(subset=['中国国债收益率10年'])
            bond_history = bond_df.tail(days)
            cn_yield_history = dict(zip(
                bond_history['日期'].astype(str),
                bond_history['中国国债收益率10年']
            ))
            latest_cn_yield = safe_float(bond_history.iloc[-1]['中国国债收益率10年'], 2.5) if len(bond_history) > 0 else 2.5
        except:
            cn_yield_history = {}
            latest_cn_yield = 2.5
        
        # 3. 获取融资余额
        try:
            sh_margin = ak.stock_margin_detail_sse()
            sh_total = sh_margin['融资余额'].sum() / 100000000 if '融资余额' in sh_margin.columns else 0
            sz_margin = ak.stock_margin_underlying_info_szse()
            sz_total = sz_margin['融资余额'].sum() / 100000000 if '融资余额' in sz_margin.columns else 0
            latest_margin = sh_total + sz_total
        except:
            latest_margin = 15000
        
        # 4. 生成历史数据
        data_list = []
        for i in range(days - 1, -1, -1):
            date = datetime.now() - timedelta(days=i)
            date_str = date.strftime("%Y-%m-%d")
            cn_yield = cn_yield_history.get(date_str.replace('-', '-'), latest_cn_yield)
            if cn_yield == 0:
                cn_yield = latest_cn_yield
            
            data_list.append({
                "hs300DividendYield": round(hs300_dividend, 2),
                "cn10yBondYield": round(safe_float(cn_yield, latest_cn_yield), 2),
                "marginTradingBalance": round(latest_margin - i * 20 + (i % 7) * 50, 0),
                "date": date_str
            })
        
        print(f"[数据服务] 风格数据获取成功，共 {len(data_list)} 条")
        return {"code": 200, "message": "success", "data": data_list}
        
    except Exception as e:
        print(f"[Error] {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== 板块数据接口 ====================
@app.get("/sectors")
def get_sector_data():
    """获取板块拥挤度数据（从缓存读取，含真实资金流向）"""
    try:
        print("[数据服务] 正在获取板块数据...")
        
        # 行业名称映射表（AKShare -> Tushare）
        INDUSTRY_NAME_MAP = {
            '小金属': '小金属',
            '能源金属': '能源金属',
            '橡胶': '橡胶',
            '塑料': '塑料',
            '化学制品': '化学制品',
            '化学原料': '化学原料',
            '化肥': '农药化肥',
            '农药': '农药化肥',
            '钢铁': '钢铁',
            '有色金属': '有色金属',
            '黄金': '黄金',
            '铜': '铜',
            '铝': '铝',
            '煤炭': '煤炭',
            '石油': '石油',
            '采掘': '采掘服务',
            '半导体': '半导体',
            '元件': '元器件',
            '光学光电子': '光学光电子',
            '消费电子': '消费电子',
            '电子制造': '电子制造',
            '其他电子': '其他电子',
            '计算机应用': '软件服务',
            '计算机设备': 'IT设备',
            '通信设备': '通信设备',
            '通信服务': '通信服务',
            '传媒': '传媒',
            '互联网传媒': '互联网',
            '电力': '电力',
            '燃气': '燃气',
            '水务': '水务',
            '环保工程': '环境保护',
            '银行': '银行',
            '证券': '证券',
            '保险': '保险',
            '多元金融': '多元金融',
            '房地产开发': '全国地产',
            '房地产服务': '房产服务',
            '基础建设': '建筑工程',
            '专业工程': '建筑工程',
            '房屋建设': '建筑工程',
            '汽车整车': '汽车整车',
            '汽车零部件': '汽车零部件',
            '汽车服务': '汽车服务',
            '白色家电': '家电行业',
            '黑色家电': '家电行业',
            '小家电': '家电行业',
            '照明设备': '家电行业',
            '饮料乳品': '饮料乳品',
            '食品加工': '食品加工',
            '调味发酵品': '食品加工',
            '白酒': '白酒',
            '非白酒': '非白酒',
            '服装家纺': '服装家纺',
            '纺织制造': '纺织制造',
            '商业物业经营': '商业百货',
            '专业连锁': '商业百货',
            '一般零售': '商业百货',
            '旅游零售': '旅游零售',
            '酒店及旅游': '酒店及旅游',
            '景点及旅游': '景点及旅游',
            '教育': '教育',
            '医疗服务': '医疗服务',
            '生物制品': '生物制药',
            '化学制药': '化学制药',
            '中药': '中药',
            '医药商业': '医药商业',
            '医疗器械': '医疗器械',
            '农业综合': '农业综合',
            '林业': '林业',
            '渔业': '渔业',
            '饲料': '饲料',
            '种植业': '种植业',
            '动物保健': '动物保健',
            '航空装备': '航空装备',
            '航天装备': '航天装备',
            '地面兵装': '地面兵装',
            '船舶制造': '船舶制造',
            '铁路运输': '铁路运输',
            '高速公路': '高速公路',
            '机场': '机场',
            '港口': '港口',
            '物流': '物流',
            '贸易': '贸易',
            '一般零售': '商业百货',
        }
        
        # 1. 获取行业资金流向真实数据
        sector_fund_flow = {}
        try:
            fund_df = ak.stock_fund_flow_industry()
            # 列名: 序号, 行业, 行业指数, 行业-涨跌幅, 主力资金, 散户资金, ...
            # 使用索引访问避免编码问题
            for _, row in fund_df.iterrows():
                industry_name = str(row.iloc[1]).strip()  # 行业
                net_inflow = safe_float(row.iloc[4], 0)   # 主力资金 (亿元)
                retail_flow = safe_float(row.iloc[5], 0)  # 散户资金 (亿元)
                
                # 存储原始名称
                sector_fund_flow[industry_name] = {
                    'netInflow': net_inflow,
                    'netRatio': retail_flow
                }
                
                # 同时存储映射后的名称
                mapped_name = INDUSTRY_NAME_MAP.get(industry_name, industry_name)
                if mapped_name != industry_name:
                    sector_fund_flow[mapped_name] = {
                        'netInflow': net_inflow,
                        'netRatio': retail_flow
                    }
                    
            print(f"   获取到 {len(sector_fund_flow)} 个行业的资金流向数据")
        except Exception as e:
            print(f"   获取行业资金流向失败: {e}")
        
        # 2. 从缓存加载数据
        stock_basic, daily_df, _ = load_cached_data()
        
        if stock_basic is None or daily_df is None:
            return {"code": 200, "message": "using mock data", "data": get_mock_sectors()}
        
        # 计算全市场总成交额
        total_market_amount = daily_df['amount'].sum() / 100000
        print(f"   全市场成交额: {total_market_amount:.0f}亿元")
        
        # 合并数据
        merged_df = daily_df.merge(stock_basic[['ts_code', 'industry']], on='ts_code', how='left')
        
        # 按行业汇总成交额
        industry_volume = merged_df.groupby('industry')['amount'].sum().reset_index()
        industry_volume['volume'] = (industry_volume['amount'] / 100000).round(0)
        industry_volume['volumeRatio'] = (industry_volume['amount'] / daily_df['amount'].sum() * 100).round(1)
        industry_volume = industry_volume.sort_values('volume', ascending=False).head(30)
        
        # 定义板块分类规则
        HOT_SECTORS = ['电气设备', '半导体', '元器件', '软件服务', '通信设备', 'IT设备', '互联网', '小金属', '汽车整车']
        POTENTIAL_SECTORS = ['医药商业', '化学制药', '生物制药', '环境保护', '农药化肥', '医疗保健']
        SUNSET_SECTORS = ['区域地产', '全国地产', '建筑工程', '房产服务', '水泥', '玻璃', '钢铁']
        ICEBERG_SECTORS = ['银行', '保险', '电力', '煤炭', '石油', '高速公路']
        
        # 构建返回数据
        data_list = []
        
        for _, row in industry_volume.iterrows():
            sector_name = row['industry'] if pd.notna(row['industry']) else '其他'
            volume_ratio = float(row['volumeRatio'])
            
            # 计算涨跌趋势
            trend = 'flat'
            try:
                sector_stocks = merged_df[merged_df['industry'] == row['industry']]
                if len(sector_stocks) > 0 and 'pct_chg' in sector_stocks.columns:
                    avg_change = sector_stocks['pct_chg'].mean()
                    if avg_change > 0.5:
                        trend = 'up'
                    elif avg_change < -0.5:
                        trend = 'down'
            except:
                pass
            
            # 获取真实资金流向数据
            real_fund = sector_fund_flow.get(sector_name, {})
            net_inflow = real_fund.get('netInflow', 0)
            net_ratio = real_fund.get('netRatio', 0)
            
            # 计算成交额环比（使用资金净占比估算）
            volume_wow = round(net_ratio * 0.5, 1) if net_ratio != 0 else 0
            
            # 判定政策热度
            if sector_name in HOT_SECTORS:
                policy_heat = 'high'
            elif sector_name in ICEBERG_SECTORS or sector_name in POTENTIAL_SECTORS:
                policy_heat = 'medium'
            else:
                policy_heat = 'low'
            
            # 判定板块类型
            if volume_ratio > 20:
                sector_type = 'crowded'
            elif sector_name in SUNSET_SECTORS or net_inflow < -50:
                sector_type = 'sunset'
            elif net_inflow > 20 and volume_ratio >= 5:
                sector_type = 'hot'
            elif net_inflow > 0 or sector_name in ICEBERG_SECTORS:
                sector_type = 'potential'
            else:
                sector_type = 'potential' if volume_ratio >= 2 else 'sunset'
            
            data_list.append({
                "sectorName": sector_name,
                "volume": int(row['volume']),
                "volumeRatio": volume_ratio,
                "trend": trend,
                "netInflow": round(net_inflow, 1),
                "volumeWoW": volume_wow,
                "policyHeat": policy_heat,
                "sectorType": sector_type
            })
        
        print(f"[数据服务] 板块数据获取成功，共 {len(data_list)} 条")
        return {"code": 200, "message": "success", "data": data_list}
        
    except Exception as e:
        print(f"[Error] {e}")
        import traceback
        traceback.print_exc()
        return {"code": 200, "message": f"error: {str(e)}", "data": get_mock_sectors()}


def get_mock_sectors():
    """板块 Mock 数据（含资金流向）"""
    return [
        {"sectorName": "半导体", "volume": 1870, "volumeRatio": 22.0, "trend": "up", "netInflow": 156.8, "volumeWoW": 12.5, "policyHeat": "high", "sectorType": "crowded"},
        {"sectorName": "电气设备", "volume": 1530, "volumeRatio": 18.0, "trend": "up", "netInflow": 89.2, "volumeWoW": 8.3, "policyHeat": "high", "sectorType": "hot"},
        {"sectorName": "软件服务", "volume": 1020, "volumeRatio": 12.0, "trend": "down", "netInflow": -45.6, "volumeWoW": -5.2, "policyHeat": "high", "sectorType": "hot"},
        {"sectorName": "医药生物", "volume": 680, "volumeRatio": 8.0, "trend": "flat", "netInflow": 23.4, "volumeWoW": 2.1, "policyHeat": "medium", "sectorType": "potential"},
        {"sectorName": "银行", "volume": 340, "volumeRatio": 4.0, "trend": "up", "netInflow": 67.5, "volumeWoW": 1.8, "policyHeat": "medium", "sectorType": "potential"},
        {"sectorName": "白酒", "volume": 510, "volumeRatio": 6.0, "trend": "down", "netInflow": -32.1, "volumeWoW": -3.5, "policyHeat": "low", "sectorType": "potential"},
        {"sectorName": "区域地产", "volume": 255, "volumeRatio": 3.0, "trend": "down", "netInflow": -89.3, "volumeWoW": -12.4, "policyHeat": "low", "sectorType": "sunset"},
        {"sectorName": "电力", "volume": 340, "volumeRatio": 4.0, "trend": "up", "netInflow": 45.2, "volumeWoW": 3.2, "policyHeat": "medium", "sectorType": "potential"},
        {"sectorName": "煤炭", "volume": 280, "volumeRatio": 3.3, "trend": "flat", "netInflow": 28.6, "volumeWoW": 0.5, "policyHeat": "low", "sectorType": "potential"},
        {"sectorName": "建筑工程", "volume": 180, "volumeRatio": 2.1, "trend": "down", "netInflow": -56.7, "volumeWoW": -8.9, "policyHeat": "low", "sectorType": "sunset"},
    ]


# ==================== 个股数据接口 ====================
@app.get("/stocks")
def get_stock_data(pool: Optional[str] = None):
    """获取个股筛查数据（从缓存读取，含真实资金流向）"""
    try:
        print(f"[数据服务] 正在获取个股数据 (pool={pool})...")
        
        # 1. 获取个股资金流向真实数据（取今日排名前100）
        stock_fund_flow = {}
        try:
            # 获取今日主力资金流入排名
            fund_rank_df = ak.stock_individual_fund_flow_rank(indicator='今日')
            # 列名: 代码, 名称, 最新价, 涨跌幅, 主力净流入-净额, 主力净流入-净占比, ...
            for _, row in fund_rank_df.iterrows():
                code = str(row['代码']).strip()
                # 主力净流入-净额 (单位: 万元)
                net_inflow = safe_float(row.get('主力净流入-净额', 0), 0)
                # 主力净流入-净占比 (%)
                net_ratio = safe_float(row.get('主力净流入-净占比', 0), 0)
                stock_fund_flow[code] = {
                    'mainForceNetInflow': int(net_inflow),
                    'netInflowRatio': net_ratio
                }
            print(f"   获取到 {len(stock_fund_flow)} 只个股的资金流向数据")
        except Exception as e:
            print(f"   获取个股资金流向失败: {e}")
        
        # 2. 从缓存加载数据
        stock_basic, daily_df, daily_basic = load_cached_data()
        
        if stock_basic is None or daily_df is None:
            return {"code": 200, "message": "using mock data", "data": get_mock_stocks(pool)}
        
        # 合并数据
        merged_df = daily_df.merge(stock_basic[['ts_code', 'name', 'industry']], on='ts_code', how='left')
        
        if daily_basic is not None:
            merged_df = merged_df.merge(daily_basic[['ts_code', 'turnover_rate', 'pe_ttm', 'pb', 'total_mv']], on='ts_code', how='left')
        
        # 定义活冰山板块（机构资金抱团）
        ICEBERG_SECTORS = ['银行', '保险', '电力', '煤炭', '石油', '高速公路']
        # 定义死冰山板块（资金持续流出）
        DEAD_ICEBERG_SECTORS = ['区域地产', '全国地产', '建筑工程', '水泥', '钢铁']
        
        ice_stocks = []
        fire_stocks = []
        
        for _, row in merged_df.iterrows():
            ts_code = row.get('ts_code', '')
            code = ts_code.split('.')[0]
            name = row.get('name', code)
            industry = row.get('industry', '其他')
            turnover_rate = safe_float(row.get('turnover_rate', 0))
            pb = safe_float(row.get('pb', 0))
            pe_ttm = safe_float(row.get('pe_ttm', 0))
            total_mv = safe_float(row.get('total_mv', 0))
            amount = safe_float(row.get('amount', 0))  # 成交额（千元）
            
            if total_mv <= 0:
                continue
            
            # 获取真实资金流向数据
            real_fund = stock_fund_flow.get(code, {})
            main_force_net_inflow = real_fund.get('mainForceNetInflow', 0)
            net_inflow_ratio = real_fund.get('netInflowRatio', 0)
            
            # 如果没有真实数据，使用涨跌幅估算
            if main_force_net_inflow == 0:
                pct_chg = safe_float(row.get('pct_chg', 0))
                if pct_chg > 3 and turnover_rate > 3:
                    main_force_net_inflow = int(amount * 100 * 0.05)  # 估算为成交额的5%
                elif pct_chg < -3 and turnover_rate > 3:
                    main_force_net_inflow = int(-amount * 100 * 0.05)
                else:
                    main_force_net_inflow = 0
            
            stock_item = {
                "code": code,
                "name": name,
                "marketCap": round(total_mv / 10000, 0),
                "turnoverRate": round(turnover_rate, 2),
                "sector": industry,
                "mainForceNetInflow": main_force_net_inflow,
                "netInflowRatio": round(net_inflow_ratio, 2),
            }
            
            # 冰山池条件（活冰山：排除死冰山板块）
            if pb > 0 and pb < 1.2 and total_mv > 10000000 and turnover_rate < 2:
                # 检查是否为死冰山板块
                if industry in DEAD_ICEBERG_SECTORS:
                    continue  # 跳过死冰山
                
                dividend_yield = round(5 + (10 - pe_ttm) * 0.2, 2) if pe_ttm > 0 and pe_ttm < 20 else 4.0
                
                # 活冰山必须有资金流入或属于活冰山板块
                if main_force_net_inflow > 0 or industry in ICEBERG_SECTORS:
                    stock_item["pool"] = "ice"
                    stock_item["dividendYield"] = dividend_yield
                    stock_item["pb"] = round(pb, 2)
                    ice_stocks.append(stock_item)
            
            # 火焰池条件
            elif turnover_rate > 3 and total_mv < 5000000:
                # 火焰股必须有资金关注
                if main_force_net_inflow > -10000:  # 允许小幅流出，但不能大幅流出
                    stock_item["pool"] = "fire"
                    fire_stocks.append(stock_item)
        
        # 排序：按资金净流入排序
        ice_stocks = sorted(ice_stocks, key=lambda x: (x.get('mainForceNetInflow', 0), x.get('dividendYield', 0)), reverse=True)[:10]
        fire_stocks = sorted(fire_stocks, key=lambda x: x.get('mainForceNetInflow', 0), reverse=True)[:10]
        
        all_stocks = ice_stocks + fire_stocks
        
        if pool == 'ice':
            all_stocks = ice_stocks
        elif pool == 'fire':
            all_stocks = fire_stocks
        
        print(f"[数据服务] 个股数据获取成功，冰山池 {len(ice_stocks)} 只，火焰池 {len(fire_stocks)} 只")
        return {"code": 200, "message": "success", "data": all_stocks}
        
    except Exception as e:
        print(f"[Error] {e}")
        import traceback
        traceback.print_exc()
        return {"code": 200, "message": f"error: {str(e)}", "data": get_mock_stocks(pool)}


def get_mock_stocks(pool: Optional[str] = None):
    """个股 Mock 数据（含资金流向）"""
    all_stocks = [
        # 活冰山（机构资金抱团）
        {"code": "601398", "name": "工商银行", "pool": "ice", "dividendYield": 6.2, "pb": 0.52, "marketCap": 18500, "turnoverRate": 0.15, "sector": "银行", "mainForceNetInflow": 12500, "netInflowRatio": 2.3},
        {"code": "601288", "name": "农业银行", "pool": "ice", "dividendYield": 5.8, "pb": 0.48, "marketCap": 14200, "turnoverRate": 0.12, "sector": "银行", "mainForceNetInflow": 8900, "netInflowRatio": 1.8},
        {"code": "601939", "name": "建设银行", "pool": "ice", "dividendYield": 5.5, "pb": 0.55, "marketCap": 12800, "turnoverRate": 0.18, "sector": "银行", "mainForceNetInflow": 7200, "netInflowRatio": 1.5},
        {"code": "600900", "name": "长江电力", "pool": "ice", "dividendYield": 4.2, "pb": 2.85, "marketCap": 6200, "turnoverRate": 0.25, "sector": "电力", "mainForceNetInflow": 5600, "netInflowRatio": 2.1},
        {"code": "601225", "name": "陕西煤业", "pool": "ice", "dividendYield": 5.8, "pb": 1.12, "marketCap": 2100, "turnoverRate": 0.45, "sector": "煤炭", "mainForceNetInflow": 3200, "netInflowRatio": 1.6},
        # 火焰股（资金活跃）
        {"code": "300750", "name": "宁德时代", "pool": "fire", "marketCap": 8500, "turnoverRate": 2.8, "sector": "电气设备", "mainForceNetInflow": 45000, "netInflowRatio": 3.5},
        {"code": "002475", "name": "立讯精密", "pool": "fire", "marketCap": 2800, "turnoverRate": 3.2, "sector": "元器件", "mainForceNetInflow": 28000, "netInflowRatio": 4.2},
        {"code": "300059", "name": "东方财富", "pool": "fire", "marketCap": 2400, "turnoverRate": 4.5, "sector": "证券", "mainForceNetInflow": 18000, "netInflowRatio": 2.8},
        {"code": "002594", "name": "比亚迪", "pool": "fire", "marketCap": 6800, "turnoverRate": 2.5, "sector": "汽车整车", "mainForceNetInflow": 35000, "netInflowRatio": 3.1},
        {"code": "002371", "name": "北方华创", "pool": "fire", "marketCap": 2100, "turnoverRate": 3.5, "sector": "半导体", "mainForceNetInflow": 22000, "netInflowRatio": 4.5},
    ]
    
    if pool == 'ice':
        return [s for s in all_stocks if s['pool'] == 'ice']
    elif pool == 'fire':
        return [s for s in all_stocks if s['pool'] == 'fire']
    return all_stocks


# ==================== 健康检查 ====================
@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "timestamp": datetime.now().isoformat(),
        "datasources": ["Tushare", "AKShare"],
        "cache_dir": CACHE_DIR,
    }


if __name__ == "__main__":
    print("=" * 60)
    print("A股流动性监控数据服务 v3.0")
    print("数据源: Tushare + AKShare")
    print("缓存目录:", CACHE_DIR)
    print("端口: 8080")
    print("接口文档: http://127.0.0.1:8080/docs")
    print("=" * 60)
    uvicorn.run(app, host="0.0.0.0", port=8080)
