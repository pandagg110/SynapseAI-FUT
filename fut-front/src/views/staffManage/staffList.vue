<template>
  <div class="staff-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>工作人员列表</span>
        </div>
      </template>
      
      <!-- 工作人员列表 -->
      <el-table v-loading="loading" :data="staffList" style="width: 100%">
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column prop="staff_type_name" label="身份" width="120" />
        <el-table-column prop="booth_id" label="展台ID" width="120" />
        <el-table-column prop="booth_name" label="绑定展台" />
        <el-table-column prop="bind_time" label="绑定时间" width="180" />
        <!-- <el-table-column prop="today_operation_count" label="今日操作次数" width="120" /> -->
        <el-table-column label="操作" width="210" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" @click="changeIdentityClick(scope.row)">
              <el-icon><Key /></el-icon>
              更换身份
            </el-button>
            <el-button size="small" type="danger" @click="cancelIdentityClick(scope.row)">
              <el-icon><Delete /></el-icon>
              取消身份
            </el-button>
            <!-- <el-button size="small" @click="viewOperationLog(scope.row)">
              <el-icon><View /></el-icon>
              查看操作日志
            </el-button> -->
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
    
    <!-- 更换身份弹窗 -->
    <el-dialog
      v-model="changeIdentityDialogVisible"
      title="更换身份"
      width="600px"
    >
      <div class="change-identity-content">
        <p>当前工作人员：{{ currentStaff?.name }}</p>
        <p>当前身份：{{ currentStaff?.staff_type_name }}</p>
        <p v-if="currentStaff?.staff_type === 'booth'">当前绑定展台：{{ currentStaff?.booth_name }}</p>
        <el-divider />

        <!-- 身份选择 -->
        <p>选择新身份：</p>
        <el-radio-group v-model="selectedStaffType" class="staff-type-group" @change="handleStaffTypeChange">
          <el-radio value="booth">
            <div class="staff-type-option">
              <span class="staff-type-name">展台工作人员</span>
              <span class="staff-type-desc">负责展台互动任务</span>
            </div>
          </el-radio>
          <el-radio value="gift_exchange">
            <div class="staff-type-option">
              <span class="staff-type-name">礼品兑换工作人员</span>
              <span class="staff-type-desc">负责核销礼品兑换</span>
            </div>
          </el-radio>
        </el-radio-group>

        <!-- 展台选择（仅展台工作人员时显示） -->
        <div v-if="selectedStaffType === 'booth'" class="booth-selection">
          <p class="booth-title">选择展台：</p>
          <el-table
            :data="boothList"
            style="width: 100%"
            @row-click="handleBoothClick"
            :row-class-name="rowClassName"
          >
            <el-table-column prop="id" label="展台ID" width="80" />
            <el-table-column prop="name" label="展台名称" />
            <el-table-column prop="code" label="展台编码" width="120" />
            <el-table-column label="操作" width="80">
              <template #default="scope">
                <el-button
                  size="small"
                  type="primary"
                  @click.stop="selectBooth(scope.row)"
                  :disabled="scope.row.id === currentStaff?.booth_id"
                >
                  选择
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <!-- 展台列表分页 -->
          <div class="booth-pagination">
            <el-pagination
              v-model:current-page="boothPagination.currentPage"
              v-model:page-size="boothPagination.pageSize"
              :page-sizes="[10, 20, 50, 100]"
              layout="total, sizes, prev, pager, next, jumper"
              :total="boothPagination.total"
              @size-change="handleBoothSizeChange"
              @current-change="handleBoothCurrentChange"
            />
          </div>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="changeIdentityDialogVisible = false">取消</el-button>
          <el-button
            type="primary"
            @click="confirmChangeIdentity"
            :disabled="!selectedStaffType || (selectedStaffType === 'booth' && !selectedBoothId)"
          >确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox, ElDialog } from 'element-plus'
import { Key, Delete} from '@element-plus/icons-vue'
import { getStaffList, forceUnbind } from '@/api/staffManage/staffList'
import request from '@/api/request'

const loading = ref(false)
const staffList = ref([])
const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

// 更换身份相关
const changeIdentityDialogVisible = ref(false)
const currentStaff = ref(null)
const selectedStaffType = ref('')
const selectedBoothId = ref('')
const boothList = ref([])
const boothPagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

// 获取工作人员列表
const getStaffListData = async () => {
  loading.value = true
  try {
    const response = await getStaffList({
      page: pagination.value.currentPage,
      pageSize: pagination.value.pageSize
    })
    staffList.value = response.data.staff
    pagination.value.total = response.data.total
  } catch (error) {
    ElMessage.error('获取工作人员列表失败')
  } finally {
    loading.value = false
  }
}

