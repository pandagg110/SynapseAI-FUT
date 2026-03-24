<template>
  <section class="app-navbar animated slideInDown">
    <div></div>
    <!-- <div class="menu-list">
      <el-breadcrumb>
        <el-breadcrumb-item v-for="item in breadcrumbs" :to="{ path: item.path }">{{ item.name }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div> -->
    <slot></slot>
    <div class="user-info">
      <span>{{ userInfo?.userName }}</span>
      <el-button type="primary" link class="logout" @click="onLogout">退出</el-button>
    </div>
  </section>
</template>

<script setup>
import { ref, watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { getUserInfo } from '@/utils/auth';
import menus from '../router/menu.js';
import { clearToken } from '@/utils/auth'

const router = useRouter();
const route = useRoute();
const path = ref('');
const userInfo = computed(() => {
  const user = getUserInfo();
  console.log('userInfo:', user);
  // if (!user?.userId) {
  //   router.push('/login');
  // }
  return user;
});

const getPaths = function (arr, p) {
  const paths = [];
  for (let index = 0; index < arr.length; index++) {
    const { name, path, children } = arr[index];
    if (path === p) {
      paths.push({
        name,
        path,
      });
      break;
    } else {
      if (p.startsWith(path)) {
        paths.push({
          name,
          path,
        });
      }
      if (children && children.length) {
        paths.push(...getPaths(children, p));
      }
    }
  }
  return paths;
};

const breadcrumbs = computed(() => {
  return getPaths(menus, path.value);
});

watch(route, async (newData, oldData) => {
  path.value = route.path;
});

// 退出登录
const onLogout = () => {
  clearToken()
  router.replace('/login')
}
</script>

<style lang="less" scoped>
.app-navbar {
  height: 48px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  overflow: hidden;
  position: relative;
  padding: 0 16px;
  flex-shrink: 0;

  .menu-list {
    display: flex;
    align-items: center;
    flex-grow: 1;

    .title {
      cursor: pointer;
      font-family: PingFangSC-Medium;
      font-size: 22px;
      color: #0a1c40;
      letter-spacing: -1px;
      text-align: center;
      font-weight: 500;
      margin-right: 24px;
      flex-shrink: 0;
    }

    .arco-menu-light {
      font-size: 14px;
      background-color: #fff;

      .arco-menu-item {
        background-color: transparent;

        &.arco-menu-selected,
        &:hover {
          color: #366ad9;
          background-color: rgb(var(--link-5));
          border-radius: 4px;
        }
      }
    }
  }

  .user-info {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    .balance {
      margin-right: 28px;
    }
    .logout {
      margin-left: 16px;
    }
  }
}
</style>
