<template>
  <div class="page-title" :class="{'has-breadcrumb': breadcrumb.length }">
    <el-breadcrumb v-if="breadcrumb.length" class="breadcrumb" separator="/">
      <el-breadcrumb-item v-for="(item, index) in breadcrumb" :key="index">
        <router-link v-if="item.link" :to="{path: item.link}">{{ item.name }}</router-link>
        <span v-else>{{ item.name }}</span>
      </el-breadcrumb-item>
    </el-breadcrumb>
    <div class="title-wrap">
      <div class="title-container">
        <div class="title">{{ title }}</div>
        <slot name="left"></slot>
      </div>
      <slot name="right"></slot>
    </div>
    <slot></slot>
  </div>
</template>

<script setup>
  defineProps({
    title: {
      type: String,
      default: ''
    },
    breadcrumb: {
      type: Array,
      default: []
    }
  })
</script>

<style lang="less" scoped>
  .page-title {
    padding: 0 16px;
    display: flex;
    align-items: center;
    border-bottom: 1px solid #E1E6F1;
    background-color: #F8FAFF;
    box-sizing: border-box;

    .title-wrap {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;

      .title-container {
        display: flex;
        align-items: center;

        .title {
          font-family: PingFangSC-Regular;
          font-size: 20px;
          color: #0A1C40;
          line-height: 63px;
          font-weight: 400;
        }
      }
    }

    &.has-breadcrumb {
      flex-direction: column;
      align-items: flex-start;

      .breadcrumb {
        margin: 16px 0;
      }

      .title-container {
        margin-bottom: 16px;

        .title {
          line-height: 28px;
        }
      }
    }
  }
</style>
