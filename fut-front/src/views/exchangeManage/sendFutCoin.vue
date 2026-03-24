<template>
  <div class="send-fut-coin">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <span>系统补发</span>
        </div>
      </template>
      <el-form :model="form" :rules="rules" ref="formRef" label-width="90px" class="send-wrap">
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入用户手机号" />
        </el-form-item>
        <el-form-item label="FUT币" prop="amount">
          <el-input-number v-model="form.amount" :min="1" :step="1" placeholder="请输入FUT币数量" />
        </el-form-item>
        <el-form-item label="补发原因" prop="reason">
          <el-input v-model="form.reason" type="textarea" placeholder="请输入补发原因" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submitForm">发送FUT币</el-button>
          <el-button @click="resetForm">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="box-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>补发记录</span>
        </div>
      </template>
      <div class="table-container">
        <el-table :data="recordList" style="width: 100%">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="phone" label="手机号" />
          <el-table-column prop="amount" label="FUT币数量" />
          <el-table-column prop="reason" label="补发原因" />
          <el-table-column prop="operator" label="操作人" />
          <el-table-column prop="createdAt" label="操作时间" />
        </el-table>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/api/request'

const formRef = ref(null)
const form = reactive({
  phone: '',
  amount: 1,
  reason: ''
})

const rules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  amount: [
    { required: true, message: '请输入FUT币数量', trigger: 'blur' },
    { type: 'number', min: 1, message: 'FUT币数量至少为1', trigger: 'blur' }
  ],
  reason: [
    { required: true, message: '请输入补发原因', trigger: 'blur' }
  ]
}

const recordList = ref([])

const submitForm = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const response = await request.post('/admin/send-fut-coin', form)
        if (response.code === 200) {
          ElMessage.success('发送FUT币成功')
          resetForm()
          getRecordList()
        } else {
          ElMessage.error(response.message || '发送FUT币失败')
        }
      } catch (error) {
        ElMessage.error('发送FUT币失败')
        console.error('发送FUT币失败:', error)
      }
    }
  })
}

const resetForm = () => {
  if (formRef.value) {
    formRef.value.resetFields()
  }
}

const getRecordList = async () => {
  try {
    const response = await request.get('/admin/fut-coin-records')
    if (response.code === 200) {
      recordList.value = response.data.records
    }
  } catch (error) {
    console.error('获取补发记录失败:', error)
  }
}

onMounted(() => {
  getRecordList()
})
</script>

<style scoped>
.send-fut-coin {
  padding: 20px;
  width: 100%;
  box-sizing: border-box;
  .send-wrap {
    display: flex;
    align-items: flex-start;
  }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.table-container {
  max-height: 500px;
  overflow-y: auto;
  width: 100%;
}

.el-card {
  width: 100%;
  margin-bottom: 20px;
}

.el-form {
  width: 100%;
}

.el-table {
  width: 100%;
}
</style>