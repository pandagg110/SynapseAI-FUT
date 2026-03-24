
import { createPinia } from 'pinia'
import { useLayoutStore } from './layout'
import { useAuthStore } from './auth'
const pinia = createPinia()
let store = {}

function register() {
	store = {
		layout: useLayoutStore(),
		auth: useAuthStore()
	}
}

export {
	pinia,
	register,
	store
}
