<template>
  <div class="cdk-list-container">
    <el-card shadow="never" class="cdk-list-card">
      <template #header>
        <div class="card-header">
          <h2 class="card-title">CDK兑换管理</h2>
          <el-button type="primary" @click="handleCreateCdk">
            <el-icon><Plus /></el-icon>
            生成CDK
          </el-button>
        </div>
      </template>
      
      <!-- 统计数据 -->
      <div class="stats-container">
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="stat-card">
              <div class="stat-value">{{ stats.total }}</div>
              <div class="stat-label">生成CDK数量</div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="stat-card">
              <div class="stat-value">{{ stats.used }}</div>
              <div class="stat-label">已兑换CDK数量</div>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="stat-card">
              <div class="stat-value">{{ stats.used_fut }}</div>
              <div class="stat-label">已兑换FUT币数量</div>
            </div>
          </el-col>
        </el-row>
      </div>
      
      <!-- 搜索 -->
      <div class="search-container">
        <el-input
          v-model="keyword"
          placeholder="请输入CDK码搜索"
          clearable
          style="width: 240px; margin-right: 10px"
          @keyup.enter="handleSearch"
        />
        <el-select v-model="status" placeholder="请选择状态" clearable style="width: 150px; margin-right: 10px">
          <el-option value="unused" label="未使用" />
          <el-option value="used" label="已使用" />
        </el-select>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>
      
      <!-- 表格 -->
      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="cdkList"
          style="width: 100%"
          border
        >
          <el-table-column prop="cdk_code" label="CDK码" min-width="150" />
          <el-table-column prop="fut_amount" label="FUT币数量" width="120" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'unused' ? 'success' : 'info'">
                {{ scope.row.status === 'unused' ? '未使用' : '已使用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="兑换用户" min-width="150">
            <template #default="scope">
              <div v-if="scope.row.exchangeUser">
                <div>{{ scope.row.exchangeUser.wx_nickname || '未设置昵称' }}</div>
                <div class="user-phone">{{ scope.row.exchangeUser.phone || '未绑定手机' }}</div>
              </div>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column prop="exchanged_at" label="兑换时间" width="180">
            <template #default="scope">
              {{ scope.row.exchanged_at ? formatDate(scope.row.exchanged_at) : '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="created_at" label="生成时间" width="180">
            <template #default="scope">
              {{ formatDate(scope.row.created_at) }}
            </template>
          </el-table-column>
        </el-table>
      </div>
      
      <div class="pagination-container" v-if="total > 0">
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
    
    <!-- 生成CDK弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      title="生成CDK"
      width="450px"
    >
      <el-form :model="cdkForm" :rules="rules" ref="cdkFormRef" label-width="120px">
        <el-form-item label="生成数量" prop="count">
          <el-input v-model.number="cdkForm.count" type="number" placeholder="请输入生成数量" />
          <div class="form-tip">单次最多生成1000个</div>
        </el-form-item>
        
        <el-form-item label="每个CDK包含FUT币" prop="fut_amount">
          <el-input v-model.number="cdkForm.fut_amount" type="number" placeholder="请输入FUT币数量" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确定生成</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import cdkApi from '@/api/exchangeManage/cdkList'

const loading = ref(false)
const submitLoading = ref(false)
const dialogVisible = ref(false)
const cdkList = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const keyword = ref('')
const status = ref('')

const stats = reactive({
  total: 0,
  used: 0,
  used_fut: 0
})

const cdkForm = reactive({
  count: '',
  fut_amount: ''
})

const rules = {
  count: [
    { required: true, message: '请输入生成数量', trigger: 'blur' },
    { type: 'number', min: 1, max: 1000, message: '数量范围1-1000', trigger: 'blur' }
  ],
  fut_amount: [
    { required: true, message: '请输入FUT币数量', trigger: 'blur' },
    { type: 'number', min: 1, message: 'FUT币数量至少为1', trigger: 'blur' }
  ]
}

const cdkFormRef = ref(null)

onMounted(() => {
  getCdkList()
})

const getCdkList = async () => {
  loading.value = true
  try {
    const res = await cdkApi.getCdkList({
      page: currentPage.value,
      pageSize: pageSize.value,
      keyword: keyword.value,
      status: status.value
    })
    if (res.code === 200) {
      cdkList.value = res.data.list
      total.value = res.data.total
      stats.total = res.data.stats.total
      stats.used = res.data.stats.used
      stats.used_fut = res.data.stats.used_fut
    }
  } catch (error) {
    console.error('获取CDK列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  getCdkList()
}

const handleReset = () => {
  keyword.value = ''
  status.value = ''
  currentPage.value = 1
  getCdkList()
}

const handleSizeChange = () => {
  getCdkList()
}

const handleCurrentChange = () => {
  getCdkList()
}

const handleCreateCdk = () => {
  cdkForm.count = 100
  cdkForm.fut_amount = 200
  dialogVisible.value = true
}

const handleSubmit = async () => {
  await cdkFormRef.value.validate()
  submitLoading.value = true
  try {
    const res = await cdkApi.createCdk({
      count: cdkForm.count,
      fut_amount: cdkForm.fut_amount
    })
    if (res.code === 200) {
      ElMessage.success(res.message)
      dialogVisible.value = false
      getCdkList()
    } else {
      ElMessage.error(res.message || '生成失败')
    }
  } catch (error) {
    console.error('生成CDK失败:', error)
    ElMessage.error('生成失败')
  } finally {
    submitLoading.value = false
  }
}

const formatDate = (date) => {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}
</script>

<style scoped>
.cdk-list-container {
  width: 100%;
  padding: 20px;
  overflow: hidden;
}
.cdk-list-card {
  overflow: hidden;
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

.stats-container {
  margin-bottom: 20px;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 8px;
}

.stat-card {
  text-align: center;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #409eff;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.search-container {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
}

.table-wrap {
  margin-top: 20px;
  width: 100%;
  height: calc(100vh - 460px);
  overflow-y: auto;
}

.table-wrap :deep(.el-table) {
  width: 100% !important;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.user-phone {
  font-size: 12px;
  color: #909399;
}
</style>
