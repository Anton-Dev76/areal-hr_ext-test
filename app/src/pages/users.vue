<template>
  <q-page padding>
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-h5">Пользователи</div>
        <div class="text-grey-7">Администраторы и менеджеры по персоналу</div>
      </div>
      <q-btn color="primary" icon="add" label="Добавить пользователя" @click="openCreate" />
    </div>
    <q-banner class="bg-orange-1 text-warning q-mb-md"
      >Вход и проверка прав ещё не реализованы. Раздел предназначен для локальной работы с тестовыми
      данными.</q-banner
    >
    <q-banner v-if="error" class="bg-red-1 text-negative q-mb-md"
      >{{ error }} <q-btn flat label="Повторить" @click="load"
    /></q-banner>
    <q-table
      :rows="users"
      :columns="columns"
      row-key="id"
      :loading="loading"
      no-data-label="Пользователи не найдены"
      flat
      bordered
    >
      <template #body-cell-role="slot"
        ><q-td :props="slot">{{
          slot.row.role === 'admin' ? 'Администратор' : 'Менеджер'
        }}</q-td></template
      >
      <template #body-cell-actions="slot"
        ><q-td :props="slot"
          ><q-btn flat round icon="edit" aria-label="Изменить" @click="openEdit(slot.row)" /><q-btn
            flat
            round
            color="negative"
            icon="delete"
            aria-label="Удалить"
            @click="confirmDelete(slot.row)" /></q-td
      ></template>
    </q-table>
    <q-dialog v-model="dialog" persistent>
      <q-card style="width: 550px; max-width: 90vw">
        <q-card-section class="text-h6">{{
          editingId ? 'Изменить пользователя' : 'Новый пользователь'
        }}</q-card-section>
        <q-form @submit="save">
          <q-card-section class="q-gutter-sm">
            <q-input
              v-model="form.lastName"
              outlined
              label="Фамилия *"
              maxlength="100"
              :rules="[required]"
            />
            <q-input
              v-model="form.firstName"
              outlined
              label="Имя *"
              maxlength="100"
              :rules="[required]"
            />
            <q-input v-model="form.middleName" outlined label="Отчество" maxlength="100" />
            <q-input
              v-model="form.login"
              outlined
              label="Логин *"
              maxlength="100"
              :rules="[loginRule]"
              hint="Латинские буквы, цифры, точка, дефис или подчёркивание"
            />
            <q-input
              v-model="form.password"
              outlined
              type="password"
              :label="editingId ? 'Новый пароль (необязательно)' : 'Пароль *'"
              maxlength="128"
              :rules="[passwordRule]"
            />
            <q-select
              v-model="form.role"
              outlined
              label="Роль *"
              :options="roleOptions"
              emit-value
              map-options
            />
          </q-card-section>
          <q-card-actions align="right"
            ><q-btn flat label="Отмена" :disable="saving" @click="dialog = false" /><q-btn
              color="primary"
              type="submit"
              label="Сохранить"
              :loading="saving"
          /></q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useQuasar, type QTableColumn } from 'quasar';
type Role = 'admin' | 'manager';
interface User {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  login: string;
  role: Role;
}
const base = 'http://localhost:3000/users';
const $q = useQuasar();
const users = ref<User[]>([]);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const dialog = ref(false);
const editingId = ref<string | null>(null);
const emptyForm = () => ({
  firstName: '',
  lastName: '',
  middleName: '',
  login: '',
  password: '',
  role: 'manager' as Role,
});
const form = ref(emptyForm());
const roleOptions = [
  { label: 'Администратор', value: 'admin' },
  { label: 'Менеджер по персоналу', value: 'manager' },
];
const columns: QTableColumn<User>[] = [
  { name: 'lastName', label: 'Фамилия', field: 'lastName', align: 'left' },
  { name: 'firstName', label: 'Имя', field: 'firstName', align: 'left' },
  { name: 'middleName', label: 'Отчество', field: 'middleName', align: 'left' },
  { name: 'login', label: 'Логин', field: 'login', align: 'left' },
  { name: 'role', label: 'Роль', field: 'role', align: 'left' },
  { name: 'actions', label: 'Действия', field: 'id', align: 'right' },
];
function required(v: string) {
  return !!v?.trim() || 'Обязательное поле';
}
function loginRule(v: string) {
  return /^[a-zA-Z0-9._-]+$/.test(v.trim()) || 'Укажите корректный логин';
}
function passwordRule(v: string) {
  return (editingId.value && !v) || (v.length >= 8 && v.length <= 128) || 'От 8 до 128 символов';
}
function message(e: unknown) {
  return e instanceof Error ? e.message : 'Неизвестная ошибка';
}
async function request(url: string, options?: RequestInit) {
  const r = await fetch(url, options);
  if (!r.ok) {
    const d = await r.json().catch(() => null);
    throw new Error(
      Array.isArray(d?.message) ? d.message.join('; ') : d?.message || `Ошибка HTTP ${r.status}`,
    );
  }
  return r;
}
async function load() {
  loading.value = true;
  error.value = '';
  try {
    users.value = (await (await request(base)).json()) as User[];
  } catch (e) {
    error.value = message(e);
  } finally {
    loading.value = false;
  }
}
function openCreate() {
  editingId.value = null;
  form.value = emptyForm();
  dialog.value = true;
}
function openEdit(user: User) {
  editingId.value = user.id;
  form.value = {
    firstName: user.firstName,
    lastName: user.lastName,
    middleName: user.middleName || '',
    login: user.login,
    password: '',
    role: user.role,
  };
  dialog.value = true;
}
async function save() {
  if (saving.value) return;
  saving.value = true;
  try {
    const body = {
      ...form.value,
      firstName: form.value.firstName.trim(),
      lastName: form.value.lastName.trim(),
      middleName: form.value.middleName.trim() || null,
      login: form.value.login.trim(),
      ...(editingId.value && !form.value.password ? { password: undefined } : {}),
    };
    await request(editingId.value ? `${base}/${editingId.value}` : base, {
      method: editingId.value ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    dialog.value = false;
    form.value.password = '';
    await load();
    $q.notify({ type: 'positive', message: 'Пользователь сохранён' });
  } catch (e) {
    $q.notify({ type: 'negative', message: message(e) });
  } finally {
    saving.value = false;
  }
}
function confirmDelete(user: User) {
  $q.dialog({
    title: 'Удалить пользователя?',
    message: `${user.lastName} ${user.firstName}`,
    cancel: true,
  }).onOk(() => {
    void remove(user);
  });
}
async function remove(user: User) {
  try {
    await request(`${base}/${user.id}`, { method: 'DELETE' });
    await load();
    $q.notify({ type: 'positive', message: 'Пользователь удалён' });
  } catch (e) {
    $q.notify({ type: 'negative', message: message(e) });
  }
}
onMounted(() => {
  void load();
});
</script>
