<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-h5">История изменений</div>
        <div class="text-grey-7">Последние 500 изменений</div>
      </div>
      <q-btn flat icon="refresh" label="Обновить" :loading="loading" @click="load" />
    </div>
    <q-banner v-if="error" class="bg-red-1 text-negative q-mb-md"
      >{{ error }} <q-btn flat label="Повторить" @click="load"
    /></q-banner>
    <q-table
      :rows="rows"
      :columns="columns"
      row-key="id"
      :loading="loading"
      :pagination="{ rowsPerPage: 25 }"
      :rows-per-page-options="[25, 50, 100]"
      no-data-label="Изменений пока нет"
      flat
      bordered
    >
      <template #body-cell-createdAt="slot"
        ><q-td :props="slot">{{
          new Date(slot.row.createdAt).toLocaleString('ru-RU')
        }}</q-td></template
      >
      <template #body-cell-entityType="slot"
        ><q-td :props="slot">{{ entityLabel(slot.row.entityType) }}</q-td></template
      >
      <template #body-cell-fieldName="slot"
        ><q-td :props="slot">{{ fieldLabel(slot.row.fieldName) }}</q-td></template
      >
      <template #body-cell-userId="slot"
        ><q-td :props="slot">{{ slot.row.userId || 'Неизвестен' }}</q-td></template
      >
      <template #body-cell-oldValue="slot"
        ><q-td :props="slot">{{ slot.row.oldValue ?? '—' }}</q-td></template
      >
      <template #body-cell-newValue="slot"
        ><q-td :props="slot">{{ slot.row.newValue ?? '—' }}</q-td></template
      >
    </q-table>
  </q-page>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { QTableColumn } from 'quasar';
interface HistoryRecord {
  id: string;
  createdAt: string;
  entityType: string;
  entityId: string;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  userId: string | null;
}
const rows = ref<HistoryRecord[]>([]);
const loading = ref(false);
const error = ref('');
const columns: QTableColumn<HistoryRecord>[] = [
  { name: 'createdAt', label: 'Дата и время', field: 'createdAt', align: 'left' },
  { name: 'entityType', label: 'Объект', field: 'entityType', align: 'left' },
  { name: 'entityId', label: 'ID объекта', field: 'entityId', align: 'left' },
  { name: 'fieldName', label: 'Поле', field: 'fieldName', align: 'left' },
  { name: 'oldValue', label: 'Было', field: 'oldValue', align: 'left' },
  { name: 'newValue', label: 'Стало', field: 'newValue', align: 'left' },
  { name: 'userId', label: 'Кто изменил', field: 'userId', align: 'left' },
];
const entities: Record<string, string> = {
  organizations: 'Организация',
  departments: 'Отдел',
  positions: 'Должность',
  employees: 'Сотрудник',
  hr_operations: 'Кадровая операция',
};
const fields: Record<string, string> = {
  name: 'Название',
  comment: 'Комментарий',
  organization_id: 'Организация',
  parent_id: 'Родительский отдел',
  last_name: 'Фамилия',
  first_name: 'Имя',
  middle_name: 'Отчество',
  birth_date: 'Дата рождения',
  employee_id: 'Сотрудник',
  department_id: 'Отдел',
  position_id: 'Должность',
  type: 'Тип операции',
  salary: 'Зарплата',
  deleted_at: 'Дата удаления',
};
function entityLabel(value: string) {
  return entities[value] || value;
}
function fieldLabel(value: string) {
  return fields[value] || value;
}
async function load() {
  loading.value = true;
  error.value = '';
  try {
    const response = await fetch('http://localhost:3000/change-history');
    if (!response.ok) throw new Error(`Ошибка HTTP ${response.status}`);
    rows.value = (await response.json()) as HistoryRecord[];
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Не удалось загрузить историю';
  } finally {
    loading.value = false;
  }
}
onMounted(() => {
  void load();
});
</script>
