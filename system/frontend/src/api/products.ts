import { backendApiUrl } from './backendOrigin';

export type BackendReviewFields = {
  state: 'PRESENT_WITH_ITEMS' | 'PRESENT_EMPTY' | 'NOT_FOUND' | 'AMBIGUOUS';
  summary_display: string | null;
  visible_contents: string[];
};

export type BackendProductParameter = {
  name: string;
  value: string;
};

export type BackendProductSnapshot = {
  id: number;
  schema_version: string;
  selector_contract_version: string;
  source_captured_at: string;
  server_received_at: string;
  status_formed_at: string;
  last_received_at: string;
  payload_sha256: string;
  semantic_sha256: string | null;
  title: string;
  store: string | null;
  current_price_text: string;
  original_price_text: string | null;
  sales_text: string | null;
  inventory_text: string | null;
  promotion_texts: string[];
  parameters: BackendProductParameter[];
  reviews: BackendReviewFields;
  comparison_context: {
    contract_version: string;
    status: 'KNOWN' | 'UNKNOWN';
  };
};

export type BackendMonitoringStatus = 'NOT_MONITORED' | 'ACTIVE' | 'PAUSED';

export type BackendProductMonitoring = {
  product_id: number;
  status: BackendMonitoringStatus;
  target_id: number | null;
  baseline_snapshot_id: number | null;
  last_compared_snapshot_id: number | null;
  image_baseline_max_id: number | null;
  started_at: string | null;
  paused_at: string | null;
  updated_at: string | null;
  last_error_code: string | null;
};

export type BackendCollectionTaskSummary = {
  id: number;
  status: 'PENDING' | 'LEASED' | 'SUCCEEDED' | 'RETRYABLE_FAILED' | 'BLOCKED' | 'CANCELLED';
  scheduled_for: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  last_error_code: string | null;
};

export type BackendProduct = {
  id: number;
  platform: 'TAOBAO';
  external_product_id: string;
  canonical_url: string;
  last_successful_page_url: string | null;
  first_seen_at: string;
  last_seen_at: string;
  snapshot_count: number;
  cover_image_url: string | null;
  image_count: number;
  image_categories: Record<'main' | 'sku' | 'detail' | 'other', number>;
  monitoring: BackendProductMonitoring;
  collection_task: BackendCollectionTaskSummary | null;
  latest_snapshot: BackendProductSnapshot | null;
};

export type BackendProductImageCategory = 'main' | 'sku' | 'detail' | 'other';

export type BackendProductImage = {
  id: number;
  product_id: number;
  category: BackendProductImageCategory;
  sort_order: number;
  source_url: string | null;
  sha256: string;
  mime_type: 'image/jpeg' | 'image/png' | 'image/webp';
  file_size: number;
  width: number | null;
  height: number | null;
  first_snapshot_id: number | null;
  content_url: string;
  created_at: string;
  updated_at: string;
};

export type BackendChangeType =
  | 'CONTEXT_CHANGED'
  | 'VISIBLE_TEXT_CHANGED'
  | 'CURRENT_PRICE_CHANGED'
  | 'ORIGINAL_PRICE_CHANGED'
  | 'PROMOTION_CHANGED'
  | 'SALES_CHANGED'
  | 'TITLE_CHANGED'
  | 'PARAMETER_ADDED'
  | 'PARAMETER_REMOVED'
  | 'PARAMETER_CHANGED'
  | 'REVIEW_STATE_CHANGED'
  | 'IMAGE_ADDED';

export type BackendProductChangeEvent = {
  id: number;
  product_id: number;
  source: 'SNAPSHOT' | 'IMAGE_UPLOAD';
  previous_snapshot_id: number | null;
  current_snapshot_id: number | null;
  change_type: BackendChangeType;
  field_path: string;
  old_value: string | null;
  new_value: string | null;
  reliable_numeric_delta: string | null;
  numeric_delta_kind: string | null;
  detected_at: string;
  comparison_batch: string;
  product: {
    id: number;
    platform: string;
    external_product_id: string;
    canonical_url: string;
    title: string | null;
    store: string | null;
    cover_image_url: string | null;
  };
};

export type BackendProductListResponse = {
  items: BackendProduct[];
  page: number;
  page_size: number;
  total: number;
};

export type BackendProductSnapshotsResponse = {
  product_id: number;
  items: BackendProductSnapshot[];
  total: number;
};

export type BackendProductImagesResponse = {
  product_id: number;
  items: BackendProductImage[];
  total: number;
  categories: Record<BackendProductImageCategory, number>;
};

export type BackendProductChangesResponse = {
  items: BackendProductChangeEvent[];
  page: number;
  page_size: number;
  total: number;
  change_types: BackendChangeType[];
};

export type BackendCollectionTaskStatus =
  | 'PENDING'
  | 'LEASED'
  | 'SUCCEEDED'
  | 'RETRYABLE_FAILED'
  | 'BLOCKED'
  | 'CANCELLED';

