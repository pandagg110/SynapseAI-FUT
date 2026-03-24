<template>
  <div class="checkin-log">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>签到日志</span>
        </div>
      </template>
      
      <!-- 搜索和筛选 -->
      <div class="search-filter">
        <el-form :inline="true" :model="searchForm" class="mb-4">
          <el-form-item label="任务名称">
            <el-select v-model="searchForm.taskId" placeholder="选择任务">
              <el-option
                v-for="task in taskList"
                :key="task.id"
                :label="task.name"
                :value="task.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="用户昵称">
            <el-input v-model="searchForm.nickname" placeholder="请输入用户昵称" />
          </el-form-item>
          <el-form-item label="签到时间">
            <el-date-picker
              v-model="searchForm.dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="YYYY-MM-DD"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="resetForm">
              <el-icon><Refresh /></el-icon>
              重置
            </el-button>
          </el-form-item>
        </el-form>
      </div>
      
      <!-- 签到日志列表 -->
      <el-table v-loading="loading" :data="checkinLogList" style="width: 100%">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="任务名称" width="180">
          <template #default="scope">
            <span>{{ getTaskName(scope.row.task_id) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="用户信息" width="200">
          <template #default="scope">
            <div>
              <p>{{ scope.row.user_nickname }}</p>
              <p class="small-text">{{ scope.row.user_phone }}</p>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="奖励FUT币" width="100" />
        <el-table-column prop="created_at" label="签到时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="description" label="备注" />
      </el-table>
      
      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.currentPage"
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
import { ElMessage } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import { getCheckinLogs, getTaskList } from '@/api/task/checkinLog'

// 时间格式化函数
const formatTime = (timeString) => {
  if (!timeString) return '-'
  const date = new Date(timeString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

const loading = ref(false)
const checkinLogList = ref([])
const taskList = ref([])
const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

const searchForm = ref({
  taskId: '',
  nickname: '',
  dateRange: []
})

// 获取任务列表
const getTaskData = async () => {
  try {
    const response = await getTaskList()
    taskList.value = response.data.tasks
  } catch (error) {
    ElMessage.error('获取任务列表失败')
  }
}

// 获取签到日志列表
const getCheckinLogList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.currentPage,
      pageSize: pagination.value.pageSize,
      task_id: searchForm.value.taskId,
      nickname: searchForm.value.nickname,
      start_date: searchForm.value.dateRange[0] || '',
      end_date: searchForm.value.dateRange[1] || ''
    }
    const response = await getCheckinLogs(params)
    checkinLogList.value = response.data.logs
    pagination.value.total = response.data.total
  } catch (error) {
    ElMessage.error('获取签到日志失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.value.currentPage = 1
  getCheckinLogList()
}

// 重置
const resetForm = () => {
  searchForm.value = {
    taskId: '',
    nickname: '',
    dateRange: []
  }
  pagination.value.currentPage = 1
  getCheckinLogList()
}

// 分页处理
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  getCheckinLogList()
}

const handleCurrentChange = (current) => {
  pagination.value.currentPage = current
  getCheckinLogList()
}

// 获取任务名称
const getTaskName = (taskId) => {
  const task = taskList.value.find(t => t.id === taskId)
  return task ? task.name : '-'
}

// 初始化
onMounted(() => {
  getTaskData()
  getCheckinLogList()
})
</script>

<style scoped>
.checkin-log {
  padding: 20px;
  flex: 1;
  box-sizing: border-box;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-filter {
  margin-bottom: 20px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.small-text {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}
</style>