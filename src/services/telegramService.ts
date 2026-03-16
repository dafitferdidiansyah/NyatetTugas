const GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzZELDpiKqO8HQoYtGUdqVnQ9l8NnjE7hXLn3qAaP0kN8bWgGFSjja7ctAZ2S5kbAo/exec'; 

// --- FUNGSI KIRIM TUGAS ---
export const sendTaskToGAS = async (task: any, courseName: string) => {
  try {
    await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8', // INI KUNCI ANTI-CORS NYA 🔥
      },
      body: JSON.stringify({
        type: 'task',
        id: task.id,
        title: task.title,
        courseName: courseName,
        dueDate: task.dueDate,
        priority: task.priority
      })
    });
    console.log('Tugas berhasil disetor ke server Google!');
  } catch (error) {
    console.error('Gagal menyetor tugas:', error);
  }
};

// --- FUNGSI KIRIM MATKUL ---
export const sendMatkulToGAS = async (course: any, action: 'save' | 'delete' = 'save') => {
  try {
    await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8', // INI JUGA DITAMBAH 🔥
      },
      body: JSON.stringify({
        type: 'matkul',
        action: action,
        id: course.id,
        name: course.name,
        day: course.day,
        time: course.time,
        room: course.room || '-'
      })
    });
    console.log(`Matkul berhasil di-${action} ke server Google!`);
  } catch (error) {
    console.error('Gagal menyinkronkan matkul:', error);
  }
};