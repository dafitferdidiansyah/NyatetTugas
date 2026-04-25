<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Mata Kuliah</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" @ionRefresh="handleRefresh">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <ion-list v-if="courses.length > 0" ref="listRef" class="custom-list">
        <ion-item-sliding v-for="course in courses" :key="course.id" class="course-card">
          <ion-item lines="none">
            <ion-icon :icon="bookOutline" slot="start" color="primary"></ion-icon>
            <ion-label>
              <h2>{{ course.name }}</h2>
              <p class="meta-text">
                <ion-icon :icon="personOutline" class="micro-icon"></ion-icon> {{ course.lecturer }} <br/>
                <ion-icon :icon="timeOutline" class="micro-icon"></ion-icon> 
                <span v-if="course.time">{{ course.time }}<template v-if="course.endTime"> - {{ course.endTime }}</template></span>
                <span v-if="course.room"> | Ruang: {{ course.room }}</span>
              </p>
            </ion-label>
            <ion-badge slot="end" color="dark" class="day-badge">{{ course.day }}</ion-badge>
          </ion-item>

          <ion-item-options side="end">
            <ion-item-option color="primary" @click="openModal(course)">
              <ion-icon :icon="createOutline" slot="icon-only"></ion-icon>
            </ion-item-option>
            <ion-item-option color="danger" @click="handleDelete(course.id)">
              <ion-icon :icon="trash" slot="icon-only"></ion-icon>
            </ion-item-option>
          </ion-item-options>
        </ion-item-sliding>
      </ion-list>

      <div v-else class="empty-state">
        <ion-icon :icon="schoolOutline" class="large-icon"></ion-icon>
        <p>Belum ada jadwal kuliah. Tambahkan sekarang!</p>
      </div>

      <course-modal 
        :is-open="isModalOpen" 
        :editing-id="editingId"
        :initial-data="selectedCourse"
        @close="isModalOpen = false"
        @save="handleSave"
      />

      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button color="primary" @click="openModal(null)">
          <ion-icon :icon="add"></ion-icon>
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { 
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, 
  IonList, IonItem, IonLabel, IonIcon, IonBadge, IonFab, IonFabButton,
  IonItemSliding, IonItemOptions, IonItemOption, IonRefresher, IonRefresherContent
} from '@ionic/vue';
import { bookOutline, schoolOutline, add, trash, createOutline, timeOutline, personOutline } from 'ionicons/icons';
import { useCourses, Course } from '@/composables/useCourses';
import CourseModal from '@/components/CourseModal.vue';

const { courses, loadCourses, addCourse, updateCourse, deleteCourse } = useCourses();

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);
const selectedCourse = ref<any>(null);
const listRef = ref<any>(null);

onMounted(async () => {
  await loadCourses();
});

// Algoritma Pull-to-Refresh untuk mereset query DB
const handleRefresh = async (event: any) => {
  await loadCourses();
  event.target.complete();
};

const closeSliding = () => {
  if (listRef.value && listRef.value.$el) {
    listRef.value.$el.closeSlidingItems();
  }
};

const openModal = (course: Course | null) => {
  closeSliding(); 
  if (course) {
    editingId.value = course.id;
    selectedCourse.value = { ...course };
  } else {
    editingId.value = null;
    selectedCourse.value = null;
  }
  isModalOpen.value = true;
};

const handleDelete = async (id: number) => {
  closeSliding(); 
  await deleteCourse(id);
};

const handleSave = async (data: any) => {
  if (editingId.value) {
    await updateCourse(editingId.value, data);
  } else {
    await addCourse(data);
  }
  isModalOpen.value = false;
};
</script>

<style scoped>
/* DESAIN UPGRADE: UI Lebih modern, mirip aplikasi premium */
.custom-list { background: transparent; }

.course-card {
  margin-bottom: 12px;
  border-radius: 12px;
  background: var(--ion-item-background);
  border: 1px solid var(--ion-border-color);
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0,0,0,0.2);
}

.meta-text {
  font-size: 13px;
  color: #aaa;
  margin-top: 5px;
  line-height: 1.6;
}

.micro-icon { font-size: 12px; vertical-align: middle; margin-right: 2px; }

.day-badge {
  font-size: 11px;
  padding: 6px 10px;
  border-radius: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.empty-state { text-align: center; margin-top: 30vh; color: #888; }
.large-icon { font-size: 80px; margin-bottom: 15px; color: #444; opacity: 0.5; }
</style>