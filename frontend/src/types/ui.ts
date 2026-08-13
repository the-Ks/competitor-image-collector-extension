export type Tone = 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'gray';

export type DemoPlatform = '淘宝' | '天猫' | '京东';

export type DemoProductStatus = '监控中' | '等待采集' | '采集异常' | '已暂停';

export type DemoChangeType =
  | '降价'
  | '涨价'
  | '优惠变化'
  | '库存减少'
  | '缺货'
  | '补货'
  | '商品图片变化'
  | '店铺新发现商品'
  | '疑似下架'
  | '确认下架'
  | '店铺在售商品数量变化';

export type DemoSystemJudgement = '证据充分' | '待确认' | '扫描不完整，不生成结论';

export type DemoUserChangeStatus = '未读' | '已读' | '已关注' | '已忽略';

export type DemoSeverity = '高' | '中' | '低';

export type DemoTaskStatus =
  | '等待领取'
  | '采集中'
  | '采集成功'
  | '采集失败'
  | '遇到风控'
  | '需要人工处理'
  | '已超时';

export type DemoStoreStatus = '监控中' | '等待首次扫描' | '扫描异常' | '已暂停';

export type DemoStoreScanResult = '完整' | '不完整' | '等待扫描' | '遇到风控';

export type DemoStoreEventType =
  | '新发现商品'
  | '疑似下架'
  | '确认下架'
  | '商品缺货'
  | '商品补货'
  | '扫描不完整'
  | '遇到风控';

export type DemoStoreProductDirectoryStatus = '在售' | '新发现' | '疑似下架' | '确认下架' | '待确认';

export type DemoStoreStockStatus = '可售' | '缺货' | '补货' | '库存不确定';

export type DemoStoreConfirmStatus = '待确认' | '已确认' | '无需处理' | '未判定';

export type UiDemoProduct = {
  id: string;
  title: string;
  platform: DemoPlatform;
  storeId: string;
  storeName: string;
  demoLink: string;
  thumbnailLabel: string;
  currentPrice: string;
  monitorFields: string[];
  lastCollectedAt: string;
  nextRunAt: string;
  status: DemoProductStatus;
  statusTone: Tone;
  stockText: string;
  couponText: string;
  priceTrend: number[];
  priceHistory: UiDemoTrendPoint[];
  displayedSalesHistory: UiDemoTrendPoint[];
  salesDeltaHistory: UiDemoTrendPoint[];
  inventoryHistory: UiDemoTrendPoint[];
  promotionTimeline: UiDemoPromotionPoint[];
  imageVersions: UiDemoImageVersion[];
  statusTimeline: UiDemoEvidenceStep[];
};

export type UiDemoTrendPoint = {
  date: string;
  value: number | null;
  reliable: boolean;
  note?: string;
};

export type UiDemoPromotionPoint = {
  date: string;
  text: string;
  threshold: number | null;
  discount: number | null;
  note: string;
};

export type UiDemoImageVersion = {
  date: string;
  label: string;
  tone: Tone;
};

export type UiDemoEvidenceStep = {
  date: string;
  label: string;
  description: string;
  tone: Tone;
};

export type UiDemoChange = {
  id: string;
  productId: string | null;
  storeId: string | null;
  objectType: '商品' | '店铺';
  platform: DemoPlatform;
  productName: string;
  storeName: string;
  thumbnailLabel?: string;
  changeType: DemoChangeType;
  changeContent: string;
  conclusion: string;
  magnitude: string;
  before: string;
  after: string;
  foundAt: string;
  severity: DemoSeverity;
  severityTone: Tone;
  systemJudgement: DemoSystemJudgement;
  systemTone: Tone;
  userStatus: DemoUserChangeStatus;
  userTone: Tone;
  metricLabel: string;
  trendKind: 'price' | 'inventory' | 'promotion' | 'image' | 'store-dynamic' | 'listing-evidence';
  trend: UiDemoTrendPoint[];
  storeTrend?: Record<string, UiDemoTrendPoint[]>;
  promotionTimeline?: UiDemoPromotionPoint[];
  imageVersions?: UiDemoImageVersion[];
  evidenceTimeline?: UiDemoEvidenceStep[];
};

