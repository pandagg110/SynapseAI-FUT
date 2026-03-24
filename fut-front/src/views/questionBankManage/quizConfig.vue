<template>
  <div class="quiz-config">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>抽题规则配置</span>
          <el-button type="primary" @click="saveConfig">
            <el-icon><Check /></el-icon>
            保存配置
          </el-button>
        </div>
      </template>
      
      <el-form :model="form" :rules="rules" ref="ruleFormRef" label-width="150px">
        <el-form-item label="每次抽取题数" prop="questionCount">
          <el-input-number v-model="form.questionCount" :min="1" :max="20" placeholder="请输入每次抽取题数" />
          <span class="form-tip">（默认5题）</span>
        </el-form-item>
        
        <el-form-item label="通过题数" prop="passCount">
          <el-input-number v-model="form.passCount" :min="1" :max="form.questionCount" placeholder="请输入通过题数" />
          <span class="form-tip">（默认3题）</span>
        </el-form-item>
        
        <el-form-item label="难度分布">
          <el-switch v-model="form.uniformDifficulty" />
          <span class="form-tip">是否按难度等级均匀抽取</span>
        </el-form-item>
        
        <el-form-item label="难度等级权重" v-if="form.uniformDifficulty">
          <el-row :gutter="20">
            <el-col :span="8">
              <el-form-item label="简单">
                <el-input-number v-model="form.difficultyWeights.easy" :min="1" :max="10" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="中等">
                <el-input-number v-model="form.difficultyWeights.medium" :min="1" :max="10" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="困难">
                <el-input-number v-model="form.difficultyWeights.hard" :min="1" :max="10" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Check } from '@element-plus/icons-vue'
import { saveQuizConfig, getQuizConfig } from '@/api/questionBank/quizConfig'

const ruleFormRef = ref()

const form = ref({
  questionCount: 5,
  passCount: 3,
  uniformDifficulty: false,
  difficultyWeights: {
    easy: 1,
    medium: 1,
    hard: 1
  }
})

const rules = {
  questionCount: [
    { required: true, message: '请输入每次抽取题数', trigger: 'blur' }
  ],
  passCount: [
    { required: true, message: '请输入通过题数', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value > form.value.questionCount) {
          callback(new Error('通过题数不能大于每次抽取题数'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 监听题目数量变化，调整通过题数上限
watch(() => form.value.questionCount, (newValue) => {
  if (form.value.passCount > newValue) {
    form.value.passCount = newValue
  }
})

// 获取现有配置
const getConfig = async () => {
  try {
    const response = await getQuizConfig()
    if (response.data.config) {
      form.value = { ...form.value, ...response.data.config }
    }
  } catch (error) {
    ElMessage.error('获取配置失败')
  }
}

// 保存配置
const saveConfig = async () => {
  if (!ruleFormRef.value) return
  
  await ruleFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await saveQuizConfig(form.value)
        ElMessage.success('保存成功')
      } catch (error) {
        ElMessage.error('保存失败')
      }
    } else {
      return false
    }
  })
}

// 初始化
onMounted(() => {
  getConfig()
})
</script>

<style scoped>
.quiz-config {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.el-form {
  max-width: 600px;
}

.el-form-item {
  margin-bottom: 20px;
}

.form-tip {
  margin-left: 10px;
  color: #909399;
}
</style>
