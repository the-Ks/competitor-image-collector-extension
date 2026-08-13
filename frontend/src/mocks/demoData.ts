import type {
  DemoChangeType,
  DemoPlatform,
  DemoProductStatus,
  DemoSeverity,
  DemoStoreScanResult,
  DemoStoreStatus,
  DemoSystemJudgement,
  DemoUserChangeStatus,
  Tone,
  UiDemoChange,
  UiDemoCollector,
  UiDemoDashboardEventType,
  UiDemoDashboardTrendDay,
  UiDemoImageVersion,
  UiDemoNotification,
  UiDemoProduct,
  UiDemoPromotionPoint,
  UiDemoStore,
  UiDemoStoreEvent,
  UiDemoStoreScan,
  UiDemoStoreSummary,
  UiDemoTask,
  UiDemoTrendPoint,
  UiTrendRange,
} from '../types/ui';

export const platforms: DemoPlatform[] = ['淘宝', '天猫', '京东'];
export const productStatuses: DemoProductStatus[] = ['监控中', '等待采集', '采集异常', '已暂停'];
export const storeStatuses: DemoStoreStatus[] = ['监控中', '等待首次扫描', '扫描异常', '已暂停'];
export const storeScanResults: DemoStoreScanResult[] = ['完整', '不完整', '等待扫描', '遇到风控'];
export const changeTypes: DemoChangeType[] = [
  '降价',
  '涨价',
  '优惠变化',
  '库存减少',
  '缺货',
  '补货',
  '商品图片变化',
  '店铺新发现商品',
  '疑似下架',
  '确认下架',
  '店铺在售商品数量变化',
];
export const systemJudgements: DemoSystemJudgement[] = ['证据充分', '待确认', '扫描不完整，不生成结论'];
export const userChangeStatuses: DemoUserChangeStatus[] = ['未读', '已读', '已关注', '已忽略'];
export const severities: DemoSeverity[] = ['高', '中', '低'];
export const trendRanges: UiTrendRange[] = ['近3天', '近7天', '近30天'];

