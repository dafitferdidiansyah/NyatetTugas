// src/composables/useSettings.ts
import { reactive, watch } from 'vue';
import { storageService } from '../services/storage';

const defaultSettings = {
  matkul: {
    enabled: true,
    remindBeforeMinutes: 15, // Default 15 menit sebelum kelas
  },
  tugas: {
    enabled: true,
    remindBeforeMinutes: 1440,
    repeatInterval: 'hour',
  }
};

// Ambil dari storage, kalau kosong pakai default
const settings = reactive(storageService.get('app_settings', defaultSettings));

// Pantau perubahan, otomatis simpan ke storage kalau user ubah setting
watch(settings, (newVal) => {
  storageService.set('app_settings', newVal);
}, { deep: true });

export function useSettings() {
  return { settings };
}