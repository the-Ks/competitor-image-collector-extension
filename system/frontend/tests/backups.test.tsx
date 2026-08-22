import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BackupsPage } from '../src/pages/BackupsPage';
import type { DataBackupRecord } from '../src/desktopBridge';

const mocks = vi.hoisted(() => ({
  listDataBackups: vi.fn(),
  createDataBackup: vi.fn(),
  chooseBackupExportPath: vi.fn(),
  exportDataBackup: vi.fn(),
  chooseBackupRestorePath: vi.fn(),
  verifyDataBackup: vi.fn(),
  restoreDataBackup: vi.fn(),
}));

vi.mock('../src/desktopBridge', () => ({
  listDataBackups: mocks.listDataBackups,
  createDataBackup: mocks.createDataBackup,
  chooseBackupExportPath: mocks.chooseBackupExportPath,
  exportDataBackup: mocks.exportDataBackup,
  chooseBackupRestorePath: mocks.chooseBackupRestorePath,
  verifyDataBackup: mocks.verifyDataBackup,
  restoreDataBackup: mocks.restoreDataBackup,
}));

function backupRecord(overrides: Partial<DataBackupRecord> = {}): DataBackupRecord {
  return {
    backup_id: 'backup-20260822-001',
    archive_name: 'shanghaiguanlan-20260822-001.guanlan-backup',
    archive_size: 3_145_728,
    created_at: '2026-08-22T08:30:00Z',
    kind: 'manual',
    business_counts: {
      products: 12,
      history: 48,
      images: 35,
      monitoring_targets: 8,
      tasks: 21,
      changes: 14,
    },
    image_file_count: 35,
    image_total_size: 2_097_152,
    integrity_status: 'verified',
    technical_details: {
      archive_path: 'C:\\Users\\ANON\\AppData\\Local\\Shanghaiguanlan\\backups\\backup.guanlan-backup',
      archive_sha256: 'archive-sha256-value',
      database_sha256: 'database-sha256-value',
      source_mode: 'internal',
      layout_version: '1',
      app_version: '0.2.0',
      format_version: 1,
      alembic_revision: '202608210001',
      error: null,
    },
    ...overrides,
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <BackupsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  const backup = backupRecord();
  mocks.listDataBackups.mockResolvedValue({
    backups: [backup],
    technical_details: {
      backup_directory: 'C:\\Users\\ANON\\AppData\\Local\\Shanghaiguanlan\\backups',
      data_mode: 'internal',
    },
  });
  mocks.createDataBackup.mockResolvedValue(backup);
  mocks.chooseBackupExportPath.mockResolvedValue('D:\\Exports\\backup.guanlan-backup');
  mocks.exportDataBackup.mockResolvedValue({
    backup_id: backup.backup_id,
    file_name: 'backup.guanlan-backup',
    size: backup.archive_size,
    technical_details: { destination: 'D:\\Exports\\backup.guanlan-backup', sha256: 'export-sha256' },
  });
  mocks.chooseBackupRestorePath.mockResolvedValue('D:\\Exports\\backup.guanlan-backup');
  mocks.verifyDataBackup.mockResolvedValue(backup);
  mocks.restoreDataBackup.mockResolvedValue({
    restored_backup_id: backup.backup_id,
    safety_backup: backupRecord({
      backup_id: 'pre-restore-001',
      archive_name: 'pre-restore-001.guanlan-backup',
      kind: 'pre_restore',
    }),
    business_counts: backup.business_counts,
  });
});

describe('M6 Release R3-3 local backups', () => {
  it('shows customer counts while keeping hashes and paths in technical details', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: '本机数据备份' })).toBeInTheDocument();
    expect(screen.getAllByText('12').length).toBeGreaterThan(0);
    expect(screen.getAllByText('48').length).toBeGreaterThan(0);
    expect(screen.getByText('35')).toBeInTheDocument();
    expect(screen.queryByText('archive-sha256-value')).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain('AppData\\Local\\Shanghaiguanlan\\backups');

    await user.click(screen.getByRole('button', { name: /查看 .* 技术详情/ }));

    expect(screen.getByRole('dialog', { name: '备份技术详情' })).toBeInTheDocument();
    expect(screen.getByText('archive-sha256-value')).toBeInTheDocument();
    expect(screen.getByText(/AppData\\Local\\Shanghaiguanlan\\backups/)).toBeInTheDocument();
  });

  it('creates and refreshes a fully verified local backup', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('已校验');

    await user.click(screen.getByRole('button', { name: '立即备份' }));

    await waitFor(() => expect(mocks.createDataBackup).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mocks.listDataBackups).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('本机备份已创建并通过完整性校验。')).toBeInTheDocument();
  });

  it('exports a verified backup to the path selected by the customer', async () => {
    const user = userEvent.setup();
    const backup = backupRecord();
    renderPage();
    await screen.findByText('已校验');

    await user.click(screen.getByRole('button', { name: /导出 .* 备份/ }));

    await waitFor(() => expect(mocks.chooseBackupExportPath).toHaveBeenCalledWith(backup.archive_name));
    await waitFor(() => expect(mocks.exportDataBackup).toHaveBeenCalledWith(
      backup.backup_id,
      'D:\\Exports\\backup.guanlan-backup',
    ));
    expect(await screen.findByText('备份已导出为 backup.guanlan-backup。')).toBeInTheDocument();
  });

  it('requires confirmation and creates a safety backup before local restore', async () => {
    const user = userEvent.setup();
    const backup = backupRecord();
    renderPage();
    await screen.findByText('已校验');

    await user.click(screen.getByRole('button', { name: /恢复 .* 备份/ }));

    expect(screen.getByRole('dialog', { name: '确认恢复备份' })).toBeInTheDocument();
    expect(screen.getByText('工作台将在恢复期间暂停写入')).toBeInTheDocument();
    expect(mocks.restoreDataBackup).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: '确认恢复' }));

    await waitFor(() => expect(mocks.restoreDataBackup).toHaveBeenCalledWith({ backupId: backup.backup_id }));
    expect(await screen.findByText(/恢复前数据已自动保存为 pre-restore-001\.guanlan-backup/)).toBeInTheDocument();
  });

  it('validates an exported backup before allowing external restore', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('已校验');

    await user.click(screen.getByRole('button', { name: '选择备份恢复' }));

    await waitFor(() => expect(mocks.verifyDataBackup).toHaveBeenCalledWith('D:\\Exports\\backup.guanlan-backup'));
    expect(screen.getByRole('dialog', { name: '确认恢复备份' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '确认恢复' }));
    await waitFor(() => expect(mocks.restoreDataBackup).toHaveBeenCalledWith({ path: 'D:\\Exports\\backup.guanlan-backup' }));
  });
});