const historyDates = Array.from({ length: 30 }, (_, index) => {
  const date = new Date(2026, 6, 15 + index);
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${month}-${day}`;
});

function trend(values: number[], unreliableIndexes: number[] = []): UiDemoTrendPoint[] {
  return historyDates.map((date, index) => ({
    date,
    value: unreliableIndexes.includes(index) ? null : values[index],
    reliable: !unreliableIndexes.includes(index),
    note: unreliableIndexes.includes(index) ? '扫描不完整，当日无可靠结论' : undefined,
  }));
}


function buildStoreScans(
  idPrefix: string,
  totalStart: number,
  today: Pick<UiDemoStoreScan, 'newProducts' | 'suspectedRemoved' | 'confirmedRemoved' | 'outOfStock' | 'restocked'>,
  unreliableIndexes: number[] = [],
): UiDemoStoreScan[] {
  const newPattern = [1, 2, 0, 3, 2, 4, 1, 2, 3, 1];
  const suspectedPattern = [0, 1, 1, 2, 1, 0, 2, 1, 3, 1];
  const confirmedPattern = [0, 0, 1, 0, 0, 1, 0, 0, 0, 1];
  const stockPattern = [1, 2, 0, 2, 3, 1, 2, 4, 1, 2];
  const restockPattern = [0, 1, 1, 0, 2, 1, 0, 1, 2, 1];

  return historyDates.map((date, index) => {
    const unreliable = unreliableIndexes.includes(index);
    const isToday = index === historyDates.length - 1;
    const completeness = unreliable ? '不完整' : '完整';
    return {
      id: `${idPrefix}-${index + 1}`,
      scannedAt: date,
      completeness,
      totalProducts: totalStart + Math.floor(index / 3),
      newProducts: unreliable ? null : isToday ? today.newProducts : newPattern[index % newPattern.length],
      suspectedRemoved: unreliable ? null : isToday ? today.suspectedRemoved : suspectedPattern[index % suspectedPattern.length],
      confirmedRemoved: unreliable ? null : isToday ? today.confirmedRemoved : confirmedPattern[index % confirmedPattern.length],
      outOfStock: unreliable ? null : isToday ? today.outOfStock : stockPattern[index % stockPattern.length],
      restocked: unreliable ? null : isToday ? today.restocked : restockPattern[index % restockPattern.length],
      note: unreliable ? '第4页加载失败，本次未生成上下架结论' : '完整目录扫描',
    };
  });
}

const priceTrendLight = trend([
  159, 159, 156, 156, 152, 152, 149, 149, 149, 146, 146, 144, 144, 142, 142, 139, 139, 139, 139, 136, 136, 132, 132, 132,
  132, 132, 139, 139, 139, 129,
]);

const priceTrendLamp = trend([
  319, 319, 319, 329, 329, 329, 329, 329, 339, 339, 339, 329, 329, 329, 329, 329, 329, 329, 329, 329, 339, 339, 339, 339,
  339, 339, 339, 339, 339, 349,
]);

const inventoryTrendKeyboard = trend([
  81, 80, 78, 76, 74, 72, 69, 66, 64, 61, 58, 55, 52, 52, 51, 50, 49, 48, 46, 44, 43, 40, 39, 37, 36, 34, 52, 44, 36, 28,
]);

const inventoryTrendAir = trend([
  35, 33, 31, 29, 28, 26, 23, 21, 18, 17, 15, 14, 12, 10, 8, 8, 7, 6, 5, 5, 4, 4, 3, 2, 2, 1, 1, 1, 1, 0,
]);

const inventoryTrendPet = trend([
  0, 0, 0, 0, 0, 4, 8, 12, 15, 18, 21, 24, 26, 30, 34, 36, 39, 40, 42, 44, 45, 48, 50, 52, 54, 56, 58, 60, 62, 64,
]);

const displayedSalesLight = trend(
  [820, 826, 833, 841, 850, 858, 865, 872, 882, 891, 902, 914, 925, 939, 952, 966, 980, 996, 1010, 1025, 1041, 1058, 1074, 1092, 1110, 1129, 1147, 1166, 1188, 1206],
  [16],
);

const salesDeltaLight = trend(
  [6, 6, 7, 8, 9, 8, 7, 7, 10, 9, 11, 12, 11, 14, 13, 14, 0, 16, 14, 15, 16, 17, 16, 18, 18, 19, 18, 19, 22, 18],
  [16],
);

const displayedSalesKeyboard = trend([410, 414, 419, 424, 430, 436, 442, 449, 456, 462, 470, 479, 486, 494, 503, 512, 520, 529, 540, 550, 560, 572, 581, 592, 604, 616, 629, 641, 653, 666]);
const salesDeltaKeyboard = trend([4, 4, 5, 5, 6, 6, 6, 7, 7, 6, 8, 9, 7, 8, 9, 9, 8, 9, 11, 10, 10, 12, 9, 11, 12, 12, 13, 12, 12, 13]);

const displayedSalesAir = trend([3000, 3020, 3048, 3075, 3102, 3130, 3164, 3190, 3228, 3260, 3298, 3331, 3368, 3401, 3434, 3471, 3506, 3541, 3580, 3618, 3655, 3692, 3731, 3770, 3812, 3854, 3890, 3932, 3975, 4019]);
const salesDeltaAir = trend([20, 20, 28, 27, 27, 28, 34, 26, 38, 32, 38, 33, 37, 33, 33, 37, 35, 35, 39, 38, 37, 37, 39, 39, 42, 42, 36, 42, 43, 44]);

const displayedSalesPet = trend([190, 192, 194, 196, 198, 202, 206, 211, 216, 222, 228, 235, 242, 250, 258, 266, 274, 283, 292, 301, 311, 321, 332, 344, 356, 369, 382, 395, 409, 424]);
const salesDeltaPet = trend([2, 2, 2, 2, 2, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 8, 8, 9, 9, 9, 10, 10, 11, 12, 12, 13, 13, 13, 14, 15]);

const displayedSalesLamp = trend([1280, 1286, 1292, 1301, 1310, 1320, 1331, 1342, 1352, 1364, 1375, 1387, 1398, 1410, 1423, 1435, 1448, 1460, 1475, 1489, 1502, 1516, 1531, 1544, 1559, 1574, 1588, 1603, 1618, 1635]);
const salesDeltaLamp = trend([6, 6, 6, 9, 9, 10, 11, 11, 10, 12, 11, 12, 11, 12, 13, 12, 13, 12, 15, 14, 13, 14, 15, 13, 15, 15, 14, 15, 15, 17]);

const stableInventoryLight = trend([44, 44, 43, 43, 42, 42, 42, 41, 41, 40, 40, 39, 39, 38, 38, 38, 37, 37, 37, 36, 36, 35, 35, 34, 34, 33, 32, 32, 31, 31]);

const defaultStatusTimeline = [
  { date: '07-15', label: '首次发现', description: '商品进入本地模拟监控范围。', tone: 'green' as Tone },
  { date: '08-10', label: '主图变化', description: '检测到模拟主图版本变化。', tone: 'purple' as Tone },
  { date: '08-13', label: '价格变化', description: '价格变化进入变化中心。', tone: 'blue' as Tone },
];

displayedSalesLight[16].note = '口径变化或数据重置，未计算增量';
salesDeltaLight[16].note = '口径变化或数据重置，未计算增量';

const blueStoreScans = buildStoreScans(
  'scan-blue',
  118,
  { newProducts: 6, suspectedRemoved: 2, confirmedRemoved: 1, outOfStock: 3, restocked: 2 },
  [11],
);

const morningStoreScans = buildStoreScans(
  'scan-morning',
  84,
  { newProducts: null, suspectedRemoved: null, confirmedRemoved: null, outOfStock: null, restocked: null },
  [27, 29],
);

const petStoreScans = buildStoreScans(
  'scan-pet',
  52,
  { newProducts: 0, suspectedRemoved: 0, confirmedRemoved: 0, outOfStock: 0, restocked: 1 },
);

const pausedStoreScans = buildStoreScans(
  'scan-paused',
  42,
  { newProducts: 0, suspectedRemoved: 0, confirmedRemoved: 0, outOfStock: 0, restocked: 0 },
);

export const kpis = [
  { label: '监控商品', value: '124', delta: '+8 较昨日', tone: 'blue' },
  { label: '今日变化', value: '10', delta: '+3 较昨日', tone: 'orange' },
  { label: '待采集任务', value: '7', delta: '-2 较昨日', tone: 'purple' },
  { label: '异常任务', value: '2', delta: '仅采集任务异常', tone: 'red' },
] as const;

export const trendSeries: Record<UiTrendRange, Record<string, number[]>> = {
  近3天: {
    价格变化: [4, 5, 6],
    优惠变化: [2, 3, 3],
    库存变化: [5, 7, 8],
    图片变化: [1, 1, 2],
  },
  近7天: {
    价格变化: [3, 5, 4, 7, 5, 9, 8],
    优惠变化: [2, 3, 5, 4, 6, 5, 7],
    库存变化: [5, 4, 6, 8, 7, 6, 9],
    图片变化: [1, 2, 2, 4, 3, 5, 4],
  },
  近30天: {
    价格变化: [12, 18, 15, 22, 19, 25, 28],
    优惠变化: [8, 12, 14, 13, 18, 16, 21],
    库存变化: [18, 15, 24, 29, 26, 31, 35],
    图片变化: [5, 8, 7, 10, 9, 14, 12],
  },
};

const dashboardEventTypes: UiDemoDashboardEventType[] = ['价格变化', '平台展示销量变化', '优惠变化', '库存变化', '图片变化'];

export const dashboardTrendDays: UiDemoDashboardTrendDay[] = historyDates.map((date, index) => {
  const price = [1, 2, 1, 3, 2, 2, 4][index % 7];
  const sales = [2, 1, 2, 3, 2, 4, 3][index % 7];
  const promotion = [0, 1, 1, 2, 1, 1, 2][index % 7];
  const inventory = [1, 1, 2, 1, 3, 2, 2][index % 7];
  const image = [0, 0, 1, 0, 1, 0, 1][index % 7];
  const isToday = index === historyDates.length - 1;
  const unreliable = index === 16;
  const events: Record<UiDemoDashboardEventType, number> = {
    价格变化: isToday ? 2 : price,
    平台展示销量变化: isToday ? 3 : sales,
    优惠变化: isToday ? 1 : promotion,
    库存变化: isToday ? 2 : inventory,
    图片变化: isToday ? 1 : image,
  };
  const candidates = [
    { productId: 'demo-001', productName: '便携式直播补光灯套餐', storeName: '蓝海数码配件旗舰店', platform: '淘宝' as DemoPlatform },
    { productId: 'demo-002', productName: '无线静音蓝牙键盘', storeName: '蓝海数码配件旗舰店', platform: '京东' as DemoPlatform },
    { productId: 'demo-003', productName: '家用空气炸锅 5L', storeName: '蓝海数码配件旗舰店', platform: '天猫' as DemoPlatform },
    { productId: 'demo-005', productName: '儿童护眼台灯 Pro', storeName: '蓝海数码配件旗舰店', platform: '京东' as DemoPlatform },
  ];
  const items = dashboardEventTypes.flatMap((type, typeIndex) =>
    Array.from({ length: unreliable ? 0 : events[type] }).map((_, itemIndex) => {
      const product = candidates[(index + typeIndex + itemIndex) % candidates.length];
      return {
        id: `${date}-${type}-${itemIndex}`,
        type,
        productId: product.productId,
        productName: product.productName,
        storeName: product.storeName,
        platform: product.platform,
        summary: `${type} ${itemIndex + 1} 条，来自本地 Mock 有效采集`,
      };
    }),
  );

  return {
    date,
    reliable: !unreliable,
    note: unreliable ? '当日采集不完整，未生成全局业务变化趋势' : undefined,
    events: unreliable
      ? { 价格变化: 0, 平台展示销量变化: 0, 优惠变化: 0, 库存变化: 0, 图片变化: 0 }
      : events,
    items,
  };
});

export const demoCollectors: UiDemoCollector[] = [
  { id: 'collector-1', name: 'Chrome-主账号', status: '在线', statusTone: 'green', lastSync: '2 分钟前', queue: 3 },
  { id: 'collector-2', name: 'Edge-店铺 2', status: '在线', statusTone: 'green', lastSync: '5 分钟前', queue: 4 },
  { id: 'collector-3', name: '备用采集端', status: '离线', statusTone: 'red', lastSync: '42 分钟前', queue: 1 },
];

const productPromotionTimeline: UiDemoPromotionPoint[] = [
  { date: '08-09', text: '满 150 减 10', threshold: 150, discount: 10, note: '旧门槛偏高，优惠力度较低' },
  { date: '08-11', text: '满 120 减 12', threshold: 120, discount: 12, note: '门槛下降，优惠金额上升' },
  { date: '08-13', text: '满 120 减 15', threshold: 120, discount: 15, note: '门槛不变，优惠金额增加 3 元' },
];

const productImageVersions: UiDemoImageVersion[] = [
  { date: '08-07', label: '白底单品图', tone: 'gray' },
  { date: '08-10', label: '直播间使用场景图', tone: 'blue' },
  { date: '08-13', label: '套装组合场景图', tone: 'green' },
];

export const demoProducts: UiDemoProduct[] = [
  {
    id: 'demo-001',
    title: '便携式直播补光灯套餐',
    platform: '淘宝',
    storeId: 'demo-store-001',
    storeName: '蓝海数码配件旗舰店',
    demoLink: 'https://demo.local/taobao/light-kit',
    thumbnailLabel: '补光灯',
    currentPrice: '¥129.00',
    monitorFields: ['价格', '销量', '优惠', '库存', '主图'],
    lastCollectedAt: '10:28',
    nextRunAt: '16:00',
    status: '监控中',
    statusTone: 'green',
    stockText: '库存充足',
    couponText: '满 120 减 15',
    priceTrend: priceTrendLight.map((point) => point.value ?? 0).slice(-7),
    priceHistory: priceTrendLight,
    displayedSalesHistory: displayedSalesLight,
    salesDeltaHistory: salesDeltaLight,
    inventoryHistory: stableInventoryLight,
    promotionTimeline: productPromotionTimeline,
    imageVersions: productImageVersions,
    statusTimeline: defaultStatusTimeline,
  },
  {
    id: 'demo-002',
    title: '无线静音蓝牙键盘',
    platform: '京东',
    storeId: 'demo-store-001',
    storeName: '蓝海数码配件旗舰店',
    demoLink: 'https://demo.local/jd/keyboard',
    thumbnailLabel: '键盘',
    currentPrice: '¥239.00',
    monitorFields: ['价格', '销量', '库存'],
    lastCollectedAt: '09:42',
    nextRunAt: '15:30',
    status: '等待采集',
    statusTone: 'orange',
    stockText: '库存 28 件',
    couponText: '暂无优惠券',
    priceTrend: [259, 259, 249, 249, 239, 239, 239],
    priceHistory: trend([269, 269, 269, 259, 259, 259, 259, 259, 249, 249, 249, 249, 249, 249, 239, 239, 239, 239, 239, 239, 239, 239, 239, 239, 239, 239, 239, 239, 239, 239]),
    displayedSalesHistory: displayedSalesKeyboard,
    salesDeltaHistory: salesDeltaKeyboard,
    inventoryHistory: inventoryTrendKeyboard,
    promotionTimeline: [{ date: '08-13', text: '暂无优惠券', threshold: null, discount: null, note: '当前无可比较优惠口径' }],
    imageVersions: [{ date: '08-12', label: '键盘俯视图', tone: 'blue' }],
    statusTimeline: [
      { date: '08-01', label: '首次发现', description: '商品进入模拟监控。', tone: 'green' },
      { date: '08-13', label: '疑似下架', description: '店铺目录单次完整扫描缺失，只能待确认。', tone: 'orange' },
    ],
  },
  {
    id: 'demo-003',
    title: '家用空气炸锅 5L',
    platform: '天猫',
    storeId: 'demo-store-001',
    storeName: '蓝海数码配件旗舰店',
    demoLink: 'https://demo.local/tmall/air-fryer',
    thumbnailLabel: '空气炸锅',
    currentPrice: '¥189.00',
    monitorFields: ['价格', '销量', '优惠', '库存', '主图', '详情图'],
    lastCollectedAt: '08:55',
    nextRunAt: '14:00',
    status: '采集异常',
    statusTone: 'red',
    stockText: '今日模拟缺货',
    couponText: '平台券疑似变化',
    priceTrend: [219, 209, 199, 189, 189, 189, 189],
    priceHistory: trend([229, 229, 229, 219, 219, 219, 209, 209, 209, 209, 199, 199, 199, 199, 189, 189, 189, 189, 189, 189, 189, 189, 189, 189, 189, 189, 189, 189, 189, 189], [28]),
    displayedSalesHistory: displayedSalesAir,
    salesDeltaHistory: salesDeltaAir,
    inventoryHistory: inventoryTrendAir,
    promotionTimeline: [
      { date: '08-10', text: '平台券满 200 减 20', threshold: 200, discount: 20, note: '旧平台券仍可用' },
      { date: '08-13', text: '平台券疑似变化', threshold: null, discount: null, note: '采集异常，优惠口径待确认' },
    ],
    imageVersions: [{ date: '08-09', label: '商品主图', tone: 'gray' }],
    statusTimeline: [
      { date: '08-04', label: '首次发现', description: '商品进入模拟监控。', tone: 'green' },
      { date: '08-13', label: '缺货', description: '固定地区/SKU/账号口径下显示缺货，仍需注意口径影响。', tone: 'red' },
    ],
  },
  {
    id: 'demo-004',
    title: '宠物自动饮水机',
    platform: '天猫',
    storeId: 'demo-store-001',
    storeName: '蓝海数码配件旗舰店',
    demoLink: 'https://demo.local/tmall/pet-water',
    thumbnailLabel: '饮水机',
    currentPrice: '¥99.00',
    monitorFields: ['价格', '销量', '库存', '主图'],
    lastCollectedAt: '昨天 21:10',
    nextRunAt: '已暂停',
    status: '已暂停',
    statusTone: 'gray',
    stockText: '库存 64 件',
    couponText: '店铺券未开启',
    priceTrend: [109, 109, 105, 99, 99, 99, 99],
    priceHistory: trend([119, 119, 119, 109, 109, 109, 109, 109, 105, 105, 105, 105, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99]),
    displayedSalesHistory: displayedSalesPet,
    salesDeltaHistory: salesDeltaPet,
    inventoryHistory: inventoryTrendPet,
    promotionTimeline: [{ date: '08-13', text: '店铺券未开启', threshold: null, discount: null, note: '没有可统一成数值口径的优惠变化' }],
    imageVersions: [{ date: '08-08', label: '饮水机主图', tone: 'gray' }],
    statusTimeline: [
      { date: '08-03', label: '首次发现', description: '商品进入模拟监控。', tone: 'green' },
      { date: '08-13', label: '补货', description: '从缺货恢复为可售，库存数值仍受口径影响。', tone: 'blue' },
    ],
  },
  {
    id: 'demo-005',
    title: '儿童护眼台灯 Pro',
    platform: '京东',
    storeId: 'demo-store-001',
    storeName: '蓝海数码配件旗舰店',
    demoLink: 'https://demo.local/jd/desk-lamp-pro',
    thumbnailLabel: '台灯',
    currentPrice: '¥349.00',
    monitorFields: ['价格', '销量', '优惠', '详情图'],
    lastCollectedAt: '11:12',
    nextRunAt: '18:00',
    status: '监控中',
    statusTone: 'green',
    stockText: '库存 12 件',
    couponText: '限时立减 20',
    priceTrend: priceTrendLamp.map((point) => point.value ?? 0).slice(-7),
    priceHistory: priceTrendLamp,
    displayedSalesHistory: displayedSalesLamp,
    salesDeltaHistory: salesDeltaLamp,
    inventoryHistory: trend([32, 32, 32, 31, 31, 30, 30, 30, 29, 29, 28, 27, 26, 26, 25, 24, 24, 23, 22, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12]),
    promotionTimeline: [
      { date: '08-10', text: '限时立减 20', threshold: null, discount: 20, note: '优惠金额可读，但缺少门槛' },
      { date: '08-13', text: '促销结束', threshold: null, discount: 0, note: '促销结束后价格上涨' },
    ],
    imageVersions: [{ date: '08-11', label: '详情图版本 A', tone: 'blue' }],
    statusTimeline: [
      { date: '07-29', label: '首次发现', description: '商品进入模拟监控。', tone: 'green' },
      { date: '08-13', label: '确认下架', description: '模拟多次复核后确认下架；正式规则未冻结。', tone: 'red' },
    ],
  },
];

const promotionTimeline: UiDemoPromotionPoint[] = [
  { date: '08-09', text: '满 150 减 10', threshold: 150, discount: 10, note: '旧门槛偏高，优惠力度较低' },
  { date: '08-11', text: '满 120 减 12', threshold: 120, discount: 12, note: '门槛下降，优惠金额上升' },
  { date: '08-13', text: '满 120 减 15', threshold: 120, discount: 15, note: '门槛不变，优惠金额增加 3 元' },
];

const imageVersions: UiDemoImageVersion[] = [
  { date: '08-07', label: '白底单品图', tone: 'gray' },
  { date: '08-10', label: '直播间使用场景图', tone: 'blue' },
  { date: '08-13', label: '套装组合场景图', tone: 'green' },
];

export const demoStoreEvents: UiDemoStoreEvent[] = [
  {
    id: 'store-event-001',
    storeId: 'demo-store-001',
    productId: 'demo-001',
    productName: '便携式直播补光灯套餐',
    platform: '淘宝',
    type: '新发现商品',
    foundAt: '11:36',
    basis: '本次完整目录扫描出现，上一份完整目录扫描不存在。新发现不等于已证明的真实首次上架时间。',
    status: '待确认',
    statusTone: 'orange',
  },
  {
    id: 'store-event-002',
    storeId: 'demo-store-001',
    productId: 'demo-002',
    productName: '无线静音蓝牙键盘',
    platform: '京东',
    type: '疑似下架',
    foundAt: '11:32',
    basis: '上一份完整目录快照存在，本次完整扫描没有发现。单次缺失只显示疑似下架。',
    status: '待确认',
    statusTone: 'orange',
  },
  {
    id: 'store-event-003',
    storeId: 'demo-store-001',
    productId: 'demo-003',
    productName: '家用空气炸锅 5L',
    platform: '天猫',
    type: '商品缺货',
    foundAt: '11:21',
    basis: '同一商品在固定账号、固定地区口径下，从可售变为无货；库存结果可能受地区、SKU、账号状态影响。',
    status: '待确认',
    statusTone: 'purple',
  },
  {
    id: 'store-event-004',
    storeId: 'demo-store-001',
    productId: 'demo-004',
    productName: '宠物自动饮水机',
    platform: '天猫',
    type: '商品补货',
    foundAt: '10:58',
    basis: '同一商品在固定账号、固定地区口径下，从无货变为可售。',
    status: '无需处理',
    statusTone: 'green',
  },
  {
    id: 'store-event-005',
    storeId: 'demo-store-002',
    productId: null,
    productName: '未判定目录批次',
    platform: '京东',
    type: '扫描不完整',
    foundAt: '10:40',
    basis: '分页未完成且商品数量异常下降，本次扫描不完整，未生成上下架和库存变化结论。',
    status: '未判定',
    statusTone: 'red',
  },
  {
    id: 'store-event-006',
    storeId: 'demo-store-001',
    productId: 'demo-005',
    productName: '儿童护眼台灯 Pro',
    platform: '京东',
    type: '确认下架',
    foundAt: '昨天 18:08',
    basis: '模拟状态：未来方向为连续多次完整扫描缺失，或商品详情明确返回不可售、已下架或不存在。',
    status: '已确认',
    statusTone: 'gray',
  },
];

export const demoStores: UiDemoStore[] = [
  {
    id: 'demo-store-001',
    name: '蓝海数码配件旗舰店',
    platform: '淘宝',
    demoLink: 'https://demo.local/store/blue-digital',
    status: '监控中',
    statusTone: 'green',
    activeProducts: 128,
    newProducts: 6,
    suspectedRemoved: 2,
    confirmedRemoved: 1,
    outOfStock: 3,
    restocked: 2,
    lastScanAt: '11:36',
    nextScanAt: '17:00',
    scanResult: '完整',
    scanTone: 'green',
    hasPendingChanges: true,
    currentRecordedProducts: 128,
    scanCompletenessText: '完整扫描，允许展示本轮模拟变化结论。',
    scans: blueStoreScans,
    products: [
      { id: 'store-product-001', productId: 'demo-001', name: '便携式直播补光灯套餐', displayCode: 'TB-LIGHT-001', directoryStatus: '新发现', directoryTone: 'blue', stockStatus: '可售', stockTone: 'green', firstSeenAt: '11:36', lastSeenAt: '11:36', missingCount: 0, latestChange: '新发现商品' },
      { id: 'store-product-002', productId: 'demo-002', name: '无线静音蓝牙键盘', displayCode: 'JD-KEY-002', directoryStatus: '疑似下架', directoryTone: 'orange', stockStatus: '库存不确定', stockTone: 'purple', firstSeenAt: '08-01', lastSeenAt: '昨天 20:10', missingCount: 1, latestChange: '单次完整扫描缺失' },
      { id: 'store-product-003', productId: 'demo-003', name: '家用空气炸锅 5L', displayCode: 'TM-AIR-003', directoryStatus: '在售', directoryTone: 'green', stockStatus: '缺货', stockTone: 'red', firstSeenAt: '08-04', lastSeenAt: '11:21', missingCount: 0, latestChange: '商品缺货' },
      { id: 'store-product-004', productId: 'demo-004', name: '宠物自动饮水机', displayCode: 'TM-PET-004', directoryStatus: '在售', directoryTone: 'green', stockStatus: '补货', stockTone: 'blue', firstSeenAt: '08-03', lastSeenAt: '10:58', missingCount: 0, latestChange: '商品补货' },
      { id: 'store-product-005', productId: 'demo-005', name: '儿童护眼台灯 Pro', displayCode: 'JD-LAMP-005', directoryStatus: '确认下架', directoryTone: 'gray', stockStatus: '库存不确定', stockTone: 'purple', firstSeenAt: '07-29', lastSeenAt: '08-10', missingCount: 3, latestChange: '模拟确认下架' },
    ],
    events: demoStoreEvents.filter((event) => event.storeId === 'demo-store-001'),
  },
  {
    id: 'demo-store-002',
    name: '晨光家电专营店',
    platform: '京东',
    demoLink: 'https://demo.local/store/morning-appliance',
    status: '扫描异常',
    statusTone: 'red',
    activeProducts: 86,
    newProducts: null,
    suspectedRemoved: null,
    confirmedRemoved: null,
    outOfStock: null,
    restocked: null,
    lastScanAt: '10:40',
    nextScanAt: '14:40',
    scanResult: '不完整',
    scanTone: 'red',
    hasPendingChanges: true,
    currentRecordedProducts: 91,
    scanCompletenessText: '本次扫描不完整，未生成上下架和库存变化结论。',
    scanIssue: '扫描不完整：第4页加载失败，本次未生成上下架结论。',
    scans: morningStoreScans,
    products: [
      { id: 'store-product-006', productId: null, name: '未判定商品批次', displayCode: 'JD-PENDING', directoryStatus: '待确认', directoryTone: 'purple', stockStatus: '库存不确定', stockTone: 'purple', firstSeenAt: '未知', lastSeenAt: '10:40', missingCount: 0, latestChange: '扫描不完整导致未判定' },
    ],
    events: demoStoreEvents.filter((event) => event.storeId === 'demo-store-002'),
  },
  {
    id: 'demo-store-003',
    name: '萌宠生活集合店',
    platform: '天猫',
    demoLink: 'https://demo.local/store/pet-life',
    status: '等待首次扫描',
    statusTone: 'orange',
    activeProducts: 0,
    newProducts: 0,
    suspectedRemoved: 0,
    confirmedRemoved: 0,
    outOfStock: 0,
    restocked: 1,
    lastScanAt: '尚未扫描',
    nextScanAt: '13:00',
    scanResult: '等待扫描',
    scanTone: 'orange',
    hasPendingChanges: false,
    currentRecordedProducts: 0,
    scanCompletenessText: '尚未添加店铺目录快照，等待首次扫描。',
    scans: petStoreScans,
    products: [],
    events: [],
  },
  {
    id: 'demo-store-004',
    name: '清仓样例暂停店',
    platform: '淘宝',
    demoLink: 'https://demo.local/store/paused-demo',
    status: '已暂停',
    statusTone: 'gray',
    activeProducts: 42,
    newProducts: 0,
    suspectedRemoved: 0,
    confirmedRemoved: 0,
    outOfStock: 0,
    restocked: 0,
    lastScanAt: '昨天 18:00',
    nextScanAt: '已暂停',
    scanResult: '完整',
    scanTone: 'green',
    hasPendingChanges: false,
    currentRecordedProducts: 42,
    scanCompletenessText: '扫描完整且没有变化。',
    scans: pausedStoreScans,
    products: [],
    events: [],
  },
];

export const demoStoreSummary: UiDemoStoreSummary = {
  monitoredStores: '4',
  completedScansToday: '3',
  newProducts: '6',
  suspectedRemoved: '2',
  confirmedRemoved: '1',
  outOfStock: '3',
  restocked: '3',
  abnormalScans: '1',
};

const storeDynamicTrend: Record<string, UiDemoTrendPoint[]> = {
  新发现: blueStoreScans.map((scan) => ({ date: scan.scannedAt, value: scan.newProducts, reliable: scan.completeness === '完整', note: scan.note })),
  疑似下架: blueStoreScans.map((scan) => ({ date: scan.scannedAt, value: scan.suspectedRemoved, reliable: scan.completeness === '完整', note: scan.note })),
  确认下架: blueStoreScans.map((scan) => ({ date: scan.scannedAt, value: scan.confirmedRemoved, reliable: scan.completeness === '完整', note: scan.note })),
  缺货: blueStoreScans.map((scan) => ({ date: scan.scannedAt, value: scan.outOfStock, reliable: scan.completeness === '完整', note: scan.note })),
  补货: blueStoreScans.map((scan) => ({ date: scan.scannedAt, value: scan.restocked, reliable: scan.completeness === '完整', note: scan.note })),
};

function changeTone(judgement: DemoSystemJudgement): Tone {
  if (judgement === '证据充分') return 'green';
  if (judgement === '待确认') return 'orange';
  return 'red';
}

function userTone(status: DemoUserChangeStatus): Tone {
  if (status === '已关注') return 'blue';
  if (status === '已忽略') return 'gray';
  if (status === '已读') return 'green';
  return 'orange';
}

export const demoChanges: UiDemoChange[] = [
  {
    id: 'change-001',
    productId: 'demo-001',
    storeId: 'demo-store-001',
    objectType: '商品',
    platform: '淘宝',
    productName: '便携式直播补光灯套餐',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '补光灯',
    changeType: '降价',
    changeContent: '到手价下降',
    conclusion: '降价 ¥10（-7.2%）',
    magnitude: '-¥10 / -7.2%',
    before: '¥139',
    after: '¥129',
    foundAt: '11:28',
    severity: '高',
    severityTone: 'red',
    systemJudgement: '证据充分',
    systemTone: changeTone('证据充分'),
    userStatus: '未读',
    userTone: userTone('未读'),
    metricLabel: '价格',
    trendKind: 'price',
    trend: priceTrendLight,
  },
  {
    id: 'change-002',
    productId: 'demo-005',
    storeId: 'demo-store-001',
    objectType: '商品',
    platform: '京东',
    productName: '儿童护眼台灯 Pro',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '台灯',
    changeType: '涨价',
    changeContent: '促销结束后价格上涨',
    conclusion: '涨价 ¥10（+2.9%）',
    magnitude: '+¥10 / +2.9%',
    before: '¥339',
    after: '¥349',
    foundAt: '11:12',
    severity: '中',
    severityTone: 'orange',
    systemJudgement: '证据充分',
    systemTone: changeTone('证据充分'),
    userStatus: '已读',
    userTone: userTone('已读'),
    metricLabel: '价格',
    trendKind: 'price',
    trend: priceTrendLamp,
  },
  {
    id: 'change-003',
    productId: 'demo-002',
    storeId: 'demo-store-001',
    objectType: '商品',
    platform: '京东',
    productName: '无线静音蓝牙键盘',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '键盘',
    changeType: '库存减少',
    changeContent: '库存减少',
    conclusion: '库存减少 24 件（-46.2%）',
    magnitude: '-24 件 / -46.2%',
    before: '52 件',
    after: '28 件',
    foundAt: '10:12',
    severity: '高',
    severityTone: 'red',
    systemJudgement: '证据充分',
    systemTone: changeTone('证据充分'),
    userStatus: '未读',
    userTone: userTone('未读'),
    metricLabel: '库存',
    trendKind: 'inventory',
    trend: inventoryTrendKeyboard,
  },
  {
    id: 'change-004',
    productId: 'demo-003',
    storeId: 'demo-store-001',
    objectType: '商品',
    platform: '天猫',
    productName: '家用空气炸锅 5L',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '空气炸锅',
    changeType: '缺货',
    changeContent: '从可售变为缺货',
    conclusion: '新增缺货 1 件',
    magnitude: '库存 1 件 → 缺货',
    before: '1 件',
    after: '缺货',
    foundAt: '11:21',
    severity: '高',
    severityTone: 'red',
    systemJudgement: '待确认',
    systemTone: changeTone('待确认'),
    userStatus: '已关注',
    userTone: userTone('已关注'),
    metricLabel: '库存',
    trendKind: 'inventory',
    trend: inventoryTrendAir,
  },
  {
    id: 'change-005',
    productId: 'demo-004',
    storeId: 'demo-store-001',
    objectType: '商品',
    platform: '天猫',
    productName: '宠物自动饮水机',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '饮水机',
    changeType: '补货',
    changeContent: '从缺货恢复为可售',
    conclusion: '恢复有货 64 件',
    magnitude: '0 件 → 64 件',
    before: '缺货',
    after: '64 件',
    foundAt: '10:58',
    severity: '中',
    severityTone: 'orange',
    systemJudgement: '证据充分',
    systemTone: changeTone('证据充分'),
    userStatus: '已读',
    userTone: userTone('已读'),
    metricLabel: '库存',
    trendKind: 'inventory',
    trend: inventoryTrendPet,
  },
  {
    id: 'change-006',
    productId: 'demo-001',
    storeId: 'demo-store-001',
    objectType: '商品',
    platform: '淘宝',
    productName: '便携式直播补光灯套餐',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '补光灯',
    changeType: '优惠变化',
    changeContent: '优惠门槛不变，优惠金额增加',
    conclusion: '满 120 减 12 → 满 120 减 15，优惠增加 3 元',
    magnitude: '+3 元优惠',
    before: '满 120 减 12',
    after: '满 120 减 15',
    foundAt: '10:44',
    severity: '中',
    severityTone: 'orange',
    systemJudgement: '证据充分',
    systemTone: changeTone('证据充分'),
    userStatus: '未读',
    userTone: userTone('未读'),
    metricLabel: '优惠',
    trendKind: 'promotion',
    trend: [],
    promotionTimeline,
  },
  {
    id: 'change-007',
    productId: 'demo-001',
    storeId: 'demo-store-001',
    objectType: '商品',
    platform: '淘宝',
    productName: '便携式直播补光灯套餐',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '补光灯',
    changeType: '商品图片变化',
    changeContent: '主图从单品白底图换为套装场景图',
    conclusion: '主图版本发生变化',
    magnitude: '第 3 个图片版本',
    before: '白底单品图',
    after: '套装组合场景图',
    foundAt: '09:44',
    severity: '低',
    severityTone: 'blue',
    systemJudgement: '证据充分',
    systemTone: changeTone('证据充分'),
    userStatus: '已忽略',
    userTone: userTone('已忽略'),
    metricLabel: '图片版本',
    trendKind: 'image',
    trend: [],
    imageVersions,
  },
  {
    id: 'change-008',
    productId: null,
    storeId: 'demo-store-001',
    objectType: '店铺',
    platform: '淘宝',
    productName: '蓝海数码配件旗舰店',
    storeName: '蓝海数码配件旗舰店',
    changeType: '店铺新发现商品',
    changeContent: '完整目录扫描中新发现 6 件商品',
    conclusion: '今日新发现 6 件，不等于真实首次上架',
    magnitude: '+6 件',
    before: '前一完整扫描 4 件',
    after: '今日 6 件',
    foundAt: '11:36',
    severity: '中',
    severityTone: 'orange',
    systemJudgement: '待确认',
    systemTone: changeTone('待确认'),
    userStatus: '未读',
    userTone: userTone('未读'),
    metricLabel: '商品动态',
    trendKind: 'store-dynamic',
    trend: [],
    storeTrend: storeDynamicTrend,
  },
  {
    id: 'change-009',
    productId: 'demo-002',
    storeId: 'demo-store-001',
    objectType: '店铺',
    platform: '京东',
    productName: '无线静音蓝牙键盘',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '键盘',
    changeType: '疑似下架',
    changeContent: '单次完整目录扫描缺失',
    conclusion: '疑似下架，不能确认下架',
    magnitude: '连续缺失 1 次',
    before: '上一完整扫描存在',
    after: '本次目录缺失',
    foundAt: '11:32',
    severity: '中',
    severityTone: 'orange',
    systemJudgement: '待确认',
    systemTone: changeTone('待确认'),
    userStatus: '未读',
    userTone: userTone('未读'),
    metricLabel: '上下架证据',
    trendKind: 'listing-evidence',
    trend: [],
    evidenceTimeline: [
      { date: '08-10', label: '首次发现', description: '商品存在于完整目录扫描。', tone: 'green' },
      { date: '08-12', label: '再次存在', description: '上一份完整目录仍能发现该商品。', tone: 'green' },
      { date: '08-13', label: '疑似下架', description: '本次完整扫描缺失，单次缺失只能疑似。', tone: 'orange' },
    ],
  },
  {
    id: 'change-010',
    productId: 'demo-005',
    storeId: 'demo-store-001',
    objectType: '店铺',
    platform: '京东',
    productName: '儿童护眼台灯 Pro',
    storeName: '蓝海数码配件旗舰店',
    thumbnailLabel: '台灯',
    changeType: '确认下架',
    changeContent: '模拟多次复核后确认下架',
    conclusion: '确认下架 1 件',
    magnitude: '连续缺失 3 次',
    before: '07-29 首次发现',
    after: '08-13 模拟确认下架',
    foundAt: '昨天 18:08',
    severity: '高',
    severityTone: 'red',
    systemJudgement: '证据充分',
    systemTone: changeTone('证据充分'),
    userStatus: '已关注',
    userTone: userTone('已关注'),
    metricLabel: '上下架证据',
    trendKind: 'listing-evidence',
    trend: [],
    evidenceTimeline: [
      { date: '07-29', label: '首次发现', description: '商品在完整目录扫描中出现。', tone: 'green' },
      { date: '08-10', label: '再次缺失', description: '连续缺失次数增加。', tone: 'orange' },
      { date: '08-12', label: '复核', description: '模拟商品详情返回不可售。', tone: 'purple' },
      { date: '08-13', label: '确认下架', description: '演示状态进入确认下架。', tone: 'red' },
    ],
  },
];

export const demoTasks: UiDemoTask[] = [
  {
    id: 'TASK-20260813-001',
    productId: 'demo-001',
    productName: '便携式直播补光灯套餐',
    platform: '淘宝',
    plannedAt: '12:00',
    collector: 'Chrome-主账号',
    startedAt: '12:01',
    finishedAt: '12:03',
    status: '采集成功',
    statusTone: 'green',
    summary: '商品有价格变化',
  },
  {
    id: 'TASK-20260813-002',
    productId: 'demo-002',
    productName: '无线静音蓝牙键盘',
    platform: '京东',
    plannedAt: '12:15',
    collector: 'Edge-店铺 2',
    startedAt: '待开始',
    finishedAt: '待完成',
    status: '等待领取',
    statusTone: 'orange',
    summary: '等待在线插件领取',
  },
  {
    id: 'TASK-20260813-003',
    productId: 'demo-003',
    productName: '家用空气炸锅 5L',
    platform: '天猫',
    plannedAt: '11:30',
    collector: '备用采集端',
    startedAt: '11:34',
    finishedAt: '11:40',
    status: '采集失败',
    statusTone: 'red',
    summary: '采集失败，不等于商品无变化',
  },
  {
    id: 'TASK-20260813-004',
    productId: 'demo-004',
    productName: '宠物自动饮水机',
    platform: '天猫',
    plannedAt: '11:00',
    collector: 'Chrome-主账号',
    startedAt: '11:01',
    finishedAt: '11:02',
    status: '采集成功',
    statusTone: 'green',
    summary: '商品没有变化',
  },
  {
    id: 'TASK-20260813-005',
    productId: 'demo-005',
    productName: '儿童护眼台灯 Pro',
    platform: '京东',
    plannedAt: '10:45',
    collector: 'Edge-店铺 2',
    startedAt: '10:46',
    finishedAt: '10:49',
    status: '遇到风控',
    statusTone: 'red',
    summary: '出现验证码或风控，需要人工确认；不进入变化中心。',
  },
];

export const demoNotifications: UiDemoNotification[] = [
  {
    id: 'notice-001',
    type: '价格下降',
    productName: '便携式直播补光灯套餐',
    message: '模拟价格从 ¥139 下降到 ¥129。',
    time: '11:29',
    unread: true,
    tone: 'green',
  },
  {
    id: 'notice-002',
    type: '优惠变化',
    productName: '便携式直播补光灯套餐',
    message: '模拟优惠从满 120 减 12 调整为满 120 减 15。',
    time: '10:52',
    unread: true,
    tone: 'purple',
  },
  {
    id: 'notice-003',
    type: '采集异常',
    productName: '儿童护眼台灯 Pro',
    message: '模拟采集遇到风控，当前不执行真实重试。',
    time: '10:49',
    unread: false,
    tone: 'red',
  },
  {
    id: 'notice-004',
    type: '补货',
    productName: '宠物自动饮水机',
    message: '模拟库存恢复到 64 件。',
    time: '昨天 21:12',
    unread: false,
    tone: 'blue',
  },
];
