import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  open: vi.fn(),
  save: vi.fn(),
}));

vi.mock('@tauri-apps/api/core', () => ({ invoke: mocks.invoke }));
vi.mock('@tauri-apps/plugin-dialog', () => ({ open: mocks.open, save: mocks.save }));

import {
  chooseBackupExportPath,
  chooseBackupRestorePath,
  exportDataBackup,
  restoreDataBackup,
  verifyDataBackup,
} from '../src/desktopBridge';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('desktop backup bridge', () => {
  it('uses the versioned backup extension for open and save dialogs', async () => {
    mocks.save.mockResolvedValue('D:\\Exports\\backup.guanlan-backup');
    mocks.open.mockResolvedValue('D:\\Exports\\backup.guanlan-backup');

    await expect(chooseBackupExportPath('backup.guanlan-backup')).resolves.toBe('D:\\Exports\\backup.guanlan-backup');
    await expect(chooseBackupRestorePath()).resolves.toBe('D:\\Exports\\backup.guanlan-backup');

    expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({
      defaultPath: 'backup.guanlan-backup',
      filters: [{ name: '商海观澜备份', extensions: ['guanlan-backup'] }],
    }));
    expect(mocks.open).toHaveBeenCalledWith(expect.objectContaining({
      multiple: false,
      directory: false,
      filters: [{ name: '商海观澜备份', extensions: ['guanlan-backup'] }],
    }));
  });

  it('maps backup actions to Tauri commands without exposing shell arguments', async () => {
    mocks.invoke.mockResolvedValue({});

    await verifyDataBackup('D:\\Exports\\backup.guanlan-backup');
    await exportDataBackup('backup-001', 'D:\\Exports\\backup.guanlan-backup');
    await restoreDataBackup({ backupId: 'backup-001' });
    await restoreDataBackup({ path: 'D:\\Exports\\backup.guanlan-backup' });

    expect(mocks.invoke).toHaveBeenNthCalledWith(1, 'verify_data_backup', {
      path: 'D:\\Exports\\backup.guanlan-backup',
    });
    expect(mocks.invoke).toHaveBeenNthCalledWith(2, 'export_data_backup', {
      backupId: 'backup-001',
      destination: 'D:\\Exports\\backup.guanlan-backup',
    });
    expect(mocks.invoke).toHaveBeenNthCalledWith(3, 'restore_data_backup', {
      backupId: 'backup-001',
      path: null,
    });
    expect(mocks.invoke).toHaveBeenNthCalledWith(4, 'restore_data_backup', {
      backupId: null,
      path: 'D:\\Exports\\backup.guanlan-backup',
    });
  });
});
