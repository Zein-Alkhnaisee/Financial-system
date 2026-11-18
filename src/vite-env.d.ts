/// <reference types="vite/client" />

interface Window {
  reemlinkDesktop?: {
    platform: NodeJS.Platform;
    isDesktop: boolean;
  };
}
