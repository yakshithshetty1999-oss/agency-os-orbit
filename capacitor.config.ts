
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.crmos.app',
  appName: 'CRM OS',
  webDir: 'dist',
  server: {
    url: 'https://agency-os-orbit.lovable.app',
    cleartext: false
  }
};

export default config;
