// import host from './host'
import request from './request'

// 注册 @贤国
export function userRegister(data) {
	return request({
		url: '/v1/user/register',
		method: 'post',
		data
	})
}

// 登录 @贤国
export function userLogin(data) {
	return request({
		url: '/admin/login',
		method: 'post',
		data
	})
}

// 获取管理员信息 @贤国
export function getinfo(params) {
	return request({
		url: '/v1/getinfo',
		method: 'get',
		params
	})
}
