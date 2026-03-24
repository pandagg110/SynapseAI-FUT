import { createRouter, createWebHashHistory } from 'vue-router'
import menu from './menu'
import Config from '@/config/setting'
import { getUserInfo } from '@/utils/auth'
import { store } from '@/store/index'

const router = createRouter({
	history: createWebHashHistory(),
	linkActiveClass: 'is-active',
	scrollBehavior: () => ({ top: 0 }),
	routes: [
		{
			path: '/',
			name: 'index',
			component: () => import('@/views/index'),
			redirect: '/boothTaskManage/boothList',
			meta: {
				title: '展台列表',
			}
		},
		{
			path: '/register',
			name: 'register',
			component: () => import('@/views/login/register'),
			meta: {
				title: '注册',
			}
		},
		{
			path: '/login',
			name: 'login',
			component: () => import('@/views/login/index'),
			meta: {
				title: '登录',
			}
		},
		...menu,
		{
			path: '/:pathMatch(.*)*',
			name: 'notFound',
			component: () => import('@/views/error/notfound')
		}
	]
})

// console.log('router.routes,', menu)

router.beforeEach(async (to, from, next) => {
	if (to.meta.title) {
		document.title = Config.title + ' - ' + to.meta.title
	}
	console.log('router beforeEach:', to, from)
	// 名单内展示左侧菜单栏
	if (Config.siderList.includes(to.path)) {
		store.layout.setShowSiderbar(false)
	} else {
		store.layout.setShowSiderbar(true)
	}
	const userInfo = getUserInfo()
	if (userInfo && userInfo.id) {
		// TODO: 需要调用接口查看是否已经获取用户角色、权限等信息，并做相应的处理
		next()
	} else {
		// 检查是否在白名单内，支持带参数的路由
		const isInWhitelist = Config.whitelist.some(path => {
			// 对于白名单中的路径，只要路径部分匹配即可
			return to.path === path || to.path.startsWith(path + '/')
		})
		if (isInWhitelist) { // 判断是否在白名单内
			next()
		} else {
			console.log('完整路径:', to.fullPath, encodeURIComponent(to.fullPath))
			next(`/login?redirect=${encodeURIComponent(to.fullPath)}`) // 否则全部重定向到登录页
		}
	}
})

export default router
