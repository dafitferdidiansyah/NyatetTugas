<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Dashboard Statistik</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      
      <div class="stats-section" v-if="urgentTasks.length > 0">
        <h3>Emergency Task</h3>
        <ion-list class="stats-list">
          <ion-item v-for="task in urgentTasks" :key="task.id" lines="none" class="urgent-item">
            <ion-icon :icon="warningOutline" slot="start" color="danger"></ion-icon>
            <ion-label>
              <h2 style="font-weight: bold; color: var(--ion-color-danger);">{{ task.title }}</h2>
              <p>{{ getCourseName(task.courseId) }}</p>
            </ion-label>
            <ion-badge slot="end" color="danger">
              {{ getDeadlineStatus(task.dueDate).label }}
            </ion-badge>
          </ion-item>
        </ion-list>
      </div>

      <div class="stats-section ion-margin-top">
        <h3>Progres Tugas</h3>
        <ion-card class="progress-card">
          <ion-card-content>
            <div class="progress-info">
              <div class="progress-text">
                <h1>{{ completionRate }}%</h1>
                <p>Tugas Selesai</p>
              </div>
              <div class="progress-numbers">
                <ion-badge color="success">{{ doneCount }} Completed</ion-badge>
                <ion-badge color="warning">{{ pendingCount }} Pending</ion-badge>
              </div>
            </div>
            <div class="progress-bar-container">
              <div class="progress-fill" :style="{ width: completionRate + '%' }"></div>
            </div>
          </ion-card-content>
        </ion-card>
      </div>

      <div class="stats-section ion-margin-top">
        <h3>Beban Mata Kuliah</h3>
        <ion-list class="stats-list">
          <ion-item v-for="stat in courseStats" :key="stat.name" lines="none">
            <ion-icon :icon="bookOutline" slot="start" color="primary"></ion-icon>
            <ion-label>
              <h2>{{ stat.name }}</h2>
              <p>{{ stat.count }} Tugas Total</p>
            </ion-label>
            <ion-note slot="end" color="primary">{{ stat.pending }} Pending</ion-note>
          </ion-item>
          <ion-item v-if="courseStats.length === 0" lines="none">
            <p class="empty-text">Belum ada data matkul.</p>
          </ion-item>
        </ion-list>
      </div>

      <div class="stats-section ion-margin-top">
        <h3>Distribusi Prioritas</h3>
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col size="4">
              <div class="prio-box prio-high">
                <small>Tinggi</small>
                <h2>{{ priorityStats.high }}</h2>
              </div>
            </ion-col>
            <ion-col size="4">
              <div class="prio-box prio-med">
                <small>Sedang</small>
                <h2>{{ priorityStats.med }}</h2>
              </div>
            </ion-col>
            <ion-col size="4">
              <div class="prio-box prio-low">
                <small>Rendah</small>
                <h2>{{ priorityStats.low }}</h2>
              </div>
            </ion-col>
          </ion-row>
        </ion-grid>
      </div>

      <div class="ion-margin-top">
        <h3>Sistem & Backup</h3>
        <ion-list class="settings-list">
          <ion-item button @click="exportDataNative" lines="full">
            <ion-icon :icon="downloadOutline" slot="start" color="primary"></ion-icon>
            <ion-label>
              <h2>Export JSON</h2>
              <p>Simpan backup ke Documents</p>
            </ion-label>
          </ion-item>
          <ion-item button @click="triggerImport" lines="full">
            <input type="file" ref="fileInput" style="display: none" accept=".json" @change="handleImport" />
            <ion-icon :icon="cloudUploadOutline" slot="start" color="primary"></ion-icon>
            <ion-label>
              <h2>Import JSON</h2>
              <p>Pulihkan data dari file</p>
            </ion-label>
          </ion-item>
          <ion-item button @click="handleCleanup" lines="none">
            <ion-icon :icon="trashOutline" slot="start" color="danger"></ion-icon>
            <ion-label>
              <h2>Bersihkan Storage</h2>
              <p>Hapus file sampah</p>
            </ion-label>
          </ion-item>
        </ion-list>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { 
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, 
  IonGrid, IonRow, IonCol, IonCard, IonCardContent, 
  IonIcon, IonList, IonItem, IonLabel, IonBadge, IonNote, alertController, loadingController 
} from '@ionic/vue';
import { downloadOutline, cloudUploadOutline, trashOutline, bookOutline, warningOutline } from 'ionicons/icons';
import { useTasks } from '@/composables/useTasks';
import { useCourses } from '@/composables/useCourses';
import { useNotifications } from '@/composables/useNotifications';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const { tasks, loadTasks, importTasks, ensureFolder, cleanupStorage } = useTasks();
const { courses, loadCourses, importCourses } = useCourses();
const { requestPermissions } = useNotifications();

const fileInput = ref<HTMLInputElement | null>(null);

