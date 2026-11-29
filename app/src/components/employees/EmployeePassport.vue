<template>
  <div>
    <div class="text-h6 q-mb-md">
      Паспортные данные
    </div>

    <div v-if="loading" class="flex flex-center q-pa-lg">
      <q-spinner color="primary" size="40px" />
    </div>

    <q-banner
      v-else-if="loadError"
      rounded
      class="bg-red-1 text-negative"
    >
      {{ loadError }}

      <template #action>
        <q-btn
          flat
          color="negative"
          label="Повторить"
          @click="loadPassport"
        />
      </template>
    </q-banner>

    <template v-else>
      <q-banner
        v-if="!passport"
        rounded
        class="bg-blue-1 text-primary q-mb-lg"
      >
        <template #avatar>
          <q-icon name="info" />
        </template>

        Паспортные данные ещё не добавлены.
        Заполните форму и нажмите «Сохранить».
      </q-banner>

      <q-form @submit="savePassport">
        <div class="row q-col-gutter-md">
          <div class="col-12 col-md-6">
            <q-input
              v-model="form.series"
              outlined
              label="Серия паспорта *"
              mask="####"
              inputmode="numeric"
              :disable="saving"
              :rules="[seriesRule]"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.number"
              outlined
              label="Номер паспорта *"
              mask="######"
              inputmode="numeric"
              :disable="saving"
              :rules="[numberRule]"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.issuedAt"
              outlined
              type="date"
              label="Дата выдачи *"
              stack-label
              :min="birthDate"
              :max="today"
              :disable="saving"
              :rules="[issuedAtRule]"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.divisionCode"
              outlined
              label="Код подразделения *"
              mask="###-###"
              inputmode="numeric"
              :disable="saving"
              :rules="[divisionCodeRule]"
            />
          </div>

          <div class="col-12">
            <q-input
              v-model="form.issuedBy"
              outlined
              type="textarea"
              autogrow
              label="Кем выдан *"
              :disable="saving"
              :rules="[requiredRule]"
            />
          </div>

          <div v-if="passport" class="col-12 col-md-6">
            <q-input
              :model-value="formatCreatedAt(passport.createdAt)"
              outlined
              readonly
              label="Дата добавления"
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
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useQuasar } from 'quasar';

interface Passport {
  id: string;
  employeeId: string;
  series: string;
  number: string;
  issuedBy: string;
  issuedAt: string;
  divisionCode: string;
  createdAt: string;
}

interface PassportForm {
  series: string;
  number: string;
  issuedBy: string;
  issuedAt: string;
  divisionCode: string;
}

const props = defineProps<{
  employeeId: string;
  birthDate: string;
}>();

const $q = useQuasar();

const API_URL = 'http://localhost:3000/passports';

const passport = ref<Passport | null>(null);
const loading = ref(false);
const saving = ref(false);
const loadError = ref('');

const today = new Date().toISOString().slice(0, 10);

const form = ref<PassportForm>({
  series: '',
  number: '',
  issuedBy: '',
  issuedAt: '',
  divisionCode: '',
});

function requiredRule(value: string): boolean | string {
  return !!value?.trim() || 'Обязательное поле';
}

function seriesRule(value: string): boolean | string {
  return /^\d{4}$/.test(value) ||
    'Серия должна содержать 4 цифры';
}

function numberRule(value: string): boolean | string {
  return /^\d{6}$/.test(value) ||
    'Номер должен содержать 6 цифр';
}

function divisionCodeRule(value: string): boolean | string {
  return /^\d{3}-\d{3}$/.test(value) ||
    'Введите код в формате 000-000';
}

function issuedAtRule(value: string): boolean | string {
  if (!value) {
    return 'Укажите дату выдачи';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return 'Некорректная дата выдачи';
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return 'Некорректная дата выдачи';
  }

  if (value > today) {
    return 'Дата выдачи не может быть в будущем';
  }

  if (value < props.birthDate.slice(0, 10)) {
    return 'Дата выдачи не может быть раньше даты рождения';
  }

  return true;
}

function formatCreatedAt(value: string): string {
  return new Date(value).toLocaleString('ru-RU');
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Произошла неизвестная ошибка';
}

async function getResponseError(
  response: Response,
): Promise<string> {
  const data = await response.json().catch(() => null);

  return Array.isArray(data?.message)
    ? data.message.join('; ')
    : data?.message || `Ошибка HTTP ${response.status}`;
}

function resetForm() {
  if (passport.value) {
    form.value = {
      series: passport.value.series,
      number: passport.value.number,
      issuedBy: passport.value.issuedBy,
      issuedAt: passport.value.issuedAt.slice(0, 10),
      divisionCode: passport.value.divisionCode,
    };

    return;
  }

  form.value = {
    series: '',
    number: '',
    issuedBy: '',
    issuedAt: '',
    divisionCode: '',
  };
}

let loadVersion = 0;

async function loadPassport() {
  const version = ++loadVersion;
  const id = props.employeeId;

  loading.value = true;
  loadError.value = '';
  passport.value = null;
  resetForm();

  try {
    const response = await fetch(
      `${API_URL}/employee/${id}`,
    );

    if (response.status === 404) {
      const employeeResponse = await fetch(
        `http://localhost:3000/employees/${id}`,
      );

      if (!employeeResponse.ok) {
        throw new Error(
          await getResponseError(employeeResponse),
        );
      }

      if (version === loadVersion) {
        passport.value = null;
        resetForm();
      }

      return;
    }

    if (!response.ok) {
      throw new Error(await getResponseError(response));
    }

    const data: Passport = await response.json();

    if (version !== loadVersion) {
      return;
    }

    passport.value = data;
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

async function savePassport() {
  if (saving.value || loading.value || loadError.value) {
    return;
  }

  saving.value = true;

  const id = props.employeeId;
  const isEditing = passport.value !== null;

  const passportData = {
    series: form.value.series,
    number: form.value.number,
    issuedBy: form.value.issuedBy.trim(),
    issuedAt: form.value.issuedAt,
    divisionCode: form.value.divisionCode,
  };

  const body = isEditing
    ? passportData
    : {
        employeeId: id,
        ...passportData,
      };

  try {
    const response = await fetch(
      isEditing
        ? `${API_URL}/employee/${id}`
        : API_URL,
      {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    );

    if (!response.ok) {
      throw new Error(await getResponseError(response));
    }

    const data: Passport = await response.json();

    if (props.employeeId !== id) {
      return;
    }

    passport.value = data;
    resetForm();

    $q.notify({
      type: 'positive',
      message: isEditing
        ? 'Паспортные данные обновлены'
        : 'Паспортные данные добавлены',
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
  () => props.employeeId,
  () => {
    void loadPassport();
  },
  { immediate: true },
);
</script>