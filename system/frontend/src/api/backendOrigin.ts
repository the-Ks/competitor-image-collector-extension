declare const __GUANLAN_BACKEND_ORIGIN__: string;
declare const __GUANLAN_DESKTOP_APP__: boolean;

const backendOrigin = __GUANLAN_BACKEND_ORIGIN__.replace(/\/+$/, '');
const localApiPath = /^\/api\/v1\//;

export function backendApiUrl(path: string) {
  if (!localApiPath.test(path)) {
    throw new Error('工作台请求地址无效');
  }
  return `${backendOrigin}${path}`;
}

export function backendAssetUrl(path: string | null) {
  if (!path) return null;
  if (!localApiPath.test(path)) {
    return backendOrigin ? null : path;
  }
  return backendApiUrl(path);
}

export function isDesktopBuild() {
  return __GUANLAN_DESKTOP_APP__;
}
