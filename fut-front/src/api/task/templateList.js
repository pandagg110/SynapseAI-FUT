import request from '../request'

// 模板列表 @贤国
export function templateGet(params) {
	return request({
		url: '/v1/template',
		method: 'get',
		params
	})
}

// 删除模板 @贤国
export function templateDelete(data) {
	return request({
		url: '/v1/template',
		method: 'delete',
		data
	})
}

// 模板使用用户列表 @贤国
export function templateUserGet(params) {
	return request({
		url: '/v1/template/user',
		method: 'get',
		params
	})
}
