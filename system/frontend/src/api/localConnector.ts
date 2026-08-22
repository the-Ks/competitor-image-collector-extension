import { backendApiUrl } from './backendOrigin';

export type ConnectorTaobaoStatus = 'NOT_VERIFIED' | 'AVAILABLE' | 'LOGIN_EXPIRED';

export type ConnectorStatus = {
  status: 'connected' | 'not_detected';
  extension_name: string | null;
  extension_version: string | null;
  expected_extension_version: string;
  version_status: 'current' | 'outdated' | 'unknown';
  taobao_status: ConnectorTaobaoStatus;
  last_seen_at: string | null;
};

export async function getConnectorStatus(signal?: AbortSignal): Promise<ConnectorStatus> {
  const response = await fetch(backendApiUrl('/api/v1/local-connector/status'), {
    method: 'GET',
    credentials: 'omit',
    signal,
  });
  if (!response.ok) {
    throw new Error('本机服务暂不可用');
  }
  return response.json() as Promise<ConnectorStatus>;
}
