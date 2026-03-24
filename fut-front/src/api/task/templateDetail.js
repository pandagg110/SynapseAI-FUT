import request from '../request'

// 模板信息 @贤国
export function templateInfoGet(params) {
	return request({
		url: '/v1/template/info',
		method: 'get',
		params
	})
}

// 获取ai模型列表 @贤国
export function dictOptionsAiModelGet(params) {
	return request({
		url: '/v1/dict/options/ai_model',
		method: 'get',
		params
	})
}

// 添加模板 @贤国
export function templatePost(data) {
	return request({
		url: '/v1/template',
		method: 'post',
		data
	})
}

// 更新模板 @贤国
export function templatePut(data) {
	return request({
		url: '/v1/template',
		method: 'put',
		data
	})
}
