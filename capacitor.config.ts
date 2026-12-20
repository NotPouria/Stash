import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.notpouria.stash',
  appName: 'Stash',
  webDir: 'dist',
  backgroundColor: '#090607',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#090607',
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'DARK',
    },
  },
};

export default config;
