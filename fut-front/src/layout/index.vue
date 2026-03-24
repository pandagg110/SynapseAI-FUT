<template>
	<!-- 登录页面特殊处理 -->
	<AppMain v-if="isLoginPage" />
	<!-- 其他页面 -->
	<template v-else>
		<!-- 左侧菜单栏 -->
		<Siderbar v-if="showSiderbar" />
		<!-- 右侧内容区 -->
		<div class="main-content">
			<!-- 顶部导航栏 -->
			<Suspense>
				<Navbar v-if="userId" />
			</Suspense>
			<AppMain></AppMain>
		</div>
	</template>
</template>

<script setup>
import { watch, ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { store } from '@/store/index'
import Siderbar from './siderbar'
import Navbar from './navbar'
import AppMain from './appMain'
import { getUserInfo } from '@/utils/auth'

const router = useRouter()
const route = useRoute()
let userId = ref(0)
const showSiderbar = ref(store.layout.getShowSiderbar())

const isLoginPage = computed(() => {
	return route.path === '/login' || route.path === '/register'
})

watch(() => store.layout.getShowSiderbar(), (newValue) => {
  showSiderbar.value = newValue
})


watch(() => store.auth.userInfo, (newValue, oldValue) => {
	if (!newValue || !newValue.id) {
		userId.value = 0
		if (!isLoginPage.value) {
			router.replace('/login')
		}
	} else {
		userId.value = newValue.id
	}
  },
  { deep: true }
)

onMounted(() => {
	const userInfo = getUserInfo()
	if (userInfo && userInfo.id) {
		store.auth.setUserInfo(userInfo)
	}
}) 
</script>

<style lang="less" scoped>
.main-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	overflow: hidden;
}
</style>
