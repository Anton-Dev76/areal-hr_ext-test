<template>
  <div class="text-h6 q-mb-md">Кадровые операции</div>
  <q-banner v-if="error" class="bg-red-1 text-negative q-mb-md"
    >{{ error }} <q-btn flat label="Повторить" @click="load"
  /></q-banner>
  <template v-else>
    <div v-if="latest" class="q-mb-md">
      Текущее состояние:
      <strong>{{ latest.type === 'fire' ? 'уволен' : 'работает' }}</strong><template
        v-if="latest.type !== 'fire'"
      >
        · {{ departmentName(latest.departmentId) }} · {{ positionName(latest.positionId) }} ·
        {{ latest.salary }} ₽</template
      >
    </div>
    <div v-else class="q-mb-md">Сотрудник ещё не принят на работу</div>
    <q-form class="row q-col-gutter-md" @submit="submit">
      <div v-if="!editing" class="col-12 col-md-4">
        <q-select
          v-model="type"
          :options="typeOptions"
          emit-value
          map-options
          outlined
          label="Операция"
        />
      </div>
      <div v-else class="col-12 text-subtitle1">Изменение последней операции</div>
      <template v-if="editing || type !== 'fire'">
        <div class="col-12 col-md-4">
          <q-select
            v-model="departmentId"
            :options="departmentOptions"
            emit-value
            map-options
            outlined
            label="Отдел *"
            :rules="[required]"
          />
        </div>
        <div class="col-12 col-md-4">
          <q-select
            v-model="positionId"
            :options="positionOptions"
            emit-value
            map-options
            outlined
            label="Должность *"
            :rules="[required]"
          />
        </div>
        <div class="col-12 col-md-4">
          <q-input
            v-model.number="salary"
            type="number"
            min="0"
            max="9999999999.99"
            step="0.01"
            outlined
            label="Зарплата, ₽ *"
            :rules="[salaryRule]"
          />
        </div>
      </template>
      <div class="col-12">
        <q-btn
          color="primary"
          type="submit"
          label="Сохранить операцию"
          :loading="saving"
          :disable="loading"
        /><q-btn v-if="editing" flat label="Отмена" @click="cancelEdit" />
      </div>
    </q-form>
    <div class="text-subtitle1 q-mt-lg">История операций</div>
    <q-list bordered separator class="q-mt-sm">
      <q-item v-if="!operations.length && !loading"
        ><q-item-section>Операций пока нет</q-item-section></q-item
      >
      <q-item v-for="(operation, index) in operations" :key="operation.id">
        <q-item-section
          ><q-item-label
            >{{ operationLabel(operation.type) }} ·
            {{ new Date(operation.createdAt).toLocaleString('ru-RU') }}</q-item-label
          ><q-item-label caption
            >{{ departmentName(operation.departmentId) }} ·
            {{ positionName(operation.positionId) }} · {{ operation.salary ?? '—' }} ₽</q-item-label
          ></q-item-section
        >
        <q-item-section v-if="index === 0" side
          ><div class="row">
            <q-btn
              v-if="operation.type !== 'fire'"
              flat
              round
              color="primary"
              icon="edit"
              aria-label="Изменить последнюю операцию"
              @click="startEdit(operation)"
            /><q-btn
              flat
              round
              color="negative"
              icon="delete"
              aria-label="Удалить последнюю операцию"
              @click="confirmDelete(operation)"
            /></div
        ></q-item-section>
      </q-item>
    </q-list>
  </template>
  <q-spinner v-if="loading" class="q-mt-md" />
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
interface Named {
  id: string;
  name: string;
}
interface Operation {
  id: string;
  type: 'hire' | 'change' | 'fire';
  departmentId: string;
  positionId: string;
  salary: string | null;
  createdAt: string;
}
const props = defineProps<{ employeeId: string }>();
const $q = useQuasar();
const base = 'http://localhost:3000';
const operations = ref<Operation[]>([]);
const departments = ref<Named[]>([]);
const positions = ref<Named[]>([]);
const type = ref<'hire' | 'change' | 'fire'>('hire');
const departmentId = ref<string | null>(null);
const positionId = ref<string | null>(null);
const salary = ref<number | null>(null);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const editing = ref(false);
const latest = computed(() => operations.value[0]);
const departmentOptions = computed(() =>
  departments.value.map((x) => ({ label: x.name, value: x.id })),
);
const positionOptions = computed(() =>
  positions.value.map((x) => ({ label: x.name, value: x.id })),
);
const typeOptions = computed(() =>
  !latest.value || latest.value.type === 'fire'
    ? [{ label: 'Приём на работу', value: 'hire' }]
    : [
        { label: 'Изменение условий', value: 'change' },
        { label: 'Увольнение', value: 'fire' },
      ],
);
function required(v: unknown) {
  return !!v || 'Обязательное поле';
}
function salaryRule(v: unknown) {
  return (
    (v !== null && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0) || 'Укажите зарплату'
  );
}
function departmentName(id: string) {
  return departments.value.find((x) => x.id === id)?.name || 'Отдел недоступен';
}
function positionName(id: string) {
  return positions.value.find((x) => x.id === id)?.name || 'Должность недоступна';
}
function operationLabel(value: Operation['type']) {
  return { hire: 'Приём', change: 'Изменение условий', fire: 'Увольнение' }[value];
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
    const [ops, deps, posts] = await Promise.all([
      request(`${base}/hr-operations/employee/${props.employeeId}`),
      request(`${base}/departments`),
      request(`${base}/positions`),
    ]);
    operations.value = (await ops.json()) as Operation[];
    departments.value = (await deps.json()) as Named[];
    positions.value = (await posts.json()) as Named[];
    const current = operations.value[0];
    editing.value = false;
    type.value = !current || current.type === 'fire' ? 'hire' : 'change';
    departmentId.value = current?.departmentId ?? null;
    positionId.value = current?.positionId ?? null;
    salary.value = current?.salary == null ? null : Number(current.salary);
  } catch (e) {
    error.value = message(e);
  } finally {
    loading.value = false;
  }
}
async function submit() {
  if (saving.value) return;
  saving.value = true;
  try {
    const body = editing.value
      ? {
          departmentId: departmentId.value,
          positionId: positionId.value,
          salary: Number(salary.value),
        }
      : type.value === 'fire'
        ? { employeeId: props.employeeId, type: type.value }
        : {
            employeeId: props.employeeId,
            type: type.value,
            departmentId: departmentId.value,
            positionId: positionId.value,
            salary: Number(salary.value),
          };
    await request(
      editing.value ? `${base}/hr-operations/${latest.value?.id}` : `${base}/hr-operations`,
      {
        method: editing.value ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    await load();
    $q.notify({ type: 'positive', message: 'Операция сохранена' });
  } catch (e) {
    $q.notify({ type: 'negative', message: message(e) });
  } finally {
    saving.value = false;
  }
}
function confirmDelete(operation: Operation) {
  $q.dialog({
    title: 'Удалить последнюю операцию?',
    message: operationLabel(operation.type),
    cancel: true,
  }).onOk(() => {
    void remove(operation);
  });
}
function startEdit(operation: Operation) {
  editing.value = true;
  departmentId.value = operation.departmentId;
  positionId.value = operation.positionId;
  salary.value = operation.salary == null ? null : Number(operation.salary);
}
function cancelEdit() {
  editing.value = false;
  void load();
}
async function remove(operation: Operation) {
  try {
    await request(`${base}/hr-operations/${operation.id}`, { method: 'DELETE' });
    await load();
    $q.notify({ type: 'positive', message: 'Операция удалена' });
  } catch (e) {
    $q.notify({ type: 'negative', message: message(e) });
  }
}
onMounted(() => {
  void load();
});
</script>
