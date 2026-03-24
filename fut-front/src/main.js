import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { pinia, register } from '@/store'
import router from '@/router'
import App from '@/App.vue'
import 'element-plus/dist/index.css'
import '@/assets/style/index.less'
import 'virtual:svg-icons-register'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import SvgIcon from '@/components/SvgIcon/index.vue'
import PageTitle from '@/components/PageTitle/index'

const app = createApp(App)
app.use(pinia)
app.use(router)
app.use(ElementPlus, {
	locale: zhCn
})
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
	app.component(key, component)
}

register()
app.component('SvgIcon', SvgIcon)
app.component('PageTitle', PageTitle)

app.mount('#app')

app.config.errorHandler = err => {
	console.error('未知错误：', err)
}