// 获取展台列表（只获取集章点）
const getBoothList = async () => {
  try {
    const response = await request({
      url: '/admin/booth/list',
      method: 'get',
      params: {
        type: 'task', // 只获取集章点
        page: boothPagination.value.currentPage,
        pageSize: boothPagination.value.pageSize
      }
    })
    if (response.code === 200) {
      boothList.value = response.data.booths
      boothPagination.value.total = response.data.total
    }
  } catch (error) {
    ElMessage.error('获取展台列表失败')
  }
}

// 处理展台行点击
const handleBoothClick = (row) => {
  selectBooth(row)
}

// 选择展台
const selectBooth = (row) => {
  selectedBoothId.value = row.id
  ElMessage.success(`已选择展台：${row.name}`)
}

// 行样式类
const rowClassName = ({ row }) => {
  return row.id === selectedBoothId.value ? 'selected-row' : ''
}

// 更换身份点击事件
const changeIdentityClick = async (row) => {
  currentStaff.value = row
  // 重置状态
  selectedStaffType.value = row.staff_type || 'booth'
  selectedBoothId.value = row.booth_id || ''
  boothPagination.value = {
    currentPage: 1,
    pageSize: 10,
    total: 0
  }
  // 展台工作人员需要加载展台列表
  if (selectedStaffType.value === 'booth') {
    await getBoothList()
  }
  changeIdentityDialogVisible.value = true
}

// 切换身份类型事件
const handleStaffTypeChange = async (value) => {
  if (value === 'booth') {
    // 切换到展台工作人员时，获取展台列表
    if (boothList.value.length === 0) {
      await getBoothList()
    }
  } else {
    // 切换到其他身份时，清空展台选择
    selectedBoothId.value = ''
  }
}

// 确认更换身份
const confirmChangeIdentity = async () => {
  if (!selectedStaffType.value) {
    ElMessage.warning('请选择新身份')
    return
  }

  if (selectedStaffType.value === 'booth' && !selectedBoothId.value) {
    ElMessage.warning('请选择展台')
    return
  }

  try {
    const data = {
      staff_type: selectedStaffType.value
    }
    if (selectedStaffType.value === 'booth') {
      data.booth_id = selectedBoothId.value
    }
    await request({
      url: `/admin/user/set-staff/${currentStaff.value.id}`,
      method: 'put',
      data
    })
    ElMessage.success('更换身份成功')
    changeIdentityDialogVisible.value = false
    getStaffListData()
  } catch (error) {
    ElMessage.error('更换身份失败')
  }
}

// 取消身份
const cancelIdentityClick = async (row) => {
  ElMessageBox.confirm(`确定要将 ${row.name || '该用户'} 取消工作人员身份吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await forceUnbind(row.id)
      ElMessage.success('取消身份成功')
      getStaffListData()
    } catch (error) {
      ElMessage.error('取消身份失败')
    }
  }).catch(() => {
    // 取消操作
  })
}

// 查看操作日志
const viewOperationLog = (row) => {
  ElMessage.info('查看操作日志功能开发中')
}

// 分页处理
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  getStaffListData()
}

const handleCurrentChange = (current) => {
  pagination.value.currentPage = current
  getStaffListData()
}

// 展台列表分页处理
const handleBoothSizeChange = (size) => {
  boothPagination.value.pageSize = size
  getBoothList()
}

const handleBoothCurrentChange = (current) => {
  boothPagination.value.currentPage = current
  getBoothList()
}

// 初始化
onMounted(() => {
  getStaffListData()
})
</script>

<style scoped>
.staff-list {
  padding: 20px;
  width: 100%;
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

/* 选中行样式 */
:deep(.selected-row) {
  background-color: #e6f7ff !important;
  border-left: 4px solid #1890ff;
}

:deep(.selected-row:hover) {
  background-color: #bae7ff !important;
}

/* 展台列表分页样式 */
.booth-pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

/* 身份选择样式 */
.change-identity-content {
  p {
    margin: 10px 0;
    color: #606266;
  }
}

.staff-type-group {
  display: flex;
  gap: 10px;
  margin: 20px 0;

  :deep(.el-radio) {
    margin-right: 0;
    padding: 15px 20px;
    border: 1px solid #dcdfe6;
    border-radius: 8px;
    width: 100%;

    &:hover {
      border-color: #409eff;
    }

    &.is-checked {
      border-color: #409eff;
      background-color: #ecf5ff;
    }
  }

  :deep(.el-radio__label) {
    width: 100%;
  }
}

.staff-type-option {
  display: flex;
  flex-direction: column;
  width: 100%;

  .staff-type-name {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }

  .staff-type-desc {
    font-size: 13px;
    color: #909399;
    margin-top: 4px;
  }
}

.booth-selection {
  margin-top: 20px;

  .booth-title {
    margin: 15px 0;
    font-weight: 600;
  }
}
</style>
