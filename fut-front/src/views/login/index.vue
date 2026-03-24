<template>
	<div class="login">
		<div class="login-container">
			<div class="login-content">
				<div class="left-wrap">
					<div class="tech-bg">
						<div class="tech-grid"></div>
						<div class="tech-lines"></div>
					</div>
					<div class="welcome-text">
						<h1>Welcome to</h1>
						<h2>AI Fut管理后台</h2>
						<p>探索无限可能</p>
					</div>
				</div>
				<div class="right-wrap">
					<el-form :model="loginForm" :rules="loginRules" layout="vertical" class="login-form">
						<div class="title">
							<span class="title-text">账号密码登录</span>
							<div class="title-line"></div>
						</div>
						<el-form-item prop="username">
							<el-input v-model="loginForm.username" type="text" auto-complete="off" placeholder="账号" class="tech-input">
								<template #prefix>
									<el-icon><User /></el-icon>
								</template>
							</el-input>
						</el-form-item>
						<el-form-item prop="password">
							<el-input v-model="loginForm.password" type="password" auto-complete="off" placeholder="密码" class="tech-input">
								<template #prefix>
									<el-icon><Key /></el-icon>
								</template>
							</el-input>
						</el-form-item>
						<el-form-item style="width:100%;" class="login-btn">
							<el-button :loading="loading" type="primary" @click="onLogin" class="tech-button">
								<template v-if="!loading">登 录</template>
								<template v-else>登 录 中...</template>
							</el-button>
							<!-- <el-button :loading="loading" type="primary" @click="onRegister" class="tech-button">
								<template v-if="!loading">注册</template>
								<template v-else>注册中...</template>
							</el-button> -->
						</el-form-item>
					</el-form>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { onBeforeMount, reactive, ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { setToken, clearToken, setUserInfo } from '@/utils/auth'
import { userLogin, getinfo } from '@/api/login'
import { ElMessage } from 'element-plus'
import CryptoJS from 'crypto-js'

const loginForm = reactive({
	username: 'admin',
	password: ''
})

const loginRules = reactive({
	username: [{ required: true, trigger: 'blur', message: '用户名不能为空' }],
	password: [{ required: true, trigger: 'blur', message: '密码不能为空' }]
})

let loading = ref(false)

const router = useRouter()
const route = useRoute()

const redirectPath = computed(() => {
  return route.query.redirect || '/boothTaskManage/boothList'
})

const onLogin = () => {
	loading.value = true
	const param = {
		username: loginForm.username,
		password: CryptoJS.MD5(loginForm.password).toString()
	}
	userLogin(param).then(res => {	
		console.log('用户登录:', res)
		if (res.code === 200) {
			const data = res.data || {}
			setToken(data.token)
			setUserInfo(data.admin)
			router.replace(redirectPath.value)
			// 获取用户信息
			// getinfo().then(res => {
			//  if (res.code === 200) {
			//   setUserInfo(res.data)
			//   console.log('用户登录成功 跳转到首页')
			//   router.replace('/userManage')
			//  } else {
			//   ElMessage.error(res.msg)
			//  }
			// })
		} else {
			ElMessage.error(res.msg)
		}
	}).finally(() => {
		loading.value = false
	})
}

// 注册账号
const onRegister = () => {
	router.push('/register')
}

onBeforeMount(() => {
	console.log('onBeforeMount')
	clearToken()
})
</script>

<style lang="less" scoped>

.login {
	flex-grow: 1;
	display: flex;
	justify-content: center;
	align-items: center;
	background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
	min-height: 100vh;
	overflow: hidden;

	.login-container {
		width: 100%;
		max-width: 1200px;
		padding: 20px;
	}

	.login-content {
		display: flex;
		background: rgba(255, 255, 255, 0.05);
		border-radius: 10px;
		backdrop-filter: blur(10px);
		box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);
		overflow: hidden;
	}

	.left-wrap {
		flex: 1;
		position: relative;
		padding: 40px;
		background: linear-gradient(45deg, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.1));
		overflow: hidden;

		.tech-bg {
			position: absolute;
			top: 0;
			left: 0;
			right: 0;
			bottom: 0;
			z-index: 0;

			.tech-grid {
				position: absolute;
				top: 0;
				left: 0;
				right: 0;
				bottom: 0;
				background-image: 
					linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px),
					linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px);
				background-size: 20px 20px;
				animation: gridMove 20s linear infinite;
			}

			.tech-lines {
				position: absolute;
				top: 0;
				left: 0;
				right: 0;
				bottom: 0;
				background: linear-gradient(90deg, transparent 50%, rgba(0, 255, 255, 0.1) 50%);
				background-size: 3px 100%;
				animation: scan 2s linear infinite;
			}
		}

		.welcome-text {
			position: relative;
			z-index: 1;
			color: #fff;

			h1 {
				font-size: 2.5rem;
				margin-bottom: 10px;
				background: linear-gradient(90deg, #00ffff, #0088ff);
				-webkit-background-clip: text;
				-webkit-text-fill-color: transparent;
			}

			h2 {
				font-size: 3rem;
				margin-bottom: 20px;
				text-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
			}

			p {
				font-size: 1.2rem;
				opacity: 0.8;
			}
		}
	}

	.right-wrap {
		flex: 1;
		padding: 40px;
		background: rgba(255, 255, 255, 0.05);
	}

	.title {
		text-align: center;
		margin-bottom: 30px;
		position: relative;

		.title-text {
			font-size: 24px;
			font-weight: 500;
			color: #fff;
			text-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
		}

		.title-line {
			width: 50px;
			height: 2px;
			background: linear-gradient(90deg, #00ffff, #0088ff);
			margin: 10px auto;
		}
	}

	.tech-input {
		:deep(.el-input__wrapper) {
			background: rgba(255, 255, 255, 0.05);
			box-shadow: 0 0 10px rgba(0, 255, 255, 0.1);
			border: 1px solid rgba(0, 255, 255, 0.2);
			border-radius: 4px;
			transition: all 0.3s;

			&:hover, &:focus {
				box-shadow: 0 0 15px rgba(0, 255, 255, 0.2);
				border-color: rgba(0, 255, 255, 0.4);
			}
		}

		:deep(.el-input__inner) {
			color: #fff;
			padding: 0 8px;
		}

		:deep(.el-icon) {
			color: #00ffff;
		}
	}

	.tech-button {
		background: linear-gradient(90deg, #00ffff, #0088ff);
		border: none;
		box-shadow: 0 0 10px rgba(0, 255, 255, 0.3);
		transition: all 0.3s;

		&:hover {
			transform: translateY(-2px);
			box-shadow: 0 0 15px rgba(0, 255, 255, 0.5);
		}
	}

	.login-btn {
		display: flex;
		gap: 20px;
		justify-content: center;
	}
}

@keyframes gridMove {
	0% {
		background-position: 0 0;
	}
	100% {
		background-position: 20px 20px;
	}
}

@keyframes scan {
	0% {
		transform: translateY(-100%);
	}
	100% {
		transform: translateY(100%);
	}
}
</style>
