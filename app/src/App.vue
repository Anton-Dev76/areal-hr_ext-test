<template>
  <q-layout view="hHh Lpr fFf">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Меню"
          @click="leftDrawerOpen = !leftDrawerOpen"
        />

        <q-toolbar-title> Areal HR </q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-drawer v-model="leftDrawerOpen" show-if-above bordered :width="240">
      <q-list>
        <q-item clickable to="/users">
          <q-item-section avatar><q-icon name="manage_accounts" /></q-item-section>
          <q-item-section>Пользователи</q-item-section>
        </q-item>
        <q-item clickable to="/change-history">
          <q-item-section avatar><q-icon name="history" /></q-item-section>
          <q-item-section>История изменений</q-item-section>
        </q-item>
        <q-item-label header> Управление персоналом </q-item-label>

        <q-item clickable to="/organizations">
          <q-item-section avatar>
            <q-icon name="business" />
          </q-item-section>

          <q-item-section> Организации </q-item-section>
        </q-item>

        <q-item clickable to="/departments">
          <q-item-section avatar>
            <q-icon name="account_tree" />
          </q-item-section>

          <q-item-section> Отделы </q-item-section>
        </q-item>

        <q-item clickable to="/positions">
          <q-item-section avatar>
            <q-icon name="badge" />
          </q-item-section>

          <q-item-section> Должности </q-item-section>
        </q-item>

        <q-item clickable to="/employees">
          <q-item-section avatar>
            <q-icon name="people" />
          </q-item-section>

          <q-item-section> Сотрудники </q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const leftDrawerOpen = ref(true);
</script>
