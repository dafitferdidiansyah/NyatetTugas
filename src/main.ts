import { createApp } from 'vue'
import App from './App.vue'
import router from './router';

import { IonicVue } from '@ionic/vue';
import { Capacitor } from '@capacitor/core';
import { defineCustomElements as jeepSqlite } from 'jeep-sqlite/loader';
import { databaseService } from './services/database';

import '@ionic/vue/css/core.css';
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';
import '@ionic/vue/css/palettes/dark.system.css';
import './theme/variables.css';

const app = createApp(App)
  .use(IonicVue)
  .use(router);

// 1. Injeksi jeep-sqlite secepat mungkin untuk browser (Web)
if (Capacitor.getPlatform() === 'web') {
  jeepSqlite(window);
  window.addEventListener('DOMContentLoaded', () => {
    const jeepEl = document.createElement('jeep-sqlite');
    document.body.appendChild(jeepEl);
  });
}

// 2. Tunggu router siap, lalu paksa jalan
router.isReady().then(async () => {
  try {
    if (Capacitor.getPlatform() === 'web') {
      // Pastikan elemen sudah dirender browser sebelum lanjut
      await customElements.whenDefined('jeep-sqlite');
    }
    // Coba nyalakan database
    await databaseService.initializeDatabase();
  } catch (err) {
    console.error("Oops, Database gagal loading:", err);
  } finally {
    // ANTI BLANK SCREEN: Apapun yang terjadi (Sukses/Gagal), UI TETAP MUNCUL!
    app.mount('#app');
  }
});