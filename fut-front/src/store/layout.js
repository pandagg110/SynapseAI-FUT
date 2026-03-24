import { defineStore } from 'pinia'
import { ref } from 'vue'
export const useLayoutStore = defineStore('layout', () => {
	const showSiderbar = ref(true)
	const navBarRoute = ref([])
	const siderbarRoute = ref([])
	const curPath = ref('')

	function getShowSiderbar() {
		return showSiderbar.value
	}

	function setShowSiderbar(visible) {
		showSiderbar.value = visible
	}

	function getNavBarRoute() {
		return navBarRoute.value
	}

	function setNavBarRoute(barRoute) {
		navBarRoute.value = barRoute
	}

	function getSiderbarRoute() {
		return siderbarRoute.value
	}

	function setSiderbarRoute(barRoute) {
		siderbarRoute.value = barRoute
	}

	function getCurPath() {
		return curPath.value
	}

	function setCurPath(path) {
		curPath.value = path
	}

	return {
		showSiderbar,
		navBarRoute,
		siderbarRoute,
		getShowSiderbar,
		setShowSiderbar,
		getNavBarRoute,
		setNavBarRoute,
		getSiderbarRoute,
		setSiderbarRoute,
		getCurPath,
		setCurPath
	}
})
