import { describe, expect, it } from 'vitest';
import { backendApiUrl, backendAssetUrl } from '../src/api/backendOrigin';

describe('backend URL resolution', () => {
  it('keeps development API requests relative to the Vite host', () => {
    expect(backendApiUrl('/api/v1/products?page=1')).toBe('/api/v1/products?page=1');
    expect(backendAssetUrl('/api/v1/products/1/images/2/content')).toBe('/api/v1/products/1/images/2/content');
    expect(backendAssetUrl(null)).toBeNull();
  });

  it('rejects invalid API paths before they reach fetch', () => {
    expect(() => backendApiUrl('/health')).toThrow('工作台请求地址无效');
  });
});
