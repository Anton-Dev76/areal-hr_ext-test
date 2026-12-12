<template>
  <q-page padding>
    <q-btn
      flat
      color="primary"
      icon="arrow_back"
      label="К списку сотрудников"
      to="/employees"
      class="q-mb-md"
    />

    <div v-if="loading" class="flex flex-center q-pa-xl">
      <q-spinner color="primary" size="40px" />
    </div>

    <q-banner
      v-else-if="loadError"
      rounded
      class="bg-red-1 text-negative"
    >
      <template #avatar>
        <q-icon name="error_outline" />
      </template>

      {{ loadError }}

      <template #action>
        <q-btn
          flat
          color="negative"
          label="Повторить"
          @click="loadEmployee"
        />
      </template>
    </q-banner>

    <template v-else-if="employee">
      <div class="row items-center q-gutter-md q-mb-lg">
        <q-avatar
          size="64px"
          color="primary"
          text-color="white"
          icon="person"
        />

        <div>
          <div class="text-h5">
            {{ fullName }}
          </div>

          <div class="text-grey-7">
            Карточка сотрудника
          </div>
        </div>
      </div>

      <q-card flat bordered>
        <q-tabs
          v-model="tab"
          align="left"
          active-color="primary"
          indicator-color="primary"
          no-caps
        >
          <q-tab name="operations" icon="work" label="Кадровые операции" />
          <q-tab name="files" icon="folder" label="Документы" />
          <q-tab
            name="general"
            icon="person"
            label="Основные данные"
          />

          <q-tab
            name="passport"
            icon="badge"
            label="Паспорт"
          />

          <q-tab
            name="address"
            icon="home"
            label="Адрес"
          />
        </q-tabs>

        <q-separator />

        <q-tab-panels v-model="tab" animated>
          <q-tab-panel name="operations">
            <EmployeeOperations :key="employee.id" :employee-id="employee.id" />
          </q-tab-panel>
          <q-tab-panel name="files">
            <EmployeeFiles :key="employee.id" :employee-id="employee.id" />
          </q-tab-panel>
          <q-tab-panel name="general">
            <q-form @submit="saveEmployee">
              <div class="row q-col-gutter-md">
                <div class="col-12 col-md-6">
                  <q-input
                    v-model="form.lastName"
                    outlined
                    label="Фамилия *"
                    :rules="[requiredRule]"
                  />
                </div>

                <div class="col-12 col-md-6">
                  <q-input
                    v-model="form.firstName"
                    outlined
                    label="Имя *"
                    :rules="[requiredRule]"
                  />
                </div>

                <div class="col-12 col-md-6">
                  <q-input
                    v-model="form.middleName"
                    outlined
                    label="Отчество"
                  />
                </div>

                <div class="col-12 col-md-6">
                  <q-input
                    v-model="form.birthDate"
                    outlined
                    type="date"
                    label="Дата рождения *"
                    stack-label
                    :max="today"
                    :rules="[birthDateRule]"
                  />
                </div>

                <div class="col-12 col-md-6">
                  <q-input
                    :model-value="formatCreatedAt(employee.createdAt)"
                    outlined
                    readonly
                    label="Дата создания"
                  />
                </div>
              </div>

              <div class="row justify-end q-gutter-sm q-mt-lg">
                <q-btn
                  flat
                  label="Сбросить"
                  :disable="saving"
                  @click="resetForm"
                />

                <q-btn
                  color="primary"
                  icon="save"
                  label="Сохранить"
                  type="submit"
                  :loading="saving"
                />
              </div>
            </q-form>
          </q-tab-panel>

          <q-tab-panel name="passport">
            <EmployeePassport
              :key="employee.id"
              :employee-id="employee.id"
              :birth-date="employee.birthDate"
            />
          </q-tab-panel>

          <q-tab-panel name="address">
            <EmployeeAddress
              :key="employee.id"
              :employee-id="employee.id"
            />
          </q-tab-panel>
        </q-tab-panels>
      </q-card>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import EmployeePassport from '../../components/employees/EmployeePassport.vue';
import EmployeeAddress from '../../components/employees/EmployeeAddress.vue';
import EmployeeFiles from '../../components/employees/EmployeeFiles.vue';
import EmployeeOperations from '../../components/employees/EmployeeOperations.vue';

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
const route = useRoute();

const API_URL = 'http://localhost:3000/employees';

const employeeId = computed(() => {
  const params = route.params as Record<
    string,
    string | string[]
  >;

  const id = params.id;

  return Array.isArray(id) ? id[0] || '' : id || '';
});

const employee = ref<Employee | null>(null);

const loading = ref(false);
const saving = ref(false);
const loadError = ref('');

const tab = ref('general');

const today = new Date().toISOString().slice(0, 10);

const form = ref<EmployeeForm>({
  lastName: '',
  firstName: '',
  middleName: '',
  birthDate: '',
});

const fullName = computed(() => {
  if (!employee.value) {
    return '';
  }

  return [
    employee.value.lastName,
    employee.value.firstName,
    employee.value.middleName,
  ]
    .filter(Boolean)
    .join(' ');
});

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

function formatCreatedAt(value: string): string {
  return new Date(value).toLocaleString('ru-RU');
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

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Произошла неизвестная ошибка';
}

function resetForm() {
  if (!employee.value) {
    return;
  }

  form.value = {
    lastName: employee.value.lastName,
    firstName: employee.value.firstName,
    middleName: employee.value.middleName || '',
    birthDate: employee.value.birthDate.slice(0, 10),
  };
}

let loadVersion = 0;

async function loadEmployee() {
  const version = ++loadVersion;
  const id = employeeId.value;

  loading.value = true;
  loadError.value = '';
  employee.value = null;

  try {
    const response = await request(`${API_URL}/${id}`);
    const data: Employee = await response.json();

    if (version !== loadVersion) {
      return;
    }

    employee.value = data;
    resetForm();
  } catch (error) {
    if (version === loadVersion) {
      loadError.value = getErrorMessage(error);
    }
  } finally {
    if (version === loadVersion) {
      loading.value = false;
    }
  }
}

async function saveEmployee() {
  if (saving.value || !employee.value) {
    return;
  }

  saving.value = true;

  const id = employeeId.value;

  const body = {
    lastName: form.value.lastName.trim(),
    firstName: form.value.firstName.trim(),
    middleName: form.value.middleName.trim() || null,
    birthDate: form.value.birthDate,
  };

  try {
    const response = await request(
      `${API_URL}/${id}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    );

    const updatedEmployee: Employee = await response.json();

    if (employeeId.value !== id) {
      return;
    }

    employee.value = updatedEmployee;
    resetForm();

    $q.notify({
      type: 'positive',
      message: 'Данные сотрудника сохранены',
    });
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: getErrorMessage(error),
    });
  } finally {
    saving.value = false;
  }
}

watch(
  employeeId,
  () => {
    tab.value = 'general';
    void loadEmployee();
  },
  { immediate: true },
);
</script>
