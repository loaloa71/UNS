const config = {
  appId: 'com.uns.prayerlock',
  appName: 'أُنْس | UNS',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0D4F3C',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#0D4F3C',
      // Guaranteed built-in fallback sound in android/app/src/main/res/raw/adhan.mp3
      // Optional per-muezzin audio files in the same folder:
      // adhan_ali_mulla.mp3, adhan_madinah.mp3, adhan_afasy.mp3,
      // adhan_abdulbasit.mp3, adhan_minshawi.mp3
      sound: 'adhan.mp3',
    },
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0D4F3C',
  },
};

export default config;
