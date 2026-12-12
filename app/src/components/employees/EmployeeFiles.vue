<template>
  <div class="text-h6 q-mb-md">Документы сотрудника</div>
  <q-form ref="uploadForm" class="row q-col-gutter-md items-start" @submit="upload">
    <div class="col-12 col-md-4">
      <q-select
        v-model="categoryId"
        :options="categoryOptions"
        emit-value
        map-options
        outlined
        label="Категория *"
        :rules="[required]"
      />
    </div>
    <div class="col-12 col-md-4">
      <q-file
        v-model="selectedFile"
        outlined
        label="Файл PDF, JPEG или PNG *"
        accept=".pdf,.jpg,.jpeg,.png"
        :rules="[required]"
      />
    </div>
    <div class="col-12 col-md-4">
      <q-input v-model="name" outlined label="Название (необязательно)" maxlength="255" />
    </div>
    <div class="col-12">
      <q-btn color="primary" type="submit" label="Загрузить" :loading="saving" />
    </div>
  </q-form>
  <div class="row q-gutter-sm items-center q-mt-md">
    <q-input v-model="newCategory" dense outlined label="Новая категория" maxlength="100" />
    <q-btn
      outline
      color="primary"
      label="Добавить категорию"
      :loading="savingCategory"
      @click="addCategory"
    />
  </div>
  <q-banner v-if="error" class="bg-red-1 text-negative q-mt-md"
    >{{ error }} <q-btn flat label="Повторить" @click="load"
  /></q-banner>
  <q-list v-else bordered separator class="q-mt-lg">
    <q-item v-if="!files.length && !loading"
      ><q-item-section>Документов пока нет</q-item-section></q-item
    >
    <q-item v-for="file in files" :key="file.id">
      <q-item-section
        ><q-item-label>{{ file.name }}</q-item-label
        ><q-item-label caption>{{ categoryName(file.categoryId) }}</q-item-label></q-item-section
      >
      <q-item-section side
        ><div class="row">
          <q-btn
            flat
            round
            icon="edit"
            aria-label="Переименовать"
            @click="renameFile(file)"
          /><q-btn
            flat
            round
            icon="download"
            aria-label="Скачать"
            :href="`${base}/files/${file.id}/download`"
          /><q-btn
            flat
            round
            color="negative"
            icon="delete"
            aria-label="Удалить"
            @click="confirmDelete(file)"
          /></div
      ></q-item-section>
    </q-item>
  </q-list>
  <q-spinner v-if="loading" class="q-mt-md" />
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import type { QForm } from 'quasar';

interface Category {
  id: string;
  name: string;
}
interface EmployeeFile {
  id: string;
  name: string;
  categoryId: string;
}
const props = defineProps<{ employeeId: string }>();
const $q = useQuasar();
const base = 'http://localhost:3000';
const categories = ref<Category[]>([]);
const files = ref<EmployeeFile[]>([]);
const categoryId = ref<string | null>(null);
const selectedFile = ref<File | null>(null);
const uploadForm = ref<QForm | null>(null);
const name = ref('');
const newCategory = ref('');
const loading = ref(false);
const saving = ref(false);
const savingCategory = ref(false);
const error = ref('');
const categoryOptions = computed(() =>
  categories.value.map((category) => ({ label: category.name, value: category.id })),
);
function categoryName(id: string) {
  return categories.value.find((category) => category.id === id)?.name || 'Категория недоступна';
}
function required(value: unknown) {
  return !!value || 'Обязательное поле';
}
function message(e: unknown) {
  return e instanceof Error ? e.message : 'Неизвестная ошибка';
}
async function request(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(
      Array.isArray(data?.message)
        ? data.message.join('; ')
        : data?.message || `Ошибка HTTP ${response.status}`,
    );
  }
  return response;
}
async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [categoryResponse, fileResponse] = await Promise.all([
      request(`${base}/file-categories`),
      request(`${base}/files/employee/${props.employeeId}`),
    ]);
    categories.value = (await categoryResponse.json()) as Category[];
    files.value = (await fileResponse.json()) as EmployeeFile[];
  } catch (e) {
    error.value = message(e);
  } finally {
    loading.value = false;
  }
}
async function addCategory() {
  const value = newCategory.value.trim();
  if (!value) return;
  savingCategory.value = true;
  try {
    const response = await request(`${base}/file-categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: value }),
    });
    const category = (await response.json()) as Category;
    newCategory.value = '';
    await load();
    categoryId.value = category.id;
  } catch (e) {
    $q.notify({ type: 'negative', message: message(e) });
  } finally {
    savingCategory.value = false;
  }
}
async function upload() {
  if (!selectedFile.value || !categoryId.value || saving.value) return;
  saving.value = true;
  try {
    const data = new FormData();
    data.append('employeeId', props.employeeId);
    data.append('categoryId', categoryId.value);
    data.append('name', name.value.trim());
    data.append('file', selectedFile.value);
    await request(`${base}/files/upload`, { method: 'POST', body: data });
    selectedFile.value = null;
    name.value = '';
    await nextTick();
    uploadForm.value?.resetValidation();
    await load();
    $q.notify({ type: 'positive', message: 'Файл загружен' });
  } catch (e) {
    $q.notify({ type: 'negative', message: message(e) });
  } finally {
    saving.value = false;
  }
}
function confirmDelete(file: EmployeeFile) {
  $q.dialog({ title: 'Удалить документ?', message: file.name, cancel: true }).onOk(() => {
    void remove(file);
  });
}
function renameFile(file: EmployeeFile) {
  $q.dialog({
    title: 'Переименовать документ',
    prompt: {
      model: file.name,
      type: 'text',
      isValid: (value: string) => value.trim().length > 0 && value.trim().length <= 255,
    },
    cancel: true,
  }).onOk((value: string) => {
    void saveName(file, value);
  });
}
async function saveName(file: EmployeeFile, value: string) {
  try {
    await request(`${base}/files/${file.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: value }),
    });
    await load();
    $q.notify({ type: 'positive', message: 'Название изменено' });
  } catch (e) {
    $q.notify({ type: 'negative', message: message(e) });
  }
}
async function remove(file: EmployeeFile) {
  try {
    await request(`${base}/files/${file.id}`, { method: 'DELETE' });
    await load();
    $q.notify({ type: 'positive', message: 'Документ удалён' });
  } catch (e) {
    $q.notify({ type: 'negative', message: message(e) });
  }
}
onMounted(() => {
  void load();
});
</script>
