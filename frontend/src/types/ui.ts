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
