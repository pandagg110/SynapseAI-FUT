<template>
  <div class="task-form">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>{{ formTitle }}</span>
          <el-button type="primary" @click="submitForm">
            <el-icon><Check /></el-icon>
            保存
          </el-button>
          <el-button @click="goBack">
            <el-icon><ArrowLeft /></el-icon>
            返回
          </el-button>
        </div>
      </template>
      
      <el-form :model="form" :rules="rules" ref="ruleFormRef" label-width="120px">
        <el-form-item label="任务名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入任务名称" />
        </el-form-item>
        
        <el-form-item label="任务类型" prop="task_type">
          <el-select v-model="form.task_type" placeholder="请选择任务类型">
            <el-option label="签到" value="sign_in" />
            <el-option label="集章" value="checkpoint" />
            <el-option label="问答" value="quiz" />
            <el-option label="社交分享" value="social_share" />
            <el-option label="展台互动" value="booth_interaction" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="奖励数量" prop="reward_amount">
          <el-input-number v-model="form.reward_amount" :min="1" :max="1000" placeholder="请输入奖励数量" />
        </el-form-item>
        

        
        <el-form-item label="生效时间" required>
          <el-date-picker
            v-model="form.timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            style="width: 100%"
            @change="handleTimeRangeChange"
          />
        </el-form-item>
        
        <el-form-item label="任务描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请输入任务描述"
          />
        </el-form-item>
        
        <el-form-item label="任务状态">
          <el-switch v-model="form.status" active-value="active" inactive-value="inactive" />
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Check, ArrowLeft } from '@element-plus/icons-vue'
import { createTask, updateTask, getTaskDetail } from '@/api/task/taskList'

const router = useRouter()
const route = useRoute()
const ruleFormRef = ref()

const form = ref({
  id: '',
  name: '',
  task_type: 'sign_in',
  reward_amount: 10,
  start_time: '',
  end_time: '',
  timeRange: [],
  description: '',
  status: 'active'
})

const rules = {
  name: [
    { required: true, message: '请输入任务名称', trigger: 'blur' },
    { min: 1, max: 50, message: '长度在 1 到 50 个字符', trigger: 'blur' }
  ],
  task_type: [
    { required: true, message: '请选择任务类型', trigger: 'change' }
  ],
  reward_amount: [
    { required: true, message: '请输入奖励数量', trigger: 'blur' }
  ],
  description: [
    { max: 200, message: '长度不超过 200 个字符', trigger: 'blur' }
  ]
}

const formTitle = computed(() => {
  return form.value.id ? '编辑任务' : '新增任务'
})

// 时间格式化函数
const formatDateTime = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  const seconds = String(d.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// 处理时间范围变化
const handleTimeRangeChange = (val) => {
  if (val && val.length === 2) {
    form.value.start_time = formatDateTime(val[0])
    form.value.end_time = formatDateTime(val[1])
  }
}

// 获取任务详情
const getTaskDetailData = async (id) => {
  try {
    const response = await getTaskDetail(id)
    const task = response.data.task
    form.value = {
      ...task,
      timeRange: [task.start_time, task.end_time]
    }
  } catch (error) {
    ElMessage.error('获取任务详情失败')
  }
}

// 提交表单
const submitForm = async () => {
  if (!ruleFormRef.value) return
  
  await ruleFormRef.value.validate(async (valid) => {
    if (valid) {
      // 验证时间范围
      if (!form.value.start_time || !form.value.end_time) {
        ElMessage.warning('请选择生效时间')
        return
      }
      
      if (new Date(form.value.start_time) >= new Date(form.value.end_time)) {
        ElMessage.warning('开始时间必须早于结束时间')
        return
      }
      
      try {
        let response
        if (form.value.id) {
          // 更新任务
          response = await updateTask(form.value.id, {
            name: form.value.name,
            task_type: form.value.task_type,
            reward_amount: form.value.reward_amount,
            start_time: form.value.start_time,
            end_time: form.value.end_time,
            description: form.value.description,
            status: form.value.status
          })
        } else {
          // 创建任务
          response = await createTask({
            name: form.value.name,
            task_type: form.value.task_type,
            reward_amount: form.value.reward_amount,
            start_time: form.value.start_time,
            end_time: form.value.end_time,
            description: form.value.description,
            status: form.value.status
          })
        }
        
        ElMessage.success('保存成功')
        goBack()
      } catch (error) {
        ElMessage.error('保存失败')
      }
    } else {
      return false
    }
  })
}

// 返回任务列表
const goBack = () => {
  router.push('/taskManage/taskList')
}

// 初始化
onMounted(() => {
  const id = route.query.id
  if (id) {
    form.value.id = id
    getTaskDetailData(id)
  }
})
</script>

<style scoped>
.task-form {
  padding: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.card-header span {
  flex: 1;
  font-size: 16px;
  font-weight: bold;
}

.el-form {
  max-width: 800px;
}

.el-form-item {
  margin-bottom: 20px;
}
</style>
