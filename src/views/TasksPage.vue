<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Daftar Tugas</ion-title>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar v-model="searchQuery" placeholder="Cari tugas..." class="simple-search"></ion-searchbar>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      
      <ion-refresher slot="fixed" @ionRefresh="handleRefresh">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <ion-list v-if="filteredTasks.length > 0" ref="listRef" class="custom-list">
        <ion-item-sliding v-for="task in filteredTasks" :key="task.id" class="task-card">
          
          <ion-item lines="none">
            <ion-checkbox 
              slot="start" 
              :checked="task.completed" 
              @ionChange="toggleComplete(task)"
            ></ion-checkbox>

            <ion-label class="ion-text-wrap" :class="{ 'task-done': task.completed }">
              <h2>{{ task.title }}</h2>
              <p class="meta-text">
                <ion-icon :icon="bookOutline" class="micro-icon"></ion-icon> {{ getCourseName(task.courseId) }} <br/>
                <ion-text :color="getDeadlineStatus(task.dueDate).color" v-if="task.dueDate">
                  <ion-icon :icon="timeOutline" class="micro-icon"></ion-icon> {{ getDeadlineStatus(task.dueDate).label }}
                </ion-text>
              </p>
            </ion-label>

            <div slot="end" class="meta-end">
              <ion-icon 
                v-if="task.attachments && task.attachments.length > 0" 
                :icon="attachOutline" 
                color="medium" 
                size="small"
                style="margin-right: 8px;"
              ></ion-icon>

              <ion-badge :color="getPriorityColor(task.priority)" class="prio-badge">
                {{ task.priority }}
              </ion-badge>
            </div>
          </ion-item>

          <ion-item-options side="end">
            <ion-item-option color="success" @click="shareToWhatsApp(task)">
              <ion-icon :icon="logoWhatsapp" slot="icon-only"></ion-icon>
            </ion-item-option>
            
            <ion-item-option color="primary" @click="editTask(task)">
              <ion-icon :icon="createOutline" slot="icon-only"></ion-icon>
            </ion-item-option>
            <ion-item-option color="danger" @click="handleDelete(task.id)">
              <ion-icon :icon="trash" slot="icon-only"></ion-icon>
            </ion-item-option>
          </ion-item-options>

        </ion-item-sliding>
      </ion-list>

      <div v-else class="empty-state">
        <ion-icon :icon="clipboardOutline" class="large-icon"></ion-icon>
        <p>Belum ada tugas. Waktunya push rank!</p>
      </div>

      <TaskModal 
        :is-open="isModalOpen" 
        :editing-id="editingId" 
        :initial-data="editingData"
        @close="isModalOpen = false" 
        @save="handleSave" 
      />
      
      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button color="primary" @click="openModal">
          <ion-icon :icon="add"></ion-icon>
        </ion-fab-button>
      </ion-fab>

    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { 
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, 
  IonList, IonItem, IonLabel, IonCheckbox, IonFab, IonFabButton, IonIcon, 
  IonItemSliding, IonItemOptions, IonItemOption, IonBadge, IonSearchbar, IonText,
  IonRefresher, IonRefresherContent, toastController
} from '@ionic/vue';
import { 
  add, trash, createOutline, attachOutline, clipboardOutline, timeOutline, bookOutline, logoWhatsapp
} from 'ionicons/icons';
import TaskModal from '@/components/TaskModal.vue';
import { useTasks, Task } from '@/composables/useTasks';
import { useCourses } from '@/composables/useCourses';
import { Share } from '@capacitor/share';

const { tasks, addTask, updateTask, deleteTask, loadTasks } = useTasks();
const { courses } = useCourses();

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);
const editingData = ref<any>(null);
const searchQuery = ref('');
const listRef = ref<any>(null);

onMounted(async () => {
  await loadTasks();
});

const handleRefresh = async (event: any) => {
  await loadTasks();
  event.target.complete();
};

const closeSliding = () => {
  if (listRef.value && listRef.value.$el) {
    listRef.value.$el.closeSlidingItems();
  }
};

const getCourseName = (id: number | null) => {
  const c = courses.value.find(x => x.id === id);
  return c ? c.name : 'Umum';
};