export type UiDemoTask = {
  id: string;
  productId: string;
  productName: string;
  platform: DemoPlatform;
  plannedAt: string;
  collector: string;
  startedAt: string;
  finishedAt: string;
  status: DemoTaskStatus;
  statusTone: Tone;
  summary: string;
};

export type UiDemoStoreSummary = {
  monitoredStores: string;
  completedScansToday: string;
  newProducts: string;
  suspectedRemoved: string;
  confirmedRemoved: string;
  outOfStock: string;
  restocked: string;
  abnormalScans: string;
};

export type UiDemoStoreScan = {
  id: string;
  scannedAt: string;
  completeness: DemoStoreScanResult;
  totalProducts: number;
  newProducts: number | null;
  suspectedRemoved: number | null;
  confirmedRemoved: number | null;
  outOfStock: number | null;
  restocked: number | null;
  note: string;
};

export type UiDemoStoreEvent = {
  id: string;
  storeId: string;
  productId: string | null;
  productName: string;
  platform: DemoPlatform;
  type: DemoStoreEventType;
  foundAt: string;
  basis: string;
  status: DemoStoreConfirmStatus;
  statusTone: Tone;
};

export type UiDemoStoreProduct = {
  id: string;
  productId: string | null;
  name: string;
  displayCode: string;
  directoryStatus: DemoStoreProductDirectoryStatus;
  directoryTone: Tone;
  stockStatus: DemoStoreStockStatus;
  stockTone: Tone;
  firstSeenAt: string;
  lastSeenAt: string;
  missingCount: number;
  latestChange: string;
};

export type UiDemoStore = {
  id: string;
  name: string;
  platform: DemoPlatform;
  demoLink: string;
  status: DemoStoreStatus;
  statusTone: Tone;
  activeProducts: number;
  newProducts: number | null;
  suspectedRemoved: number | null;
  confirmedRemoved: number | null;
  outOfStock: number | null;
  restocked: number | null;
  lastScanAt: string;
  nextScanAt: string;
  scanResult: DemoStoreScanResult;
  scanTone: Tone;
  hasPendingChanges: boolean;
  currentRecordedProducts: number;
  scanCompletenessText: string;
  scanIssue?: string;
  scans: UiDemoStoreScan[];
  products: UiDemoStoreProduct[];
  events: UiDemoStoreEvent[];
};

export type UiDemoCollector = {
  id: string;
  name: string;
  status: '在线' | '离线';
  statusTone: Tone;
  lastSync: string;
  queue: number;
};

export type UiDemoNotification = {
  id: string;
  type: '价格下降' | '优惠变化' | '缺货' | '补货' | '图片变化' | '采集异常';
  productName: string;
  message: string;
  time: string;
  unread: boolean;
  tone: Tone;
};

export type UiTrendRange = '近3天' | '近7天' | '近30天';

export type StoreComparisonMode = 'yesterday' | 'avg3' | 'avg7';

export type StoreComparisonMetric = 'newProducts' | 'suspectedRemoved' | 'confirmedRemoved' | 'outOfStock' | 'restocked';

export type UiDemoDashboardEventType = '价格变化' | '平台展示销量变化' | '优惠变化' | '库存变化' | '图片变化';

export type UiDemoDashboardTrendItem = {
  id: string;
  type: UiDemoDashboardEventType;
  productId: string;
  productName: string;
  storeName: string;
  platform: DemoPlatform;
  summary: string;
};

export type UiDemoDashboardTrendDay = {
  date: string;
  reliable: boolean;
  note?: string;
  events: Record<UiDemoDashboardEventType, number>;
  items: UiDemoDashboardTrendItem[];
};
