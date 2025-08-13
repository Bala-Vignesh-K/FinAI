import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moneypal.app',
  appName: 'MoneyPal',
  webDir: 'dist',
  server: {
    url: 'https://www.moneypal.co.in',
    androidScheme: 'https',
    cleartext: false,
    allowNavigation: [
      'moneypal.co.in',
      'www.moneypal.co.in',
      '*.moneypal.co.in',
      'https://moneypal.co.in',
      'https://www.moneypal.co.in',
      'https://*.moneypal.co.in',
      'https://accounts.google.com',
      'https://oauth2.googleapis.com'
    ]
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#000000',
      showSpinner: true,
      spinnerColor: '#999999'
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#000000'
    }
  }
};

export default config;
