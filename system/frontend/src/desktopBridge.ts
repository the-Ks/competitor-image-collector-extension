import { invoke } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';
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

export type BackupBusinessCounts = {
  products: number;
  history: number;
  images: number;
  monitoring_targets: number;
  tasks: number;
  changes: number;
};

export type BackupTechnicalDetails = {
  archive_path: string;
  archive_sha256: string;
  database_sha256: string;
  source_mode: string;
  layout_version: string;
  app_version: string;
  format_version: number;
  alembic_revision: string | null;
  error: string | null;
};

export type DataBackupRecord = {
  backup_id: string;
  archive_name: string;
  archive_size: number;
  created_at: string;
  kind: 'manual' | 'automatic' | 'pre_restore' | 'unknown';
  business_counts: BackupBusinessCounts;
  image_file_count: number;
  image_total_size: number;
  integrity_status: 'verified' | 'invalid';
  technical_details: BackupTechnicalDetails;
};

export type DataBackupList = {
  backups: DataBackupRecord[];
  technical_details: {
    backup_directory: string;
    data_mode: 'internal' | 'formal';
  };
};

export type BackupExportResult = {
  backup_id: string;
  file_name: string;
  size: number;
  technical_details: {
    destination: string;
    sha256: string;
  };
};

export type BackupRestoreResult = {
  restored_backup_id: string;
  safety_backup: DataBackupRecord;
  business_counts: BackupBusinessCounts;
};

export function listDataBackups() {
  return invoke<DataBackupList>('list_data_backups');
}

export function createDataBackup() {
  return invoke<DataBackupRecord>('create_data_backup');
}

export function verifyDataBackup(path: string) {
  return invoke<DataBackupRecord>('verify_data_backup', { path });
}

export function exportDataBackup(backupId: string, destination: string) {
  return invoke<BackupExportResult>('export_data_backup', { backupId, destination });
}

export function restoreDataBackup(source: { backupId?: string; path?: string }) {
  return invoke<BackupRestoreResult>('restore_data_backup', {
    backupId: source.backupId ?? null,
    path: source.path ?? null,
  });
}

export async function chooseBackupExportPath(defaultPath: string) {
  return save({
    title: '导出商海观澜备份',
    defaultPath,
    filters: [{ name: '商海观澜备份', extensions: ['guanlan-backup'] }],
  });
}

export async function chooseBackupRestorePath() {
  const selected = await open({
    title: '选择商海观澜备份',
    multiple: false,
    directory: false,
    filters: [{ name: '商海观澜备份', extensions: ['guanlan-backup'] }],
  });
  return Array.isArray(selected) ? selected[0] ?? null : selected;
}
