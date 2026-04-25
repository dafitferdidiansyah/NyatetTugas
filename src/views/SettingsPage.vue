<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Pengaturan</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content color="light">
      
      <ion-list inset>
        <ion-list-header>
          <ion-label color="danger">Pengingat Tugas (Teror)</ion-label>
        </ion-list-header>
        
        <ion-item>
          <ion-icon :icon="notificationsOutline" slot="start" color="danger"></ion-icon>
          <ion-label>Aktifkan Teror Tugas</ion-label>
          <ion-toggle v-model="settings.tugas.enabled" slot="end" color="danger"></ion-toggle>
        </ion-item>
        
        <ion-item :disabled="!settings.tugas.enabled">
          <ion-icon :icon="timeOutline" slot="start" color="medium"></ion-icon>
          <ion-label>Ingatkan Pada</ion-label>
          <ion-select v-model="settings.tugas.remindBeforeMinutes" slot="end" interface="popover">
            <ion-select-option :value="60">1 Jam Sebelum</ion-select-option>
            <ion-select-option :value="720">12 Jam Sebelum</ion-select-option>
            <ion-select-option :value="1440">H-1 (1 Hari) Sebelum</ion-select-option>
            <ion-select-option :value="4320">H-3 (3 Hari) Sebelum</ion-select-option>
          </ion-select>
        </ion-item>

        <ion-item :disabled="!settings.tugas.enabled" lines="none">
          <ion-icon :icon="repeatOutline" slot="start" color="medium"></ion-icon>
          <ion-label>Ulangi Teror Setiap</ion-label>
          <ion-select v-model="settings.tugas.repeatInterval" slot="end" interface="popover">
            <ion-select-option value="minute">1 Menit (Gila)</ion-select-option>
            <ion-select-option value="hour">1 Jam (Normal)</ion-select-option>
            <ion-select-option value="day">1 Hari (Sabar)</ion-select-option>
          </ion-select>
        </ion-item>
      </ion-list>

      <ion-list inset>
        <ion-list-header>
          <ion-label color="primary">Pengingat Mata Kuliah</ion-label>
        </ion-list-header>
        
        <ion-item>
          <ion-icon :icon="schoolOutline" slot="start" color="primary"></ion-icon>
          <ion-label>Aktifkan Alarm Matkul</ion-label>
          <ion-toggle v-model="settings.matkul.enabled" slot="end" color="primary"></ion-toggle>
        </ion-item>
        
        <ion-item :disabled="!settings.matkul.enabled" lines="none">
          <ion-icon :icon="alarmOutline" slot="start" color="medium"></ion-icon>
          <ion-label>Ingatkan Pada</ion-label>
          <ion-select v-model="settings.matkul.remindBeforeMinutes" slot="end" interface="popover">
            <ion-select-option :value="5">5 Menit Sebelum</ion-select-option>
            <ion-select-option :value="15">15 Menit Sebelum</ion-select-option>
            <ion-select-option :value="30">30 Menit Sebelum</ion-select-option>
            <ion-select-option :value="60">1 Jam Sebelum</ion-select-option>
          </ion-select>
        </ion-item>
      </ion-list>

      <div class="ion-padding" style="margin-top: -10px;">
        <ion-button expand="block" fill="outline" color="medium" @click="testNotification" :disabled="!settings.tugas.enabled">
          <ion-icon :icon="bugOutline" slot="start"></ion-icon>
          Tes Notifikasi Teror
        </ion-button>
        <p class="ion-text-center" style="color: #888; font-size: 12px; margin-top: 15px; padding: 0 10px;">
          *Jika notifikasi telat/tidak muncul, pastikan izin aplikasi di setelan HP sudah nyala dan matikan penghemat baterai (Battery Saver) untuk aplikasi ini.
        </p>
      </div>

    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent,
  IonList, IonListHeader, IonItem, IonLabel, IonToggle,
  IonSelect, IonSelectOption, IonIcon, IonButton, toastController
} from '@ionic/vue';
import { 
  notificationsOutline, timeOutline, repeatOutline, 
  schoolOutline, alarmOutline, bugOutline 
} from 'ionicons/icons';
import { useSettings } from '../composables/useSettings';
import { useNotifications } from '../composables/useNotifications';

const { settings } = useSettings();
const { scheduleTaskNotif } = useNotifications();

// Di src/views/SettingsPage.vue pada fungsi testNotification:

const testNotification = async () => {
  const futureDate = new Date(Date.now() + (settings.tugas.remindBeforeMinutes * 60000) + 10000);
  
  const dummyTask = {
    id: 99999999, // UBAH INI: Gunakan ID statis, JANGAN Math.random()
    title: 'TUGAS TESTING APLIKASI',
    dueDate: futureDate.toISOString()
  };

  await scheduleTaskNotif(dummyTask);
  
  const toast = await toastController.create({
    message: 'Memproses tes... Tunggu sekitar 10 detik (Jangan tutup aplikasi).',
    duration: 3500,
    color: 'dark'
  });
  toast.present();
};
</script>