<template>
  <div class="export">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>数据导出</span>
        </div>
      </template>
      
      <!-- 导出配置 -->
      <el-form :inline="true" :model="exportForm" class="export-form">
        <el-form-item label="导出类型">
          <el-select v-model="exportForm.exportType" placeholder="请选择导出类型">
            <el-option label="用户FUT币明细" value="user_coin_log" />
            <el-option label="展台交易明细" value="booth_transaction" />
            <el-option label="任务参与明细" value="task_participation" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="exportForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 300px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="exportData" :disabled="!exportForm.exportType || !exportForm.dateRange">
            <el-icon><Download /></el-icon>
            导出数据
          </el-button>
        </el-form-item>
      </el-form>
      
      <!-- 导出说明 -->
      <div class="export-tips">
        <h4>导出说明：</h4>
        <ul>
          <li>支持导出Excel格式的数据明细</li>
          <li>用户FUT币明细：包含用户的FUT币收支记录</li>
          <li>展台交易明细：包含展台的收币和发币记录</li>
          <li>任务参与明细：包含用户参与任务的记录</li>
          <li>导出数据可能需要一定时间，请耐心等待</li>
        </ul>
      </div>
      
      <!-- 导出历史 -->
      <div class="export-history">
        <h4>导出历史：</h4>
        <el-table :data="exportHistory" style="width: 100%">
          <el-table-column prop="exportType" label="导出类型" width="180" />
          <el-table-column prop="dateRange" label="时间范围" width="250">
            <template #default="scope">
              <span>{{ scope.row.dateRange }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="exportTime" label="导出时间" width="180" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'success' ? 'success' : 'danger'">
                {{ scope.row.status === 'success' ? '成功' : '失败' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100">
            <template #default="scope">
              <el-button size="small" type="primary" @click="downloadFile(scope.row.fileUrl)" v-if="scope.row.status === 'success'">
                <el-icon><Download /></el-icon>
                下载
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import { exportData as apiExportData, getExportHistory } from '@/api/dashboard/export'

const exportForm = ref({
  exportType: '',
  dateRange: []
})

const exportHistory = ref([])

// 导出数据
const exportData = async () => {
  if (!exportForm.exportType || !exportForm.dateRange) {
    ElMessage.warning('请选择导出类型和时间范围')
    return
  }
  
  try {
    const response = await apiExportData({
      export_type: exportForm.value.exportType,
      start_date: exportForm.value.dateRange[0],
      end_date: exportForm.value.dateRange[1]
    })
    
    // 模拟下载文件
    if (response.data.file_url) {
      ElMessage.success('导出成功')
      downloadFile(response.data.file_url)
      // 更新导出历史
      getExportHistoryData()
    } else {
      ElMessage.success('导出成功，文件正在生成中')
    }
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

// 下载文件
const downloadFile = (fileUrl) => {
  // 模拟文件下载
  ElMessage.info('文件下载功能开发中')
  // 实际项目中应该是：window.open(fileUrl)
}

// 获取导出历史
const getExportHistoryData = async () => {
  try {
    const response = await getExportHistory()
    exportHistory.value = response.data.history || []
  } catch (error) {
    ElMessage.error('获取导出历史失败')
  }
}

// 初始化
onMounted(() => {
  getExportHistoryData()
})
</script>

<style scoped>
.export {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.export-form {
  margin-bottom: 30px;
  padding: 20px;
  background-color: #f9fafb;
  border-radius: 8px;
}

.export-tips {
  margin-bottom: 30px;
  padding: 15px;
  background-color: #f0f9ff;
  border-radius: 8px;
  border-left: 4px solid #3370ff;
}

.export-tips h4 {
  margin-bottom: 10px;
  font-size: 14px;
  font-weight: bold;
}

.export-tips ul {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: #606266;
}

.export-tips li {
  margin-bottom: 5px;
}

.export-history {
  margin-top: 30px;
}

.export-history h4 {
  margin-bottom: 10px;
  font-size: 14px;
  font-weight: bold;
}
</style>
