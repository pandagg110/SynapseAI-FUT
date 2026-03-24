<template>
	<div class="app-wrap">
		<Layout />
	</div>
</template>

<script setup>
import Layout from '@/layout/index.vue'
</script>

<style lang="less" scoped>
@import url("@/assets/style/var");
.app-wrap {
	background-color: #ffffff;
	display: flex;
	flex: 1;
	width: 100%;
	overflow: hidden;
}
</style>
