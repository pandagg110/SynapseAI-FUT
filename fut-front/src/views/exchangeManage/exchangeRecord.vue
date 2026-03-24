<template>
  <div class="exchange-record-container">
    <el-card shadow="never" class="exchange-record-card">
      <template #header>
        <div class="card-header">
          <h2 class="card-title">兑换记录</h2>
        </div>
      </template>

      <!-- 搜索区域 -->
      <div class="search-area">
        <el-form :inline="true" :model="searchForm" class="search-form">
          <el-form-item label="用户手机号">
            <el-input
              v-model="searchForm.phone"
              placeholder="请输入用户手机号"
              clearable
              style="width: 200px"
            />
          </el-form-item>
          <el-form-item label="兑换时间">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="YYYY-MM-DD"
              style="width: 240px"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              查询
            </el-button>
            <el-button @click="handleReset">
              <el-icon><Refresh /></el-icon>
              重置
            </el-button>
          </el-form-item>
        </el-form>
      </div>

      <!-- 表格区域 -->
      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="recordList"
          style="width: 100%"
          border
        >
          <el-table-column prop="id" label="记录ID" width="80" />
          <el-table-column prop="user_nickname" label="用户昵称" width="120" />
          <el-table-column prop="user_phone" label="用户手机号" width="130" />
          <el-table-column prop="gift_name" label="礼品名称" />
          <el-table-column prop="price" label="消耗FUT币" width="100" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag v-if="scope.row.status === 'verified'" type="warning">已核销</el-tag>
              <el-tag v-else-if="scope.row.status === 'exchanged'" type="success">已兑换</el-tag>
              <el-tag v-else type="info">已取消</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="created_at" label="兑换时间" width="180">
            <template #default="scope">
              {{ formatDateTime(scope.row.created_at) }}
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页区域 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Search, Refresh } from '@element-plus/icons-vue'
import { getExchangeRecords } from '@/api/exchangeManage/exchangeRecord'

const loading = ref(false)
const recordList = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

const searchForm = ref({
  phone: ''
})

const dateRange = ref([])

// 格式化日期时间
const formatDateTime = (dateTime) => {
  if (!dateTime) return '-'
  const date = new Date(dateTime)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// 获取兑换记录列表
const getRecordList = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      pageSize: pageSize.value
    }

    if (searchForm.value.phone) {
      params.phone = searchForm.value.phone
    }

    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }

    const res = await getExchangeRecords(params)
    if (res.code === 200) {
      recordList.value = res.data.list || []
      total.value = res.data.total || 0
    }
  } catch (error) {
    console.error('获取兑换记录失败:', error)
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  getRecordList()
}

// 重置
const handleReset = () => {
  searchForm.value.phone = ''
  dateRange.value = []
  currentPage.value = 1
  getRecordList()
}

// 每页数量变化
const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
  getRecordList()
}

// 页码变化
const handleCurrentChange = (page) => {
  currentPage.value = page
  getRecordList()
}

onMounted(() => {
  getRecordList()
})
</script>

<style scoped>
.exchange-record-container {
  width: 100%;
  height: 100vh;
  padding: 20px;
  box-sizing: border-box;
  overflow: hidden;
}

.exchange-record-card {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.search-area {
  margin-bottom: 20px;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 4px;
}

.search-form {
  margin: 0;
}

.table-wrap {
  flex: 1;
  padding: 20px;
  height: calc(100vh - 350px);
  overflow-y: auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
