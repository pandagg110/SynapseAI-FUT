import { useRouter } from 'vue-router'
import { clearToken } from '@/utils/auth'
const router = useRouter()

export const logout = () => {
    clearToken()
    router.replace('/login')
}