export type BackendCollectionTask = {
  id: number;
  task_type: 'TAOBAO_PRODUCT_SNAPSHOT';
  platform: 'TAOBAO';
  product_id: string;
  target_product_id: string | null;
  product_internal_id: number | null;
  product: {
    id: number | null;
    external_product_id: string;
    title: string | null;
    store: string | null;
  };
  monitoring_target_id: number | null;
  target_url: string;
  collection_scope: {
    product_data: true;
    image_categories: ['MAIN', 'DETAIL'];
  };
  status: BackendCollectionTaskStatus;
  scheduled_for: string;
  available_at: string;
  lease_token: null;
  lease_expires_at: string | null;
  attempt_count: number;
  max_attempts: number;
  last_error_code: string | null;
  last_error_message: string | null;
  result_snapshot_id: number | null;
  result: {
    product_id: string;
    snapshot_id: number | null;
    images: { succeeded: number; failed: number; existing: number };
  } | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

export type BackendCollectionTasksResponse = {
  items: BackendCollectionTask[];
  page: number;
  page_size: number;
  total: number;
};

type RequestOptions = {
  signal?: AbortSignal;
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
};

async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (typeof fetch !== 'function') {
    throw new Error('当前环境暂不支持读取工作台数据');
  }
  const response = await fetch(backendApiUrl(path), {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });
  if (!response.ok) {
    throw new Error(`工作台数据读取失败：${response.status}`);
  }
  return response.json() as Promise<T>;
}

export function listBackendProducts(signal?: AbortSignal) {
  return requestJson<BackendProductListResponse>('/api/v1/products?platform=TAOBAO&page=1&page_size=100', { signal });
}

export function getBackendProduct(productId: number, signal?: AbortSignal) {
  return requestJson<BackendProduct>(`/api/v1/products/${productId}`, { signal });
}

export function listBackendProductSnapshots(productId: number, signal?: AbortSignal) {
  return requestJson<BackendProductSnapshotsResponse>(`/api/v1/products/${productId}/snapshots`, { signal });
}

export function listBackendProductImages(productId: number, signal?: AbortSignal) {
  return requestJson<BackendProductImagesResponse>(`/api/v1/products/${productId}/images`, { signal });
}

export function createBackendProductMonitoring(productId: number, signal?: AbortSignal) {
  return requestJson<BackendProductMonitoring>(`/api/v1/products/${productId}/monitoring`, { method: 'POST', signal });
}

export function updateBackendProductMonitoring(productId: number, status: 'ACTIVE' | 'PAUSED', signal?: AbortSignal) {
  return requestJson<BackendProductMonitoring>(`/api/v1/products/${productId}/monitoring`, {
    method: 'PATCH',
    body: { status },
    signal,
  });
}

export function listBackendChanges(params: { changeType?: string; timeRange?: string; page?: number; pageSize?: number; signal?: AbortSignal } = {}) {
  const search = new URLSearchParams({
    page: String(params.page ?? 1),
    page_size: String(params.pageSize ?? 100),
    time_range: params.timeRange ?? 'all',
  });
  if (params.changeType) search.set('change_type', params.changeType);
  return requestJson<BackendProductChangesResponse>(`/api/v1/changes?${search.toString()}`, { signal: params.signal });
}

export function listBackendProductChanges(productId: number, signal?: AbortSignal) {
  return requestJson<BackendProductChangesResponse>(`/api/v1/products/${productId}/changes?page=1&page_size=100&time_range=all`, { signal });
}

export function listBackendCollectionTasks(params: { status?: string; productId?: number; signal?: AbortSignal } = {}) {
  const search = new URLSearchParams({ page: '1', page_size: '100' });
  if (params.status) search.set('status', params.status);
  if (params.productId) search.set('product_id', String(params.productId));
  return requestJson<BackendCollectionTasksResponse>(`/api/v1/collection-tasks?${search.toString()}`, { signal: params.signal });
}

export function createBackendProductCollectionTask(productId: number, signal?: AbortSignal) {
  return requestJson<{ created: boolean; task: BackendCollectionTask }>(`/api/v1/products/${productId}/collection-tasks`, {
    method: 'POST',
    body: {},
    signal,
  });
}

export function createBackendMonitoringLink(targetUrl: string, signal?: AbortSignal) {
  return requestJson<{ created: boolean; task: BackendCollectionTask }>('/api/v1/products/monitoring-links', {
    method: 'POST',
    body: { target_url: targetUrl },
    signal,
  });
}

export function cancelBackendCollectionTask(taskId: number, signal?: AbortSignal) {
  return requestJson<{ status: BackendCollectionTaskStatus; task: BackendCollectionTask }>(`/api/v1/collection-tasks/${taskId}/cancel`, {
    method: 'POST',
    body: {},
    signal,
  });
}

export function retryBackendCollectionTask(taskId: number, signal?: AbortSignal) {
  return requestJson<{ status: BackendCollectionTaskStatus; task: BackendCollectionTask }>(`/api/v1/collection-tasks/${taskId}/retry`, {
    method: 'POST',
    body: {},
    signal,
  });
}
