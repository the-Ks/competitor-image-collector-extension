import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OnboardingPage } from '../src/pages/OnboardingPage';
import { RuntimeStatusPage } from '../src/pages/RuntimeStatusPage';
import type { DesktopOnboardingSnapshot, OnboardingState } from '../src/desktopBridge';

const mocks = vi.hoisted(() => ({
  getOnboardingSnapshot: vi.fn(),
  saveOnboardingState: vi.fn(),
  confirmFormalWorkspace: vi.fn(),
  startBackend: vi.fn(),
  releaseExtension: vi.fn(),
  openChromeExtensions: vi.fn(),
  openExtensionDirectory: vi.fn(),
  openTaobaoLogin: vi.fn(),
  getConnectorStatus: vi.fn(),
  listBackendProducts: vi.fn(),
  createBackendMonitoringLink: vi.fn(),
}));

vi.mock('../src/desktopBridge', () => ({
  desktopAvailable: true,
  getOnboardingSnapshot: mocks.getOnboardingSnapshot,
  saveOnboardingState: mocks.saveOnboardingState,
  confirmFormalWorkspace: mocks.confirmFormalWorkspace,
  startBackend: mocks.startBackend,
  releaseExtension: mocks.releaseExtension,
  openChromeExtensions: mocks.openChromeExtensions,
  openExtensionDirectory: mocks.openExtensionDirectory,
  openTaobaoLogin: mocks.openTaobaoLogin,
}));

vi.mock('../src/api/localConnector', () => ({
  getConnectorStatus: mocks.getConnectorStatus,
}));

vi.mock('../src/api/products', () => ({
  listBackendProducts: mocks.listBackendProducts,
  createBackendMonitoringLink: mocks.createBackendMonitoringLink,
}));

function onboardingState(overrides: Partial<OnboardingState> = {}): OnboardingState {
  return {
    completed: false,
    current_step: 'service',
    data_decision: '',
    chrome_confirmed: false,
    extension_released: false,
    first_product_confirmed: false,
    ...overrides,
  };
}

function snapshot(overrides: Partial<DesktopOnboardingSnapshot> = {}): DesktopOnboardingSnapshot {
  return {
    mode: 'formal',
    data_dir: 'C:\\Users\\ANON\\AppData\\Local\\Shanghaiguanlan\\data',
    data_status: 'ready',
    formal_data_ready: true,
    data_directory_exists: true,
    database_exists: true,
    layout_marker_exists: true,
    extension_dir: 'C:\\Users\\ANON\\AppData\\Local\\Shanghaiguanlan\\browser-extension',
    extension_installed: true,
    extension_version: '0.2.0',
    chrome_installed: true,
    chrome_path: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    backend_status: 'ready',
    backend_error: null,
    onboarding: onboardingState(),
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  const current = snapshot();
  mocks.getOnboardingSnapshot.mockResolvedValue(current);
  mocks.startBackend.mockResolvedValue(current);
  mocks.confirmFormalWorkspace.mockResolvedValue(current);
  mocks.releaseExtension.mockResolvedValue(current);
  mocks.saveOnboardingState.mockImplementation(async (state: OnboardingState) => ({ ...current, onboarding: state }));
  mocks.getConnectorStatus.mockResolvedValue({
    status: 'connected',
    extension_name: '商海观澜采集伴侣',
    extension_version: '0.2.0',
    expected_extension_version: '0.2.0',
    version_status: 'current',
    taobao_status: 'NOT_VERIFIED',
    last_seen_at: '2026-08-22T00:00:00Z',
  });
  mocks.listBackendProducts.mockResolvedValue({ items: [], page: 1, page_size: 100, total: 0 });
});

