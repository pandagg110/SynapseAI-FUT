export default {
	/**
	 * @description 记住密码状态下的token在Cookie中存储的天数，默认1天
	 */
	tokenCookieExpires: 1,
	/**
	 * @description 记住密码状态下的密码在Cookie中存储的天数，默认1天
	 */
	passCookieExpires: 1,
	/**	
	 * @description token key
	 */
	TokenKey: 'AI-FUT-ADMIN-TOKEN',
	/**
	 * @description User key
	 */
	UserKey: 'userInfo',
	/**
	 * 路由白名单
	 */
	whitelist: ['/login', '/register'],
	// 菜单不显示名单
	siderList: ['/login', '/register'],
	// 项目名称
	title: 'AI Fut管理平台'
}
