import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kgbb.clouddocs',
  appName: '烤个堡堡',
  webDir: 'dist',
  server: {
    url: 'http://156.239.236.104:3002',
    cleartext: true
  }
};

export default config;
