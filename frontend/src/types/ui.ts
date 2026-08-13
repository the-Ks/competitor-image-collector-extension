export type Tone = 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'gray';

export type DemoPlatform = '淘宝' | '天猫' | '京东' | '拼多多';

export type DemoProductStatus = '监控中' | '等待采集' | '采集异常' | '已暂停';

export type DemoChangeType = '价格' | '优惠' | '库存' | '主图' | '详情图';

export type DemoChangeStatus = '未处理' | '待确认' | '已处理';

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
  demoLink: string;
  currentPrice: string;
  monitorFields: DemoChangeType[];
  lastCollectedAt: string;
  nextRunAt: string;
  status: DemoProductStatus;
  statusTone: Tone;
  stockText: string;
  couponText: string;
  priceTrend: number[];
};

export type UiDemoChange = {
  id: string;
  productId: string;
  platform: DemoPlatform;
  productName: string;
  changeType: DemoChangeType;
  changeContent: string;
  before: string;
  after: string;
  foundAt: string;
  status: DemoChangeStatus;
  statusTone: Tone;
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

export type UiTrendRange = '近 7 天' | '近 30 天' | '近 90 天';