const filteredTasks = computed(() => {
  let res = [...tasks.value]; 

  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase();
    res = res.filter(t => 
      t.title.toLowerCase().includes(q) || 
      (t.description && t.description.toLowerCase().includes(q)) ||
       getCourseName(t.courseId).toLowerCase().includes(q)
    );
  }

  return res.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const getPrioValue = (p: string) => (p === 'Tinggi' ? 3 : p === 'Sedang' ? 2 : 1);
    const getDaysDiff = (dateStr: string) => {
      if (!dateStr) return 999;
      const diff = new Date(dateStr).getTime() - new Date().getTime();
      return Math.ceil(diff / (1000 * 3600 * 24));
    };

    const scoreA = (getPrioValue(a.priority) * 10) - getDaysDiff(a.dueDate);
    const scoreB = (getPrioValue(b.priority) * 10) - getDaysDiff(b.dueDate);

    return scoreB - scoreA; 
  });
});

const getPriorityColor = (p: string) => {
  if (p === 'Tinggi') return 'danger';
  if (p === 'Sedang') return 'warning';
  return 'success'; 
};

const getDeadlineStatus = (dateStr: string) => {
  if (!dateStr) return { label: '', color: 'medium' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadline = new Date(dateStr);
  deadline.setHours(0, 0, 0, 0);

  const diffTime = deadline.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: 'Terlewat', color: 'danger' };
  if (diffDays === 0) return { label: 'Hari Ini', color: 'warning' };
  if (diffDays === 1) return { label: 'Besok', color: 'primary' };
  return { label: formatDate(dateStr), color: 'medium' };
};

const formatDate = (date: string) => {
  if (!date) return '';
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  return new Date(date).toLocaleDateString('id-ID', options);
};

// 🔥 ALGORITMA SHARE NATIVE (LEBIH INFORMATIF & RAPI)
const shareToWhatsApp = async (task: Task) => {
  closeSliding();
  
  const courseName = getCourseName(task.courseId);
  const deadline = task.dueDate ? formatDate(task.dueDate) : 'Tidak ada batas waktu';
  const notes = task.description ? task.description : 'Tidak ada catatan tambahan.';
  
  // Format teks rapi, minim icon, dan terlihat formal
  const textMessage = `[INFO TUGAS KULIAH]\n\n` +
                      `Mata Kuliah   : ${courseName}\n` +
                      `Judul Tugas   : ${task.title}\n` +
                      `Tenggat Waktu : ${deadline}\n` +
                      `Prioritas     : ${task.priority}\n\n` +
                      `Detail / Catatan:\n${notes}\n\n` +
                      `Just Ingfo, Terima kasih!`;

  try {
    // Memanggil UI Share bawaan Sistem Operasi (Android/iOS)
    await Share.share({
      title: 'Bagikan Detail Tugas',
      text: textMessage,
      dialogTitle: 'Bagikan informasi tugas ke...'
    });
  } catch (error) {
    const toast = await toastController.create({
      message: 'Gagal membuka menu bagikan.',
      duration: 2000,
      color: 'danger'
    });
    toast.present();
  }
};

const openModal = () => { 
  closeSliding();
  editingId.value = null; 
  editingData.value = null; 
  isModalOpen.value = true; 
};

const editTask = (task: Task) => { 
  closeSliding();
  editingId.value = task.id; 
  editingData.value = task; 
  isModalOpen.value = true; 
};

const handleSave = async (formData: any) => {
  if (editingId.value) await updateTask(editingId.value, formData);
  else await addTask(formData);
  isModalOpen.value = false;
};

const handleDelete = async (id: number) => {
  closeSliding();
  await deleteTask(id);
};

const toggleComplete = async (task: Task) => {
  await updateTask(task.id, { completed: !task.completed });
};
</script>

<style scoped>
.custom-list { background: transparent; padding-bottom: 80px; }

.task-card {
  margin-bottom: 12px;
  border-radius: 12px;
  background: var(--ion-item-background);
  border: 1px solid var(--ion-border-color);
  box-shadow: 0 4px 6px rgba(0,0,0,0.15);
  overflow: hidden;
}

.meta-text { font-size: 13px; color: #aaa; margin-top: 5px; line-height: 1.5; }
.micro-icon { font-size: 12px; vertical-align: middle; margin-right: 3px; }

.simple-search { --box-shadow: none; padding-top: 0; padding-bottom: 0; }
.meta-end { display: flex; align-items: center; }

.prio-badge { border-radius: 8px; padding: 5px 8px; font-size: 11px; }

.empty-state { text-align: center; margin-top: 30vh; color: #888; }
.large-icon { font-size: 80px; margin-bottom: 15px; color: #444; opacity: 0.5; }

.task-done h2 { text-decoration: line-through; color: #666; transition: all 0.3s ease; }
.task-done p { text-decoration: line-through; opacity: 0.5; transition: all 0.3s ease; }
</style>