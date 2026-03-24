<template>
	<div class="module-wrap sider-bar" :class="{ collapsed: collapsed }">
		<div class="sys-name-wrap">
			<span class="sys-name">AI FUT管理后台</span>
		</div>
		<el-menu class="menu" unique-opened :default-active="selectedKeys" :default-openeds="[openKey]">
			<!-- 调试信息 -->
			<div v-if="siderBarList.length === 0" style="color: white; padding: 10px;">
				正在加载菜单...
			</div>
			<template v-for="(item, index) of siderBarList">
				<template v-if="!item.hidden">
					<template v-if="item.children && item.children.length > 0">
						<el-sub-menu :index="index.toString()">
							<template #title>
								<el-icon><User /></el-icon>
								<span>{{ item.name }}</span>
							</template>
							<template v-for="(subItem, subIndex) of item.children">
								<el-menu-item v-if="!subItem.hidden" :index="index + '_' + subIndex"
									@click="goto(subItem.path, index, subIndex)">
									{{ subItem.name }}
								</el-menu-item>
							</template>
						</el-sub-menu>
					</template>
					<template v-else>
						<el-menu-item :index="index.toString()" @click="goto(item.path, index)">
							<img class="menu-icon" :src="item.icon" />
							{{ item.name }}
						</el-menu-item>
					</template>
				</template>
			</template>
		</el-menu>
	</div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
const route = useRoute()
const router = useRouter()
const siderBarList = ref([])

const modules = import.meta.glob('@/router/modules/*.js', { eager: true })

const collapsed = ref(false)
let openKey = ref('0')
let selectedKeys = ref('0_0')

const setDefaultSelectedKey = function (siderBars) {
	if (siderBars.length) {
		let firstPath = null
		let path = route.fullPath
		path = path.replace(/\?.*/, '')
		
		for (let i = 0; i < siderBars.length; i++) {
			const item = siderBars[i]
			if (!item.hidden) {
				if (item.children && item.children.length > 0) {
					for (let j = 0; j < item.children.length; j++) {
						if (!item.children[j].hidden) {
							if (!firstPath) {
								firstPath = {
									openKey: i.toString(),
									selectedKeys: `${i}_${j}`
								}
							}

							// 处理空路径的情况（默认子路由）
							const childPath = item.children[j].path === '' ? item.path : `${item.path}/${item.children[j].path}`
							console.log('Checking path:', path, 'against childPath:', childPath)
							if (path === childPath || path.startsWith(childPath)) {
								openKey.value = i.toString()
								selectedKeys.value = `${i}_${j}`
								console.log('Found match:', openKey.value, selectedKeys.value)
								return
							}
						}
					}
				} else {
					if (!firstPath) {
						firstPath = {
							openKey: i.toString(),
							selectedKeys: i.toString()
						}
					}
					console.log('Checking main path:', path, 'against item.path:', item.path)
					if (item.path === path) {
						openKey.value = i.toString()
						selectedKeys.value = i.toString()
						console.log('Found main path match:', openKey.value, selectedKeys.value)
						return
					}
				}
			}
		}

		// 如果没有找到匹配的路由，使用第一个可用的路径
		if (firstPath) {
			openKey.value = firstPath.openKey
			selectedKeys.value = firstPath.selectedKeys
			console.log('openKey:', openKey.value, 'selectedKeys:', selectedKeys.value)
		} else {
			// 如果没有任何可用的路径，设置默认值
			openKey.value = '0'
			selectedKeys.value = '0'
			console.log('No valid path found, using default values')
		}
	} else {
		// 如果没有侧边栏数据，设置默认值
		openKey.value = '0'
		selectedKeys.value = '0'
		console.log('No sidebar data, using default values')
	}
}

function goto(path, index, subIndex) {
	sessionStorage.setItem('menuIdx', index)
	if (parseInt(subIndex) >= 0) {
		sessionStorage.setItem('subMenuIdx', `${index}_${subIndex}`)
	} else {
		sessionStorage.removeItem('subMenuIdx')
	}
	
	// 处理子路由路径
	const parentPath = siderBarList.value[index].path
	const fullPath = path === '' ? parentPath : `${parentPath}/${path}`
	router.push(fullPath)
}

const init = function () {
	const tmpList = []
	Object.keys(modules).forEach(key => {
		tmpList.push(modules[key].default)
	})
	tmpList.sort((a, b) => {
		return a.order - b.order
	})
	siderBarList.value = [...tmpList]
	setDefaultSelectedKey(siderBarList.value)
}
onMounted(() => {
	// 太早拿不到路由信息
	setTimeout(() => {
		init()
	}, 300);
})
</script>

<style lang="less" scoped>
@import url("../assets/style/var.less");

.sider-bar {
	transition: width 0.28s;
	width: 180px;
	flex-shrink: 0;
	font-size: 0;
	overflow: hidden;
	box-sizing: content-box;
	display: flex;
  flex-direction: column;

	&.collapsed {
		width: 48px;

		.sys-name {
			display: none;
		}
	}

	.sys-name-wrap {
		display: flex;
		align-items: center;
		.sys-name {
			background-image: @sys-name-color;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      text-fill-color: transparent;
      font-size: 24px;
		}
	}

	.menu {
		flex: 1;
		margin-top: 28px;
		.menu-icon {
			width: 16px;
			height: 16px;
			margin-right: 10px;
		}
	}
}
</style>
