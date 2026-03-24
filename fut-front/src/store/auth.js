import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAuthStore = defineStore('auth', () => {
	const userInfo = ref({})

	function getUserInfo() {
		return userInfo.value
	}

	function setUserInfo(user) {
		userInfo.value = user
		console.log('userInfo.value', userInfo)
	}

	return {
		userInfo,
		getUserInfo,
		setUserInfo
	}
})
