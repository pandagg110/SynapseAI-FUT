<template>
  <div class="page-wrap">
    <div class="title">AI FUT管理后台</div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = new useRouter()

const onCreateClick = () => {
  router.push('/task/create')
}
</script>

<style lang="less" scoped>
@import url("@/assets/style/var");
.title {
  margin-top: 20px;
  font-size: 20px;
}
.btn {
  background-color: @background-color;
  border: 1px solid @border-color;
  border-radius: @border-radius;
  border: none;
  color: white;
  padding: 12px 24px;
  border-radius: 8px;
  transition: all 0.3s ease;
  margin-top: 48px;
  width: 120px;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(64, 158, 255, 0.3);
  }
}
</style>
