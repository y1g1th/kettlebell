import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yigit.ironatlas3d',
  appName: 'Iron Atlas 3D',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#050811',
  },
  ios: {
    backgroundColor: '#050811',
  },
};

export default config;
