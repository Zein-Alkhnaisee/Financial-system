import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('reemlinkDesktop', {
  platform: process.platform,
  isDesktop: true,
});
