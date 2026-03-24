<template>
  <div class="booth-task-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>{{ boothName }} - 任务列表</span>
          <el-button type="primary" @click="addTask">
            <el-icon><Plus /></el-icon>
            新增任务
          </el-button>
          <el-button @click="goBack">
            <el-icon><ArrowLeft /></el-icon>
            返回展台列表
          </el-button>
        </div>
      </template>
      
      <!-- 展台信息 -->
      <div class="booth-info">
        <el-descriptions :column="3" border>
          <el-descriptions-item label="展台名称">{{ boothInfo.name }}</el-descriptions-item>
          <el-descriptions-item label="展位编号">{{ boothInfo.code }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="boothInfo.status === 'active' ? 'success' : 'danger'">
              {{ boothInfo.status === 'active' ? '启用' : '停用' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="今日已发币数">{{ boothInfo.today_coin_issued || 0 }}</el-descriptions-item>
          <el-descriptions-item label="展台尺寸">{{ boothInfo.size }}</el-descriptions-item>
          <el-descriptions-item label="是否集章点">
            <el-tag :type="boothInfo.is_checkpoint ? 'success' : 'info'">
              {{ boothInfo.is_checkpoint ? '是' : '否' }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </div>
      
      <!-- 任务列表 -->
      <div class="task-section">
        <el-table v-loading="loading" :data="taskList" style="width: 100%" :row-class-name="rowClassName">
          <el-table-column prop="name" label="任务名称" width="180" />
          <el-table-column prop="description" label="任务描述" />
          <el-table-column prop="coin_type" label="消费类型" width="120">
            <template #default="scope">
              <span>{{ scope.row.coin_type === 'reward' ? '奖励' : '消费' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="coin_amount" label="币数金额" width="100" />
          <el-table-column prop="participation_count" label="参与人次" width="100" />
          <el-table-column prop="sort_order" label="展示排序" width="180">
            <template #default="scope">
              <el-input-number v-model="scope.row.sort_order" @change="updateSort(scope.row)" :min="1" />
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="80">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'">
                {{ scope.row.status === 'active' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="scope">
              <el-button size="small" @click="editTask(scope.row)">
                <el-icon><Edit /></el-icon>
                编辑
              </el-button>
              <el-button size="small" :type="scope.row.status === 'active' ? 'warning' : 'success'" @click="toggleStatus(scope.row)">
                {{ scope.row.status === 'active' ? '停用' : '启用' }}
              </el-button>
              <el-button size="small" type="danger" @click="deleteTask(scope.row)">
                <el-icon><Delete /></el-icon>
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>
    
    <!-- 任务编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEditMode ? '编辑展台任务' : '新增展台任务'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form :model="taskForm" :rules="taskRules" ref="taskFormRef" label-width="120px">
        <el-form-item label="任务名称" prop="name">
          <el-input v-model="taskForm.name" placeholder="请输入任务名称" />
        </el-form-item>
        
        <el-form-item label="FUT币类型" prop="coin_type">
          <el-radio-group v-model="taskForm.coin_type">
            <el-radio value="reward">奖励</el-radio>
            <el-radio value="consume">消费</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="币数金额" prop="coin_amount">
          <el-input-number v-model="taskForm.coin_amount" :min="1" :max="1000" placeholder="请输入币数" />
        </el-form-item>
        
        <el-form-item label="任务描述" prop="description">
          <el-input
            v-model="taskForm.description"
            type="textarea"
            :rows="4"
            placeholder="请输入任务描述"
          />
        </el-form-item>
        
        <el-form-item label="展示排序" prop="sort_order">
          <el-input-number v-model="taskForm.sort_order" :min="1" placeholder="请输入排序数字，越小越靠前" />
        </el-form-item>
        
        <el-form-item label="任务状态">
          <el-switch v-model="taskForm.status" active-value="active" inactive-value="inactive" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleTaskSubmit">
            {{ isEditMode ? '更新任务' : '创建任务' }}
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, ArrowLeft } from '@element-plus/icons-vue'
import { getBoothDetail, getBoothTasks, toggleTaskStatus, deleteBoothTask, updateTaskSort } from '@/api/boothTask/taskList'
import { createBoothTask, updateBoothTask } from '@/api/boothTask/taskForm'

const router = useRouter()
const route = useRoute()
const loading = ref(false)
const boothId = ref(route.query.boothId)
const boothName = ref(route.query.boothName || '展台')
const boothInfo = ref({})
const taskList = ref([])

// 任务编辑弹窗相关
const dialogVisible = ref(false)
const taskFormRef = ref()
const isEditMode = ref(false)
const taskForm = ref({
  id: '',
  booth_id: '',
  name: '',
  coin_type: 'reward',
  coin_amount: 5,
  description: '',
  sort_order: 1,
  status: 'active'
})

const taskRules = {
  name: [
    { required: true, message: '请输入任务名称', trigger: 'blur' },
    { min: 1, max: 50, message: '长度在 1 到 50 个字符', trigger: 'blur' }
  ],
  coin_type: [
    { required: true, message: '请选择FUT币类型', trigger: 'change' }
  ],
  coin_amount: [
    { required: true, message: '请输入币数金额', trigger: 'blur' }
  ],
  sort_order: [
    { required: true, message: '请输入展示排序', trigger: 'blur' }
  ]
}

// 获取展台详情
const getBoothDetailData = async () => {
  if (!boothId.value) return
  
  loading.value = true
  try {
    const response = await getBoothDetail(boothId.value)
    boothInfo.value = response.data.booth
    boothName.value = response.data.booth.name
  } catch (error) {
    ElMessage.error('获取展台信息失败')
  } finally {
    loading.value = false
  }
}

// 获取展台任务列表
const getBoothTaskList = async () => {
  if (!boothId.value) return
  
  loading.value = true
  try {
    const response = await getBoothTasks(boothId.value)
    taskList.value = response.data.tasks
  } catch (error) {
    ElMessage.error('获取任务列表失败')
  } finally {
    loading.value = false
  }
}

// 新增任务
const addTask = () => {
  // 重置表单
  isEditMode.value = false
  taskForm.value = {
    id: '',
    booth_id: boothId.value,
    name: '',
    coin_type: 'reward',
    coin_amount: 5,
    description: '',
    sort_order: taskList.value.length + 1,
    status: 'active'
  }
  // 打开弹窗
  dialogVisible.value = true
}

// 编辑任务
const editTask = (row) => {
  // 设置编辑模式并填充表单数据
  isEditMode.value = true
  taskForm.value = {
    id: row.id,
    booth_id: boothId.value,
    name: row.name,
    coin_type: row.coin_type || 'reward',
    coin_amount: row.coin_amount,
    description: row.description || '',
    sort_order: row.sort_order,
    status: row.status
  }
  // 打开弹窗
  dialogVisible.value = true
}

// 处理任务提交
const handleTaskSubmit = async () => {
  if (!taskFormRef.value) return
  
  await taskFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (isEditMode.value) {
          // 更新任务
          updateBoothTask(taskForm.value.id, taskForm.value).then(res => {
            if (res.code === 200) {
              ElMessage.success('任务更新成功')
              getBoothTaskList()
              dialogVisible.value = false
            } else {
              ElMessage.error(res.message)
            }
          }).catch((error) => {
            console.log('任务更新失败', error)
            ElMessage.error('任务更新失败', error)
          })
        } else {
          // 创建任务
          createBoothTask(taskForm.value).then(res => {
            console.log('创建任务', res)
            if (res.code === 200) {
              ElMessage.success('任务创建成功')
              getBoothTaskList()
              dialogVisible.value = false
            } else {
              ElMessage.error(res.message)
            }
          }).catch((error) => {
            console.log('创建任务2', error)
            ElMessage.error('任务创建失败')
          })
        }
      } catch (error) {
        console.log('创建任务', error)
        ElMessage.error(isEditMode.value ? '任务更新失败' : '任务创建失败')
      }
    } else {
      return false
    }
  })
}

// 切换任务状态
const toggleStatus = async (row) => {
  try {
    await toggleTaskStatus(row.id, row.status === 'active' ? 'inactive' : 'active')
    ElMessage.success('操作成功')
    getBoothTaskList()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 删除任务
const deleteTask = async (row) => {
  ElMessageBox.confirm('确定要删除这个任务吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteBoothTask(row.id)
      ElMessage.success('删除成功')
      getBoothTaskList()
    } catch (error) {
      ElMessage.error('删除失败')
    }
  }).catch(() => {
    // 取消删除
  })
}

// 更新排序
const updateSort = async (row) => {
  try {
    await updateTaskSort(row.id, row.sort_order)
    ElMessage.success('排序更新成功')
  } catch (error) {
    ElMessage.error('排序更新失败')
    getBoothTaskList() // 恢复原排序
  }
}

// 获取任务类型名称
const getTaskTypeName = (taskType) => {
  const taskTypeMap = {
    sign_in: '签到任务',
    checkpoint: '集章任务',
    quiz: '问答任务',
    social_share: '社交分享',
    booth_interaction: '展台互动'
  }
  return taskTypeMap[taskType] || taskType
}

// 获取任务类型标签类型
const getTaskTypeTagType = (taskType) => {
  const tagTypeMap = {
    sign_in: 'success',
    checkpoint: 'warning',
    quiz: 'info',
    social_share: 'primary',
    booth_interaction: 'danger'
  }
  return tagTypeMap[taskType] || 'default'
}

// 返回展台列表
const goBack = () => {
  router.push('/boothTaskManage/boothList')
}

// 为消费类型的行添加类名
const rowClassName = ({ row }) => {
  return row.coin_type === 'consume' ? 'consume-row' : ''
}

// 初始化
onMounted(() => {
  if (boothId.value) {
    getBoothDetailData()
    getBoothTaskList()
  }
})
</script>

<style scoped>
.booth-task-list {
  padding: 20px;
  width: 100%;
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

.booth-info {
  margin-bottom: 20px;
}

.task-section {
  margin-top: 20px;
  overflow-y: auto;
  height: calc(100vh - 300px);
}

/* 使用更具体的选择器确保背景色生效 */
:deep(.el-table__row.consume-row) {
  background-color: #fef0f0 !important;
}

/* 确保单元格也有背景色 */
:deep(.el-table__row.consume-row > .el-table__cell) {
  background-color: #fef0f0 !important;
}
</style>
