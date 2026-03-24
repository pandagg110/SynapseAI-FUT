<template>
  <div class="sms-logs">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <span>短信记录</span>
        </div>
      </template>
      
      <!-- 搜索条件 -->
      <div class="search-form">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="手机号">
            <el-input v-model="searchForm.phone" placeholder="请输入手机号" />
          </el-form-item>
          <el-form-item label="开始日期">
            <el-date-picker
              v-model="searchForm.start_date"
              type="date"
              placeholder="选择开始日期"
              style="width: 180px"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
            />
          </el-form-item>
          <el-form-item label="结束日期">
            <el-date-picker
              v-model="searchForm.end_date"
              type="date"
              placeholder="选择结束日期"
              style="width: 180px"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">查询</el-button>
            <el-button @click="resetForm">重置</el-button>
          </el-form-item>
        </el-form>
      </div>
      
      <!-- 短信记录表格 -->
      <div class="sms-table">
        <el-table :data="smsLogs" style="width: 100%">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="phone" label="手机号" width="150" />
          <el-table-column prop="user_name" label="用户昵称" width="180" />
          <el-table-column prop="real_name" label="真实姓名" width="150" />
          <el-table-column prop="content" label="短信内容">
            <template #default="scope">
              <div class="sms-content">{{ scope.row.content }}</div>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'success' ? 'success' : 'danger'">
                {{ scope.row.status === 'success' ? '成功' : '失败' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="error_message" label="错误信息" width="200">
            <template #default="scope">
              <div class="error-message">{{ scope.row.error_message || '-' }}</div>
            </template>
          </el-table-column>
          <el-table-column prop="created_at" label="发送时间" width="200" />
        </el-table>
      </div>
      
      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ticketApi } from '@/api/ticket/ticketList'

const smsLogs = ref([])
const searchForm = ref({
  phone: '',
  start_date: '',
  end_date: ''
})
const pagination = ref({
  current: 1,
  pageSize: 10,
  total: 0
})

// 获取短信记录列表
const getSmsLogs = async () => {
  try {
    const params = {
      page: pagination.value.current,
      pageSize: pagination.value.pageSize,
      ...searchForm.value
    }
    const response = await ticketApi.getSmsLogs(params)
    smsLogs.value = response.data.logs
    pagination.value.total = response.data.total
  } catch (error) {
    console.error('获取短信记录失败:', error)
  }
}

// 搜索
const handleSearch = () => {
  pagination.value.current = 1
  getSmsLogs()
}

// 重置
const resetForm = () => {
  searchForm.value = {
    phone: '',
    start_date: '',
    end_date: ''
  }
  pagination.value.current = 1
  getSmsLogs()
}

// 分页大小变化
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  getSmsLogs()
}

// 当前页码变化
const handleCurrentChange = (current) => {
  pagination.value.current = current
  getSmsLogs()
}

// 初始化
onMounted(() => {
  getSmsLogs()
})
</script>

<style scoped>
.sms-logs {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.search-form {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.sms-table {
  margin-bottom: 20px;
}

.sms-content {
  max-width: 300px;
  white-space: normal;
  word-break: break-all;
}

.error-message {
  max-width: 200px;
  white-space: normal;
  word-break: break-all;
  color: #f56c6c;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>