onMounted(async () => { 
  requestPermissions(); 
  await loadTasks();
  await loadCourses();
});

// Helper Matkul
const getCourseName = (id: number | null) => {
  const c = courses.value.find(x => x.id === id);
  return c ? c.name : 'Umum';
};

// Helper Deadline
const formatDate = (date: string) => {
  if (!date) return '';
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  return new Date(date).toLocaleDateString('id-ID', options);
};

const getDeadlineStatus = (dateStr: string) => {
  if (!dateStr) return { label: 'No Deadline', color: 'medium' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(dateStr);
  deadline.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: 'Terlewat', color: 'danger' };
  if (diffDays === 0) return { label: 'Hari Ini', color: 'warning' };
  if (diffDays === 1) return { label: 'Besok', color: 'danger' };
  return { label: formatDate(dateStr), color: 'medium' };
};

// ALGORITMA SMART FILTER
const urgentTasks = computed(() => {
  return tasks.value
    .filter(t => !t.completed)
    .sort((a, b) => {
      const getDaysDiff = (dStr: string) => dStr ? new Date(dStr).getTime() : Infinity;
      const diffA = getDaysDiff(a.dueDate);
      const diffB = getDaysDiff(b.dueDate);
      
      const prioA = a.priority === 'Tinggi' ? -99999999999 : 0;
      const prioB = b.priority === 'Tinggi' ? -99999999999 : 0;

      return (diffA + prioA) - (diffB + prioB);
    })
    .slice(0, 3); // Ambil Top 3
});

const pendingCount = computed(() => tasks.value.filter(t => !t.completed).length);
const doneCount = computed(() => tasks.value.filter(t => t.completed).length);

const completionRate = computed(() => {
  if (tasks.value.length === 0) return 0;
  return Math.round((doneCount.value / tasks.value.length) * 100);
});

const priorityStats = computed(() => ({
  high: tasks.value.filter(t => t.priority === 'Tinggi').length,
  med: tasks.value.filter(t => t.priority === 'Sedang').length,
  low: tasks.value.filter(t => t.priority === 'Rendah').length,
}));

const courseStats = computed(() => {
  return courses.value.map(c => {
    const relatedTasks = tasks.value.filter(t => t.courseId === c.id);
    return {
      name: c.name,
      count: relatedTasks.length,
      pending: relatedTasks.filter(t => !t.completed).length
    };
  }).sort((a, b) => b.count - a.count).slice(0, 3);
});

const exportDataNative = async () => { /* Logic Sama */ };
const triggerImport = () => fileInput.value?.click();
const handleImport = async (event: Event) => { /* Logic Sama */ };
const handleCleanup = async () => { /* Logic Sama */ };
</script>

<style scoped>
h3 { font-weight: bold; margin-bottom: 12px; margin-top: 20px; font-size: 18px; }

/* Highlight Box Tugas Mendesak */
.urgent-item {
  border-left: 4px solid var(--ion-color-danger);
  background: rgba(235, 68, 90, 0.05) !important;
}

.progress-card { background: var(--ion-item-background); border-radius: 16px; margin: 0; border: 1px solid var(--ion-border-color); }
.progress-info { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
.progress-text h1 { margin: 0; font-size: 32px; font-weight: 800; color: var(--ion-color-primary); }
.progress-text p { margin: 0; color: #888; font-size: 12px; }
.progress-numbers { display: flex; flex-direction: column; gap: 4px; align-items: flex-end; }
.progress-bar-container { width: 100%; height: 8px; background: #333; border-radius: 4px; overflow: hidden; }
.progress-fill { height: 100%; background: var(--ion-color-primary); transition: width 0.5s ease-out; }

.stats-list { background: transparent; padding: 0; }
.stats-list ion-item { --background: transparent; margin-bottom: 8px; border: 1px solid var(--ion-border-color); border-radius: 12px; }

.prio-box { 
  text-align: center; 
  padding: 12px; 
  border-radius: 12px; 
  margin: 2px;
  border: 1px solid var(--ion-border-color);
  transition: transform 0.2s;
}
.prio-box:active { transform: scale(0.95); }
.prio-box small { color: #ffffff; font-size: 10px; text-transform: uppercase; font-weight: bold; opacity: 0.8; }
.prio-box h2 { margin: 5px 0 0 0; font-weight: bold; color: #ffffff; }

.prio-high { background: rgba(235, 68, 90, 0.25) !important; border: 1px solid #eb445a; }
.prio-med { background: rgba(255, 196, 9, 0.25) !important; border: 1px solid #ffc409; }
.prio-low { background: rgba(45, 211, 111, 0.25) !important; border: 1px solid #2dd36f; }

.settings-list { background: var(--ion-item-background); border-radius: 12px; overflow: hidden; }
.empty-text { color: #666; font-size: 14px; padding: 10px; }
</style>