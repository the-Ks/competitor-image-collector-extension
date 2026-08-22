import { invoke } from '@tauri-apps/api/core';
import { isDesktopBuild } from './api/backendOrigin';
import type { ConnectorStatus } from './api/localConnector';

export type OnboardingState = {
  completed: boolean;
  current_step: string;
  data_decision: string;
  chrome_confirmed: boolean;
  extension_released: boolean;
  first_product_confirmed: boolean;
};

export type DesktopOnboardingSnapshot = {
  mode: 'internal' | 'formal';
  data_dir: string;
  data_status: 'ready' | 'workspace_created' | 'missing' | 'invalid';
  formal_data_ready: boolean;
  data_directory_exists: boolean;
  database_exists: boolean;
  layout_marker_exists: boolean;
  extension_dir: string;
  extension_installed: boolean;
  extension_version: string | null;
  chrome_installed: boolean;
  chrome_path: string | null;
  backend_status: 'ready' | 'starting' | 'stopped';
  backend_error: string | null;
  onboarding: OnboardingState;
};

export const desktopAvailable = isDesktopBuild();

export function requiresDesktopOnboarding(snapshot: DesktopOnboardingSnapshot) {
  return snapshot.mode === 'formal'
    && (
      !snapshot.onboarding.completed
      || !snapshot.onboarding.chrome_confirmed
      || !snapshot.onboarding.extension_released
      || !snapshot.onboarding.first_product_confirmed
      || !snapshot.formal_data_ready
      || snapshot.backend_status !== 'ready'
    );
}

export function getOnboardingSnapshot() {
  return invoke<DesktopOnboardingSnapshot>('get_onboarding_snapshot');
}

export function saveOnboardingState(state: OnboardingState) {
  return invoke<DesktopOnboardingSnapshot>('save_onboarding_state', { state });
}

export function confirmFormalWorkspace() {
  return invoke<DesktopOnboardingSnapshot>('confirm_formal_workspace');
}

export function startBackend() {
  return invoke<DesktopOnboardingSnapshot>('start_backend');
}

export function releaseExtension() {
  return invoke<DesktopOnboardingSnapshot>('release_extension');
}

export function openChromeExtensions() {
  return invoke<void>('open_chrome_extensions');
}

export function openExtensionDirectory() {
  return invoke<void>('open_extension_directory');
}

export function openTaobaoLogin() {
  return invoke<void>('open_taobao_login');
}

export type RuntimeStatus = {
  snapshot: DesktopOnboardingSnapshot | null;
  connector: ConnectorStatus | null;
};
