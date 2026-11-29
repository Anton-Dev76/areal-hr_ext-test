<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-md">
      <div class="text-h5">Сотрудники</div>

      <q-btn
        color="primary"
        icon="add"
        label="Добавить сотрудника"
        @click="openCreateDialog"
      />
    </div>

    <q-table
      :rows="employees"
      :columns="columns"
      :loading="loading"
      :filter="search"
      row-key="id"
      no-data-label="Сотрудники отсутствуют"
      no-results-label="Сотрудники не найдены"
      :rows-per-page-options="[10, 25, 50]"
      flat
      bordered
    >
      <template #top-right>
        <q-input
          v-model="search"
          outlined
          dense
          clearable
          placeholder="Поиск сотрудников"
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
            icon="visibility"
            :to="`/employees/${props.row.id}`"
            aria-label="Открыть карточку сотрудника"
          >
            <q-tooltip>Открыть карточку</q-tooltip>
          </q-btn>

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
      <q-card style="width: 500px; max-width: 95vw">
        <q-card-section>
          <div class="text-h6">
            {{
              editingId
                ? 'Редактирование сотрудника'
                : 'Добавление сотрудника'
            }}
          </div>
        </q-card-section>

        <q-form @submit="saveEmployee">
          <q-card-section class="q-gutter-md">
            <q-input
              v-model="form.lastName"
              outlined
              label="Фамилия *"
              :rules="[requiredRule]"
            />

            <q-input
              v-model="form.firstName"
              outlined
              label="Имя *"
              :rules="[requiredRule]"
            />

            <q-input
              v-model="form.middleName"
              outlined
              label="Отчество"
            />

            <q-input
              v-model="form.birthDate"
              outlined
              type="date"
              label="Дата рождения *"
              stack-label
              :max="today"
              :rules="[birthDateRule]"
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
import { useQuasar } from 'quasar';
import type { QTableColumn } from 'quasar';

interface Employee {
  id: string;
  lastName: string;
  firstName: string;
  middleName: string | null;
  birthDate: string;
  createdAt: string;
  deletedAt: string | null;
}

interface EmployeeForm {
  lastName: string;
  firstName: string;
  middleName: string;
  birthDate: string;
}

const $q = useQuasar();

const API_URL = 'http://localhost:3000/employees';

const employees = ref<Employee[]>([]);
const loading = ref(false);
const saving = ref(false);
const search = ref('');

const dialogOpen = ref(false);
const editingId = ref<string | null>(null);

const today = new Date().toISOString().slice(0, 10);

const form = ref<EmployeeForm>({
  lastName: '',
  firstName: '',
  middleName: '',
  birthDate: '',
});

const columns: QTableColumn<Employee>[] = [
  {
    name: 'lastName',
    label: 'Фамилия',
    field: 'lastName',
    align: 'left',
    sortable: true,
  },
  {
    name: 'firstName',
    label: 'Имя',
    field: 'firstName',
    align: 'left',
    sortable: true,
  },
  {
    name: 'middleName',
    label: 'Отчество',
    field: 'middleName',
    align: 'left',
    sortable: true,
    format: (value) => value || '—',
  },
  {
    name: 'birthDate',
    label: 'Дата рождения',
    field: 'birthDate',
    align: 'left',
    sortable: true,
    format: (value: string) => formatDate(value),
  },
  {
    name: 'createdAt',
    label: 'Дата создания',
    field: 'createdAt',
    align: 'left',
    sortable: true,
    format: (value: string) =>
      new Date(value).toLocaleDateString('ru-RU'),
  },
  {
    name: 'actions',
    label: 'Действия',
    field: 'id',
    align: 'right',
  },
];

function formatDate(value: string): string {
  if (!value) {
    return '—';
  }

  return value.slice(0, 10).split('-').reverse().join('.');
}

function requiredRule(value: string): boolean | string {
  return !!value?.trim() || 'Обязательное поле';
}

function birthDateRule(value: string): boolean | string {
  if (!value) {
    return 'Укажите дату рождения';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return 'Некорректная дата рождения';
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return 'Некорректная дата рождения';
  }

  if (value > today) {
    return 'Дата рождения не может быть в будущем';
  }

  return true;
}

async function request(
  url: string,
  options?: RequestInit,
): Promise<Response> {
  const response = await fetch(url, options);

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    const message = Array.isArray(data?.message)
      ? data.message.join('; ')
      : data?.message || `Ошибка HTTP ${response.status}`;

    throw new Error(message);
  }

  return response;
}

function showError(error: unknown) {
  $q.notify({
    type: 'negative',
    message:
      error instanceof Error
        ? error.message
        : 'Произошла неизвестная ошибка',
  });
}

async function loadEmployees() {
  loading.value = true;

  try {
    const response = await request(API_URL);
    employees.value = await response.json();
  } catch (error) {
    showError(error);
  } finally {
    loading.value = false;
  }
}

function openCreateDialog() {
  editingId.value = null;

  form.value = {
    lastName: '',
    firstName: '',
    middleName: '',
    birthDate: '',
  };

  dialogOpen.value = true;
}

function openEditDialog(employee: Employee) {
  editingId.value = employee.id;

  form.value = {
    lastName: employee.lastName,
    firstName: employee.firstName,
    middleName: employee.middleName || '',
    birthDate: employee.birthDate.slice(0, 10),
  };

  dialogOpen.value = true;
}

async function saveEmployee() {
  if (saving.value) {
    return;
  }

  saving.value = true;

  const isEditing = editingId.value !== null;

  const body = {
    lastName: form.value.lastName.trim(),
    firstName: form.value.firstName.trim(),
    middleName: form.value.middleName.trim() || null,
    birthDate: form.value.birthDate,
  };

  try {
    await request(
      isEditing
        ? `${API_URL}/${editingId.value}`
        : API_URL,
      {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    );

    dialogOpen.value = false;

    $q.notify({
      type: 'positive',
      message: isEditing
        ? 'Сотрудник обновлён'
        : 'Сотрудник добавлен',
    });

    await loadEmployees();
  } catch (error) {
    showError(error);
  } finally {
    saving.value = false;
  }
}

function confirmDelete(employee: Employee) {
  const fullName = [
    employee.lastName,
    employee.firstName,
    employee.middleName,
  ]
    .filter(Boolean)
    .join(' ');

  $q.dialog({
    title: 'Удаление сотрудника',
    message: `Удалить сотрудника «${fullName}»?`,
    cancel: true,
    persistent: true,
    ok: {
      label: 'Удалить',
      color: 'negative',
    },
  }).onOk(() => {
    void deleteEmployee(employee.id);
  });
}

async function deleteEmployee(id: string) {
  try {
    await request(`${API_URL}/${id}`, {
      method: 'DELETE',
    });

    $q.notify({
      type: 'positive',
      message: 'Сотрудник удалён',
    });

    await loadEmployees();
  } catch (error) {
    showError(error);
  }
}

onMounted(loadEmployees);
</script>