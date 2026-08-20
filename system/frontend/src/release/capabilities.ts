type FirstReleaseCapabilityDefinition = {
  enabled: boolean;
  retiredRoutePatterns?: readonly string[];
};

export const firstReleaseCapabilities = {
  dashboard: { enabled: true },
  productMonitoring: { enabled: true },
  changes: { enabled: true },
  collectionTasks: { enabled: true },
  storeMonitoring: { enabled: false, retiredRoutePatterns: ['/stores', '/stores/*'] },
  notifications: { enabled: false, retiredRoutePatterns: ['/notifications', '/notifications/*'] },
  settings: { enabled: false, retiredRoutePatterns: ['/settings', '/settings/*'] },
  account: { enabled: false, retiredRoutePatterns: ['/account', '/account/*'] },
  demoAuthentication: { enabled: false, retiredRoutePatterns: ['/login', '/login/*'] },
} as const satisfies Record<string, FirstReleaseCapabilityDefinition>;

export type FirstReleaseCapability = keyof typeof firstReleaseCapabilities;

export function isFirstReleaseCapabilityEnabled(capability: FirstReleaseCapability) {
  return firstReleaseCapabilities[capability].enabled;
}

export const disabledFirstReleaseRoutePatterns = Object.values(firstReleaseCapabilities).flatMap((capability) => (
  capability.enabled ? [] : (capability.retiredRoutePatterns ?? [])
));
