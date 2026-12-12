<template>
  <q-page padding>
    <div class="text-h4 q-mb-sm">Кадровый учёт</div>
    <p class="text-body1 text-grey-8">Выберите раздел для работы с организациями и сотрудниками.</p>
    <div class="row q-col-gutter-md q-mt-md">
      <div v-for="item in sections" :key="item.to" class="col-12 col-sm-6 col-md-4">
        <q-card flat bordered class="full-height">
          <q-card-section class="row items-center q-gutter-md"
            ><q-icon :name="item.icon" color="primary" size="32px" />
            <div class="text-h6">{{ item.label }}</div></q-card-section
          >
          <q-card-actions
            ><q-btn flat color="primary" label="Открыть" :to="item.to"
          /></q-card-actions>
        </q-card>
      </div>
    </div>
  </q-page>
</template>
<script setup lang="ts">
const sections = [
  { to: '/organizations', label: 'Организации', icon: 'business' },
  { to: '/departments', label: 'Отделы', icon: 'account_tree' },
  { to: '/positions', label: 'Должности', icon: 'badge' },
  { to: '/employees', label: 'Сотрудники', icon: 'people' },
  { to: '/change-history', label: 'История изменений', icon: 'history' },
];
</script>
