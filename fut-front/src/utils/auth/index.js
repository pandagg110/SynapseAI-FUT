import Config from '@/config/setting'
import { store } from "@/store"

export function getToken() {
	const token = localStorage.getItem(Config.TokenKey)
	return token
}

export function setToken(token) {
	localStorage.setItem(Config.TokenKey, token)
}
export function getUserInfo() {
	const token = JSON.parse(localStorage.getItem(Config.UserKey))
	return token
}

export function setUserInfo(userInfo) {
	console.log('setUserInfo', Config.UserKey)
	localStorage.setItem(Config.UserKey, JSON.stringify(userInfo))
	store.auth.setUserInfo(userInfo)
}

export function clearToken() {
	localStorage.clear()
	store.auth.setUserInfo()
}
