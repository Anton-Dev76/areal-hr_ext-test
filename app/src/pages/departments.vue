
<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <div class="text-h5 text-weight-bold">Отделы</div>
        <div class="text-grey-7">Управление структурой организаций</div>
      </div>

      <q-btn
        color="primary"
        icon="add"
        label="Добавить отдел"
        :disable="organizations.length === 0"
        @click="openCreateDialog"
      />
    </div>

    <q-select
      v-model="organizationFilter"
      :options="organizationOptions"
      outlined
      clearable
      emit-value
      map-options
      label="Фильтр по организации"
      class="q-mb-md"
      style="max-width: 400px"
    />

    <q-table
      title="Список отделов"
      :rows="filteredDepartments"
      :columns="columns"
      row-key="id"
      :loading="loading"
      no-data-label="Отделы не найдены"
      :pagination="{ rowsPerPage: 10 }"
    >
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
      <q-card style="width: 550px; max-width: 90vw">
        <q-card-section>
          <div class="text-h6">
            {{ editingId ? 'Редактировать отдел' : 'Новый отдел' }}
          </div>
        </q-card-section>

        <q-form @submit="saveDepartment">
          <q-card-section class="q-gutter-md">
            <q-input
              v-model="form.name"
              outlined
              label="Название отдела"
              :rules="[
                (value) => !!value?.trim() || 'Введите название отдела',
              ]"
            />

            <q-select
              v-model="form.organizationId"
              :options="organizationOptions"
              outlined
              emit-value
              map-options
              label="Организация"
              :rules="[
                (value) => !!value || 'Выберите организацию',
              ]"
              @update:model-value="form.parentId = null"
            />

            <q-select
              v-model="form.parentId"
              :options="parentOptions"
              outlined
              clearable
              emit-value
              map-options
              label="Родительский отдел"
              hint="Оставьте пустым для отдела верхнего уровня"
              :disable="!form.organizationId"
            />

            <q-input
              v-model="form.comment"
              outlined
              type="textarea"
              label="Комментарий"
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
import { computed, onMounted, ref } from 'vue';
import { Dialog, Notify, type QTableColumn } from 'quasar';

interface Organization {
  id: string;
  name: string;
}

interface Department {
  id: string;
  name: string;
  comment: string | null;
  organizationId: string;
  parentId: string | null;
}

interface DepartmentForm {
  name: string;
  comment: string;
  organizationId: string | null;
  parentId: string | null;
}

const API_URL = 'http://localhost:3000';

const organizations = ref<Organization[]>([]);
const departments = ref<Department[]>([]);

const loading = ref(false);
const saving = ref(false);
const dialogOpen = ref(false);
const editingId = ref<string | null>(null);
const organizationFilter = ref<string | null>(null);

const form = ref<DepartmentForm>({
  name: '',
  comment: '',
  organizationId: null,
  parentId: null,
});

const organizationOptions = computed(() =>
  organizations.value.map((organization) => ({
    label: organization.name,
    value: organization.id,
  })),
);

const filteredDepartments = computed(() => {
  if (!organizationFilter.value) {
    return departments.value;
  }

  return departments.value.filter(
    (department) =>
      department.organizationId === organizationFilter.value,
  );
});

function isInvalidParent(department: Department): boolean {
  if (!editingId.value) {
    return false;
  }

  let currentId: string | null = department.id;
  const visited = new Set<string>();

  while (currentId) {
    if (
      currentId === editingId.value ||
      visited.has(currentId)
    ) {
      return true;
    }

    visited.add(currentId);

    currentId =
      departments.value.find(
        (item) => item.id === currentId,
      )?.parentId ?? null;
  }

  return false;
}

const parentOptions = computed(() =>
  departments.value
    .filter(
      (department) =>
        department.organizationId === form.value.organizationId &&
        !isInvalidParent(department),
    )
    .map((department) => ({
      label: department.name,
      value: department.id,
    })),
);

function getOrganizationName(id: string): string {
  return (
    organizations.value.find(
      (organization) => organization.id === id,
    )?.name ?? 'Не найдена'
  );
}

function getDepartmentName(id: string | null): string {
  if (!id) {
    return '—';
  }

  return (
    departments.value.find(
      (department) => department.id === id,
    )?.name ?? 'Не найден'
  );
}

const columns: QTableColumn<Department>[] = [
  {
    name: 'name',
    label: 'Название',
    field: 'name',
    align: 'left',
    sortable: true,
  },
  {
    name: 'organization',
    label: 'Организация',
    field: (row) => getOrganizationName(row.organizationId),
    align: 'left',
    sortable: true,
  },
  {
    name: 'parent',
    label: 'Родительский отдел',
    field: (row) => getDepartmentName(row.parentId),
    align: 'left',
    sortable: true,
  },
  {
    name: 'comment',
    label: 'Комментарий',
    field: (row) => row.comment ?? '',
    align: 'left',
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

async function loadData() {
  loading.value = true;

  try {
    const [organizationsResponse, departmentsResponse] =
      await Promise.all([
        fetch(`${API_URL}/organizations`),
        fetch(`${API_URL}/departments`),
      ]);

    if (!organizationsResponse.ok) {
      throw new Error(
        await getErrorMessage(organizationsResponse),
      );
    }

    if (!departmentsResponse.ok) {
      throw new Error(
        await getErrorMessage(departmentsResponse),
      );
    }

    organizations.value =
      (await organizationsResponse.json()) as Organization[];

    departments.value =
      (await departmentsResponse.json()) as Department[];
  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : 'Не удалось загрузить данные',
    );
  } finally {
    loading.value = false;
  }
}

function openCreateDialog() {
  editingId.value = null;

  form.value = {
    name: '',
    comment: '',
    organizationId: organizationFilter.value,
    parentId: null,
  };

  dialogOpen.value = true;
}

function openEditDialog(department: Department) {
  editingId.value = department.id;

  form.value = {
    name: department.name,
    comment: department.comment ?? '',
    organizationId: department.organizationId,
    parentId: department.parentId,
  };

  dialogOpen.value = true;
}

async function saveDepartment() {
  if (!form.value.organizationId) {
    showError('Выберите организацию');
    return;
  }

  if (!form.value.name.trim()) {
    showError('Введите название отдела');
    return;
  }

  saving.value = true;

  try {
    const isEditing = editingId.value !== null;

    const url = isEditing
      ? `${API_URL}/departments/${editingId.value}`
      : `${API_URL}/departments`;

    const response = await fetch(url, {
      method: isEditing ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: form.value.name.trim(),
        comment: form.value.comment,
        organizationId: form.value.organizationId,
        parentId: form.value.parentId,
      }),
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    dialogOpen.value = false;

    showSuccess(
      isEditing ? 'Отдел обновлён' : 'Отдел создан',
    );

    await loadData();
  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : 'Не удалось сохранить отдел',
    );
  } finally {
    saving.value = false;
  }
}

function confirmDelete(department: Department) {
  Dialog.create({
    title: 'Удаление отдела',
    message: `Удалить отдел «${department.name}»?`,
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
    void deleteDepartment(department.id);
  });
}

async function deleteDepartment(id: string) {
  try {
    const response = await fetch(
      `${API_URL}/departments/${id}`,
      {
        method: 'DELETE',
      },
    );

    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    showSuccess('Отдел удалён');

    await loadData();
  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : 'Не удалось удалить отдел',
    );
  }
}

onMounted(() => {
  void loadData();
});
</script>
