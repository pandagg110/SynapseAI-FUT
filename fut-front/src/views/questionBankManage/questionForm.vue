<template>
  <div class="question-form">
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
        <el-form-item label="题目内容" prop="question">
          <el-input
            v-model="form.question"
            type="textarea"
            :rows="3"
            placeholder="请输入题目内容"
          />
        </el-form-item>
        
        <el-form-item label="题目类型" prop="question_type">
          <el-select v-model="form.question_type" placeholder="请选择题目类型" @change="handleQuestionTypeChange">
            <el-option label="单选题" value="single_choice" />
            <el-option label="判断题" value="true_false" />
          </el-select>
        </el-form-item>
        
        <!-- 选项列表 -->
        <el-form-item label="选项列表" prop="options" v-if="form.question_type === 'single_choice'">
          <div v-for="(option, index) in form.options" :key="index" class="option-item">
            <el-input v-model="option.value" placeholder="请输入选项内容" style="width: 80%" />
            <el-button type="danger" size="small" @click="removeOption(index)" v-if="form.options.length > 2">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
          <el-button type="primary" size="small" @click="addOption" v-if="form.options.length < 6">
            <el-icon><Plus /></el-icon>
            添加选项
          </el-button>
        </el-form-item>
        
        <!-- 判断题固定选项 -->
        <el-form-item label="选项列表" prop="options" v-else-if="form.question_type === 'true_false'">
          <div class="option-item">
            <el-input v-model="form.options[0].value" placeholder="请输入选项内容" disabled />
          </div>
          <div class="option-item">
            <el-input v-model="form.options[1].value" placeholder="请输入选项内容" disabled />
          </div>
        </el-form-item>
        
        <el-form-item label="正确答案" prop="correct_answer">
          <el-select v-model="form.correct_answer" placeholder="请选择正确答案">
            <el-option v-for="(option, index) in form.options" :key="String.fromCharCode(65 + index)" :label="String.fromCharCode(65 + index) + '. ' + option.value" :value="String.fromCharCode(65 + index)" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="题目状态">
          <el-switch v-model="form.status" active-value="active" inactive-value="inactive" />
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Check, ArrowLeft, Plus, Delete } from '@element-plus/icons-vue'
import { createQuestion, updateQuestion, getQuestionDetail } from '@/api/questionBank/questionForm'

const router = useRouter()
const route = useRoute()
const ruleFormRef = ref()

const form = ref({
  id: '',
  question: '',
  question_type: 'single_choice',
  options: [
    { value: '' },
    { value: '' },
    { value: '' },
    { value: '' }
  ],
  correct_answer: 'A',
  status: 'active'
})

const rules = {
  question: [
    { required: true, message: '请输入题目内容', trigger: 'blur' },
    { min: 1, max: 200, message: '长度在 1 到 200 个字符', trigger: 'blur' }
  ],
  question_type: [
    { required: true, message: '请选择题目类型', trigger: 'change' }
  ],
  options: [
    {
      required: true,
      validator: (rule, value, callback) => {
        const allFilled = form.value.options.every(option => option.value.trim())
        if (!allFilled) {
          callback(new Error('请填写所有选项内容'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  correct_answer: [
    { required: true, message: '请选择正确答案', trigger: 'change' }
  ]
}

const formTitle = computed(() => {
  return form.value.id ? '编辑题目' : '新增题目'
})

// 处理题目类型变化
const handleQuestionTypeChange = () => {
  if (form.value.question_type === 'true_false') {
    // 判断题固定为正确/错误选项
    form.value.options = [
      { value: '正确' },
      { value: '错误' }
    ]
    form.value.correct_answer = 'A'
  } else if (form.value.question_type === 'single_choice') {
    // 单选题默认生成4个选项
    form.value.options = [
      { value: '' },
      { value: '' },
      { value: '' },
      { value: '' }
    ]
    form.value.correct_answer = 'A'
  }
}

// 添加选项
const addOption = () => {
  if (form.value.options.length < 6) {
    form.value.options.push({ value: '' })
  }
}

// 删除选项
const removeOption = (index) => {
  if (form.value.options.length > 2) {
    form.value.options.splice(index, 1)
    // 如果删除的是当前选中的正确答案，重置为第一个选项
    if (form.value.correct_answer === String.fromCharCode(65 + index)) {
      form.value.correct_answer = 'A'
    }
  }
}

// 获取题目详情
const getQuestionDetailData = async (id) => {
  try {
    const response = await getQuestionDetail(id)
    const question = response.data.question
    // 解析options字符串为数组
    if (question.options) {
      try {
        question.options = JSON.parse(question.options)
      } catch (e) {
        console.error('解析options失败:', e)
        question.options = []
      }
    }
    form.value = {
      ...question
    }
  } catch (error) {
    ElMessage.error('获取题目详情失败')
  }
}

// 提交表单
const submitForm = async () => {
  if (!ruleFormRef.value) return
  
  await ruleFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        // 准备提交数据，将options数组转换为JSON字符串
        const submitData = {
          ...form.value,
          options: JSON.stringify(form.value.options)
        }
        
        let response
        if (form.value.id) {
          // 更新题目
          response = await updateQuestion(form.value.id, submitData)
        } else {
          // 创建题目
          response = await createQuestion(submitData)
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

// 返回题目列表
const goBack = () => {
  router.push('/questionBankManage/questionList')
}

// 初始化
onMounted(() => {
  const id = route.query.id
  if (id) {
    form.value.id = id
    getQuestionDetailData(id)
  }
})
</script>

<style scoped>
.question-form {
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

.option-item {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
</style>
