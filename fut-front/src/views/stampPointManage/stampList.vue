<template>
  <div class="stamp-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>集章点列表</span>
          <div>
            <el-button type="primary" @click="batchSetStampPoint(true)" :disabled="selectedBooths.length === 0">
              <el-icon><Check /></el-icon>
              批量设为集章点
            </el-button>
            <el-button type="warning" @click="batchSetStampPoint(false)" :disabled="selectedBooths.length === 0">
              <el-icon><Close /></el-icon>
              批量取消集章点
            </el-button>
          </div>
        </div>
      </template>
      
      <!-- 集章点列表 -->
      <el-table v-loading="loading" :data="boothList" style="width: 100%" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="name" label="展台名称" width="180" />
        <el-table-column prop="code" label="展位编号" width="120" />
        <el-table-column prop="is_checkpoint" label="是否集章点" width="120">
          <template #default="scope">
            <el-tag :type="scope.row.is_checkpoint ? 'success' : 'info'">
              {{ scope.row.is_checkpoint ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="today_checkin_count" label="今日打卡人次" width="120" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="scope">
            <el-button size="small" :type="scope.row.is_checkpoint ? 'warning' : 'success'" @click="toggleStampPoint(scope.row)">
              {{ scope.row.is_checkpoint ? '取消集章点' : '设为集章点' }}
            </el-button>
          </template>
        </el-table-column>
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
import { ElMessage, ElMessageBox } from 'element-plus'
import { Check, Close } from '@element-plus/icons-vue'
import { getBooths, toggleCheckpoint, batchToggleCheckpoint } from '@/api/stampPoint/stampList'

const loading = ref(false)
const boothList = ref([])
const selectedBooths = ref([])
const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

// 获取展台列表
const getBoothList = async () => {
  loading.value = true
  try {
    const response = await getBooths({
      page: pagination.value.currentPage,
      pageSize: pagination.value.pageSize
    })
    boothList.value = response.data.booths
    pagination.value.total = response.data.total
  } catch (error) {
    ElMessage.error('获取展台列表失败')
  } finally {
    loading.value = false
  }
}

// 切换集章点状态
const toggleStampPoint = async (row) => {
  try {
    await toggleCheckpoint(row.id, !row.is_checkpoint)
    ElMessage.success('操作成功')
    getBoothList()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 批量设为集章点或取消集章点
const batchSetStampPoint = async (isCheckpoint) => {
  if (selectedBooths.value.length === 0) {
    ElMessage.warning('请选择要操作的展台')
    return
  }
  
  const boothIds = selectedBooths.value.map(booth => booth.id)
  
  try {
    await batchToggleCheckpoint(boothIds, isCheckpoint)
    ElMessage.success(`批量${isCheckpoint ? '设为集章点' : '取消集章点'}成功`)
    getBoothList()
    selectedBooths.value = [] // 清空选择
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 处理选择变化
const handleSelectionChange = (selection) => {
  selectedBooths.value = selection
}

// 分页处理
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  getBoothList()
}

const handleCurrentChange = (current) => {
  pagination.value.currentPage = current
  getBoothList()
}

// 初始化
onMounted(() => {
  getBoothList()
})
</script>

<style scoped>
.stamp-list {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
