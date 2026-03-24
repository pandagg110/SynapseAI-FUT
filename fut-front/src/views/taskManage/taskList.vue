  <template>
  <div class="task-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>任务列表</span>
          <el-button type="primary" @click="addTask">
            <el-icon><Plus /></el-icon>
            新增任务
          </el-button>
        </div>
      </template>
      
      <!-- 任务列表 -->
      <el-table v-loading="loading" :data="taskList" style="width: 100%">
        <el-table-column prop="name" label="任务名称" width="180" />
        <el-table-column prop="task_type" label="任务类型" width="120">
          <template #default="scope">
            <span>{{ getTaskTypeName(scope.row.task_type) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="reward_amount" label="奖励数量" width="100" />
        <el-table-column prop="participation_count" label="参与人次" width="100" />
        <el-table-column prop="description" label="任务描述" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'">
              {{ scope.row.status === 'active' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="330" fixed="right">
          <template #default="scope">
            <el-button size="small" @click="editTask(scope.row)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button size="small" :type="scope.row.status === 'active' ? 'warning' : 'success'" @click="toggleStatus(scope.row)">
              {{ scope.row.status === 'active' ? '停用' : '启用' }}
            </el-button>
            <el-button size="small" type="info" v-if="scope.row.task_type === 'sign_in'" @click="showCheckinQrCode(scope.row)">
              <el-icon><View /></el-icon>
              签到二维码
            </el-button>
            <el-button size="small" type="danger" :disabled="scope.row.participation_count > 0" @click="deleteTask(scope.row)">
              <el-icon><Delete /></el-icon>
              删除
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
    
    <!-- 签到二维码弹窗 -->
    <el-dialog
      v-model="qrCodeDialogVisible"
      :title="`${currentTask?.name || ''} - 签到二维码`"
      width="300px"
    >
      <div class="qr-code-container">
        <el-image
          v-if="qrCodeUrl"
          :src="qrCodeUrl"
          fit="cover"
          style="width: 200px; height: 200px; margin: 0 auto"
        />
        <el-skeleton v-else :loading="qrCodeLoading" animated>
          <el-skeleton-item variant="image" style="width: 200px; height: 200px; margin: 0 auto" />
        </el-skeleton>
        <div class="qr-code-tip">
          <p>扫描此二维码完成签到</p>
          <p class="small-text">签到成功后可获得相应奖励</p>
          <p class="small-text">二维码生成后保持不变，可用于多次签到</p>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="qrCodeDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, View } from '@element-plus/icons-vue'
import { getTaskList, toggleTaskStatus, deleteTask as deleteTaskApi } from '@/api/task/taskList'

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

const router = useRouter()
const loading = ref(false)
const taskList = ref([])
const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

// 二维码弹窗相关
const qrCodeDialogVisible = ref(false)
const qrCodeLoading = ref(false)
const qrCodeUrl = ref('')
const currentTask = ref(null)

// 获取任务列表
const getTaskData = async () => {
  loading.value = true
  try {
    const response = await getTaskList({
      page: pagination.value.currentPage,
      pageSize: pagination.value.pageSize
    })
    taskList.value = response.data.tasks
    pagination.value.total = response.data.total
  } catch (error) {
    ElMessage.error('获取任务列表失败')
  } finally {
    loading.value = false
  }
}

// 新增任务
const addTask = () => {
  router.push('/taskManage/taskForm')
}

// 编辑任务
const editTask = (row) => {
  router.push(`/taskManage/taskForm?id=${row.id}`)
}

// 切换任务状态
const toggleStatus = async (row) => {
  try {
    await toggleTaskStatus(row.id, row.status === 'active' ? 'inactive' : 'active')
    ElMessage.success('操作成功')
    getTaskData()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 删除任务
const deleteTask = async (row) => {
  if (row.participation_count > 0) {
    ElMessage.warning('已有参与记录的任务不可删除，仅可停用')
    return
  }
  
  ElMessageBox.confirm('确定要删除这个任务吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteTaskApi(row.id)
      ElMessage.success('删除成功')
      getTaskData()
    } catch (error) {
      ElMessage.error('删除失败')
    }
  }).catch(() => {
    // 取消删除
  })
}

// 显示签到二维码
const showCheckinQrCode = async (row) => {
  currentTask.value = row
  qrCodeLoading.value = true
  
  try {
    // 生成签到二维码，使用任务ID作为唯一标识
    // 这样生成的二维码将保持不变，只要任务ID不变
    qrCodeUrl.value = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=task_checkin_${row.id}`
    
    qrCodeDialogVisible.value = true
  } catch (error) {
    ElMessage.error('生成二维码失败')
  } finally {
    qrCodeLoading.value = false
  }
}



// 分页处理
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  getTaskData()
}

const handleCurrentChange = (current) => {
  pagination.value.currentPage = current
  getTaskData()
}

// 获取任务类型名称
const getTaskTypeName = (type) => {
  const typeMap = {
    sign_in: '签到',
    checkpoint: '集章',
    quiz: '问答',
    social_share: '社交分享',
    booth_interaction: '展台互动'
  }
  return typeMap[type] || type
}

// 初始化
onMounted(() => {
  getTaskData()
})
</script>

<style scoped>
.task-list {
  padding: 20px;
  flex: 1;
  box-sizing: border-box;
  overflow-x: auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* 确保表格容器有足够的宽度 */
.el-table {
  width: 100%;
  min-width: 1000px;
}

/* 确保固定列的样式正确 */
.el-table__fixed-right {
  height: 100% !important;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.qr-code-container {
  text-align: center;
  padding: 20px 0;
}

.qr-code-tip {
  margin-top: 20px;
  text-align: center;
}

.qr-code-tip p {
  margin: 5px 0;
}

.qr-code-tip .small-text {
  font-size: 12px;
  color: #999;
}
</style>
