import axios from 'axios'
import { ElMessage } from 'element-plus'
import { getToken } from '@/utils/auth/index'
import router from '@/router'

// const baseURL = import.meta.env.MODE === 'development' ? '/' : import.meta.env.VITE_APP_BASE_API
// console.log('请求：', import.meta.env, import.meta.env.VITE_APP_BASE_API, baseURL)

const service = axios.create({
	baseURL: '/api/',
	withCredentials: true, // send cookies when cross-domain requests
	timeout: 200000 // request timeout
})

service.interceptors.request.use(
	config => {
		const token = getToken()
		if (token) {
			config.headers["Authorization"] = 'Bearer '+ token; // 让每个请求携带自定义token 请根据实际情况自行修改
		}
		config.url = config.url
		return config
	},
	error => {
		// do something with request error
		console.log('request', error) // for debug
		return Promise.reject(error)
	}
)

service.interceptors.response.use(
	response => {
		if (
			response.config.responseType === "blob" &&
			response.config.url.includes("getFilename")
		) {
			return {
				data: response.data,
				fileName: response.headers["content-disposition"].split(";")[1]
			};
		} else {
			if (response.data.code === 401) {
				ElMessage.warning('token过期')
				return window.location.href = '/#/login'
			} else {
				return response.data;
			}
		}
	},
	error => {
		// 兼容blob下载出错json提示
		if (
			error.response.data instanceof Blob &&
			error.response.data.type.toLowerCase().indexOf("json") !== -1
		) {
			const reader = new FileReader();
			reader.readAsText(error.response.data, "utf-8");
			reader.onload = function(e) {
				const errorMsg = JSON.parse(reader.result).message;
				ElMessage.error({
					content: errorMsg,
					duration: 5000
				});
			};
		} else {
			let code = 0;
			// 首先检查HTTP状态码
			if (error.response && error.response.status) {
				code = error.response.status;
			} else {
				try {
					code = error.response.data.status;
				} catch (e) {
					if (error.toString().indexOf("Error: timeout") !== -1) {
						ElMessage.error({
							content: "网络请求超时",
							duration: 5000
						});
						return Promise.reject(error);
					}
				}
			}
			if (code === 401) {
				ElMessage.warning('token过期')
				return router.replace('/login')
			} else if (code === 403) {
				return router.push({ path: "/401" });
			} else if (code === 302) {
				ElMessage.warning('token过期')
				return router.replace('/login')
			} else if (code) {
				const errorMsg = error.response.data.message;
				if (errorMsg !== undefined) {
					ElMessage.error({
						content: errorMsg,
						duration: 5000
					});
				}
			} else {
				ElMessage.error({
					content: "接口请求失败",
					duration: 5000
				});
			}
		}
		return Promise.reject(error);
	}
);

export default service
