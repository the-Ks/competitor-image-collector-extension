import { describe, expect, it } from 'vitest';
import { requiresDesktopOnboarding, type DesktopOnboardingSnapshot } from '../src/desktopBridge';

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
    onboarding: {
      completed: true,
      current_step: 'product',
      data_decision: 'existing_workspace',
      chrome_confirmed: true,
      extension_released: true,
      first_product_confirmed: true,
    },
    ...overrides,
  };
}

describe('desktop onboarding gate', () => {
  it('never exposes formal onboarding in an internal build snapshot', () => {
    expect(requiresDesktopOnboarding(snapshot({
      mode: 'internal',
      formal_data_ready: false,
      backend_status: 'stopped',
      onboarding: { ...snapshot().onboarding, completed: false },
    }))).toBe(false);
  });

  it('reopens formal onboarding when data or the owned backend is no longer ready', () => {
    expect(requiresDesktopOnboarding(snapshot({ formal_data_ready: false }))).toBe(true);
    expect(requiresDesktopOnboarding(snapshot({ backend_status: 'stopped' }))).toBe(true);
    expect(requiresDesktopOnboarding(snapshot({ onboarding: { ...snapshot().onboarding, completed: false } }))).toBe(true);
  });

  it('opens the workbench only after formal onboarding and runtime readiness', () => {
    expect(requiresDesktopOnboarding(snapshot())).toBe(false);
  });
});