describe('M6 Release R3-2 first-run onboarding', () => {
  it('uses the required uncertainty wording when no companion heartbeat exists', async () => {
    const current = snapshot({ onboarding: onboardingState({ current_step: 'connector', chrome_confirmed: true, extension_released: true }) });
    mocks.getOnboardingSnapshot.mockResolvedValue(current);
    mocks.getConnectorStatus.mockResolvedValue({
      status: 'not_detected',
      extension_name: null,
      extension_version: null,
      expected_extension_version: '0.2.0',
      version_status: 'unknown',
      taobao_status: 'NOT_VERIFIED',
      last_seen_at: null,
    });

    render(<OnboardingPage onComplete={vi.fn()} />);

    expect(await screen.findByText('未检测到插件，可能未安装或 Chrome 未启动')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('插件状态：未安装');
    expect(document.body.textContent).not.toContain('Chrome 状态：未启动');
  });

  it('persists the Chrome step after starting an existing formal workspace', async () => {
    const user = userEvent.setup();
    const current = snapshot({ onboarding: onboardingState({ current_step: 'data' }) });
    mocks.getOnboardingSnapshot.mockResolvedValue(current);
    mocks.startBackend.mockResolvedValue(current);
    mocks.saveOnboardingState.mockImplementation(async (state: OnboardingState) => ({ ...current, onboarding: state }));

    render(<OnboardingPage onComplete={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: '继续' }));

    await waitFor(() => expect(mocks.saveOnboardingState).toHaveBeenCalledWith(expect.objectContaining({
      current_step: 'chrome',
      data_decision: 'existing_workspace',
    })));
    expect(await screen.findByRole('heading', { name: '检测 Chrome' })).toBeInTheDocument();
  });

  it('lets migrated users finish with existing products after the companion is connected', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const current = snapshot({
      onboarding: onboardingState({
        current_step: 'product',
        chrome_confirmed: true,
        extension_released: true,
      }),
    });
    mocks.getOnboardingSnapshot.mockResolvedValue(current);
    mocks.saveOnboardingState.mockImplementation(async (state: OnboardingState) => ({ ...current, onboarding: state }));
    mocks.listBackendProducts.mockResolvedValue({ items: [], page: 1, page_size: 100, total: 5 });

    render(<OnboardingPage onComplete={onComplete} />);
    await user.click(await screen.findByRole('button', { name: '使用现有商品并进入工作台' }));

    await waitFor(() => expect(mocks.saveOnboardingState).toHaveBeenCalledWith(expect.objectContaining({
      completed: true,
      current_step: 'product',
      first_product_confirmed: true,
    })));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does not advance past Chrome until Chrome is detected', async () => {
    const current = snapshot({
      chrome_installed: false,
      chrome_path: null,
      onboarding: onboardingState({ current_step: 'chrome' }),
    });
    mocks.getOnboardingSnapshot.mockResolvedValue(current);

    render(<OnboardingPage onComplete={vi.fn()} />);

    expect(await screen.findByRole('button', { name: '已确认，继续' })).toBeDisabled();
  });

  it('restores the previous completed state when plugin reconfiguration is cancelled', async () => {
    const user = userEvent.setup();
    const originalState = onboardingState({
      completed: true,
      current_step: 'product',
      data_decision: 'existing_workspace',
      chrome_confirmed: true,
      extension_released: true,
      first_product_confirmed: true,
    });
    let current = snapshot({ onboarding: originalState });
    mocks.getOnboardingSnapshot.mockImplementation(async () => current);
    mocks.saveOnboardingState.mockImplementation(async (state: OnboardingState) => {
      current = { ...current, onboarding: state };
      return current;
    });

    render(<MemoryRouter><RuntimeStatusPage /></MemoryRouter>);
    await user.click(await screen.findByRole('button', { name: '重新配置插件' }));
    await user.click(await screen.findByRole('button', { name: '返回工作台' }));

    await waitFor(() => expect(mocks.saveOnboardingState).toHaveBeenLastCalledWith(originalState));
    expect(await screen.findByRole('heading', { name: '运行状态' })).toBeInTheDocument();
  });
});
