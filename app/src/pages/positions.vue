<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h5 text-weight-bold">Должности</div>
        <div class="text-grey-7">Управление справочником должностей</div>
      </div>

      <q-btn
        color="primary"
        icon="add"
        label="Добавить должность"
        @click="openCreateDialog"
      />
    </div>

    <q-table
      title="Список должностей"
      :rows="positions"
      :columns="columns"
      :filter="search"
      :loading="loading"
      :pagination="{ rowsPerPage: 10 }"
      row-key="id"
      no-data-label="Должности не найдены"
      no-results-label="Ничего не найдено"
    >
      <template #top-right>
        <q-input
          v-model="search"
          outlined
          dense
          clearable
          debounce="300"
          placeholder="Поиск должности"
        >
          <template #append>
            <q-icon name="search" />
          </template>
        </q-input>
      </template>

      <template #body-cell-actions="props">
        <q-td :props="props">
          <q-btn
            flat
            round
            dense
            color="primary"
            icon="edit"
            @click="openEditDialog(props.row)"
          >
            <q-tooltip>Редактировать</q-tooltip>
          </q-btn>

          <q-btn
            flat
            round
            dense
            color="negative"
            icon="delete"
            @click="confirmDelete(props.row)"
          >
            <q-tooltip>Удалить</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <q-dialog v-model="dialogOpen" persistent>
      <q-card style="width: 450px; max-width: 90vw">
        <q-card-section>
          <div class="text-h6">
            {{ editingId ? 'Редактировать должность' : 'Новая должность' }}
          </div>
        </q-card-section>

        <q-form @submit="savePosition">
          <q-card-section>
            <q-input
              v-model="name"
              outlined
              autofocus
              label="Название должности"
              :rules="[
                (value) => !!value?.trim() || 'Введите название должности',
              ]"
            />
          </q-card-section>

          <q-card-actions align="right">
            <q-btn
              flat
              label="Отмена"
              :disable="saving"
              v-close-popup
            />

            <q-btn
              color="primary"
              label="Сохранить"
              type="submit"
              :loading="saving"
            />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Dialog, Notify, type QTableColumn } from 'quasar';

interface Position {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

const API_URL = 'http://localhost:3000';

const positions = ref<Position[]>([]);
const loading = ref(false);
const saving = ref(false);
const dialogOpen = ref(false);
const editingId = ref<string | null>(null);
const name = ref('');
const search = ref('');

const columns: QTableColumn<Position>[] = [
  {
    name: 'name',
    label: 'Название должности',
    field: 'name',
    align: 'left',
    sortable: true,
  },
  {
    name: 'createdAt',
    label: 'Дата создания',
    field: 'createdAt',
    align: 'left',
    sortable: true,
    format: (value: string) =>
      value ? new Date(value).toLocaleDateString('ru-RU') : '—',
  },
  {
    name: 'actions',
    label: 'Действия',
    field: 'id',
    align: 'right',
  },
];

function showError(message: string) {
  Notify.create({
    type: 'negative',
    message,
    position: 'top',
  });
}

function showSuccess(message: string) {
  Notify.create({
    type: 'positive',
    message,
    position: 'top',
  });
}

async function getErrorMessage(
  response: Response,
): Promise<string> {
  try {
    const data: unknown = await response.json();

    if (
      typeof data === 'object' &&
      data !== null &&
      'message' in data
    ) {
      if (typeof data.message === 'string') {
        return data.message;
      }

      if (Array.isArray(data.message)) {
        return data.message.join(', ');
      }
    }
  } catch {
    // Используем стандартное сообщение об ошибке.
  }

  return `Ошибка сервера: ${response.status}`;
}

async function loadPositions() {
  loading.value = true;

  try {
    const response = await fetch(`${API_URL}/positions`);

    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    positions.value = (await response.json()) as Position[];
  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : 'Не удалось загрузить должности',
    );
  } finally {
    loading.value = false;
  }
}

function openCreateDialog() {
  editingId.value = null;
  name.value = '';
  dialogOpen.value = true;
}

function openEditDialog(position: Position) {
  editingId.value = position.id;
  name.value = position.name;
  dialogOpen.value = true;
}

async function savePosition() {
  const positionName = name.value.trim();

  if (!positionName) {
    showError('Введите название должности');
    return;
  }

  saving.value = true;

  try {
    const isEditing = editingId.value !== null;

    const url = isEditing
      ? `${API_URL}/positions/${editingId.value}`
      : `${API_URL}/positions`;

    const response = await fetch(url, {
      method: isEditing ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: positionName,
      }),
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    dialogOpen.value = false;

    showSuccess(
      isEditing ? 'Должность обновлена' : 'Должность создана',
    );

    await loadPositions();
  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : 'Не удалось сохранить должность',
    );
  } finally {
    saving.value = false;
  }
}

function confirmDelete(position: Position) {
  Dialog.create({
    title: 'Удаление должности',
    message: `Удалить должность «${position.name}»?`,
    cancel: {
      label: 'Отмена',
      flat: true,
    },
    ok: {
      label: 'Удалить',
      color: 'negative',
    },
    persistent: true,
  }).onOk(() => {
    void deletePosition(position.id);
  });
}

async function deletePosition(id: string) {
  try {
    const response = await fetch(
      `${API_URL}/positions/${id}`,
      {
        method: 'DELETE',
      },
    );

    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    showSuccess('Должность удалена');

    await loadPositions();
  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : 'Не удалось удалить должность',
    );
  }
}

onMounted(() => {
  void loadPositions();
});
</script>
