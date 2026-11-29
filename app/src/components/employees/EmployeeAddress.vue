<template>
  <div>
    <div class="text-h6 q-mb-md">
      Адрес сотрудника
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
          @click="loadAddress"
        />
      </template>
    </q-banner>

    <template v-else>
      <q-banner
        v-if="!address"
        rounded
        class="bg-blue-1 text-primary q-mb-lg"
      >
        <template #avatar>
          <q-icon name="info" />
        </template>

        Адрес сотрудника ещё не добавлен.
        Заполните форму и нажмите «Сохранить».
      </q-banner>

      <q-form @submit="saveAddress">
        <div class="row q-col-gutter-md">
          <div class="col-12 col-md-6">
            <q-input
              v-model="form.region"
              outlined
              label="Регион *"
              :disable="saving"
              :rules="[requiredRule]"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.city"
              outlined
              label="Город *"
              :disable="saving"
              :rules="[requiredRule]"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.street"
              outlined
              label="Улица"
              :disable="saving"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.house"
              outlined
              label="Дом"
              :disable="saving"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.building"
              outlined
              label="Корпус"
              :disable="saving"
            />
          </div>

          <div class="col-12 col-md-6">
            <q-input
              v-model="form.apartment"
              outlined
              label="Квартира"
              :disable="saving"
            />
          </div>

          <div v-if="address" class="col-12 col-md-6">
            <q-input
              :model-value="formatCreatedAt(address.createdAt)"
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

interface Address {
  id: string;
  employeeId: string;
  region: string;
  city: string;
  street: string | null;
  house: string | null;
  building: string | null;
  apartment: string | null;
  createdAt: string;
}

interface AddressForm {
  region: string;
  city: string;
  street: string;
  house: string;
  building: string;
  apartment: string;
}

const props = defineProps<{
  employeeId: string;
}>();

const $q = useQuasar();

const API_URL = 'http://localhost:3000/addresses';

const address = ref<Address | null>(null);
const loading = ref(false);
const saving = ref(false);
const loadError = ref('');

const form = ref<AddressForm>({
  region: '',
  city: '',
  street: '',
  house: '',
  building: '',
  apartment: '',
});

function requiredRule(value: string): boolean | string {
  return !!value?.trim() || 'Обязательное поле';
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
  if (address.value) {
    form.value = {
      region: address.value.region,
      city: address.value.city,
      street: address.value.street || '',
      house: address.value.house || '',
      building: address.value.building || '',
      apartment: address.value.apartment || '',
    };

    return;
  }

  form.value = {
    region: '',
    city: '',
    street: '',
    house: '',
    building: '',
    apartment: '',
  };
}

let loadVersion = 0;

async function loadAddress() {
  const version = ++loadVersion;
  const id = props.employeeId;

  loading.value = true;
  loadError.value = '';
  address.value = null;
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
        address.value = null;
        resetForm();
      }

      return;
    }

    if (!response.ok) {
      throw new Error(await getResponseError(response));
    }

    const data: Address = await response.json();

    if (version !== loadVersion) {
      return;
    }

    address.value = data;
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

async function saveAddress() {
  if (saving.value || loading.value || loadError.value) {
    return;
  }

  saving.value = true;

  const id = props.employeeId;
  const isEditing = address.value !== null;

  const addressData = {
    region: form.value.region.trim(),
    city: form.value.city.trim(),
    street: form.value.street.trim() || null,
    house: form.value.house.trim() || null,
    building: form.value.building.trim() || null,
    apartment: form.value.apartment.trim() || null,
  };

  const body = isEditing
    ? addressData
    : {
        employeeId: id,
        ...addressData,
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

    const data: Address = await response.json();

    if (props.employeeId !== id) {
      return;
    }

    address.value = data;
    resetForm();

    $q.notify({
      type: 'positive',
      message: isEditing
        ? 'Адрес сотрудника обновлён'
        : 'Адрес сотрудника добавлен',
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
    void loadAddress();
  },
  { immediate: true },
);
</script>