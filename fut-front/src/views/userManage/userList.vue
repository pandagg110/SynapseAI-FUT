<template>
  <div class="user-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>用户列表</span>
          <el-input
            v-model="keyword"
            placeholder="请输入用户名或手机号"
            style="width: 300px"
            prefix-icon="Search"
            @keyup.enter="getUserListData"
          >
            <template #append>
              <el-button @click="getUserListData">搜索</el-button>
            </template>
          </el-input>
        </div>
      </template>
      
      <!-- 用户列表 -->
      <el-table v-loading="loading" :data="userList" style="width: 100%">
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="phone" label="手机号" />
        <el-table-column prop="user_type" label="用户类型" width="120">
          <template #default="scope">
            <el-tag :type="getUserTypeTagType(scope.row.user_type)">
              {{ getUserTypeName(scope.row.user_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="scope">
            <el-button 
              v-if="scope.row.user_type !== 'guest'"
              size="small" 
              type="primary" 
              @click="setAsStaff(scope.row)"
              :disabled="scope.row.user_type === 'staff'"
            >
              <el-icon><Check /></el-icon>
              {{ scope.row.user_type === 'staff' ? '已设置' : '设为工作人员' }}
            </el-button>
            <span v-else class="no-operation">-</span>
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
    
    <!-- 选择身份弹窗 -->
    <el-dialog
      v-model="showBoothDialog"
      title="设置工作人员"
      width="500px"
      @opened="getCheckpointBoothsList"
    >
      <el-form :model="form" label-width="80px">
        <el-form-item label="工作人员类型">
          <el-radio-group v-model="form.staffType" @change="handleStaffTypeChange">
            <el-radio value="booth">展台工作人员</el-radio>
            <el-radio value="gift_exchange">礼品兑换工作人员</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="选择展台" v-if="form.staffType === 'booth'">
          <el-radio-group v-model="form.boothId" v-if="booths.length > 0">
            <el-radio 
              v-for="booth in booths" 
              :key="booth.id" 
              :value="booth.id"
            >
              {{ booth.name }} ({{ booth.code }})
            </el-radio>
          </el-radio-group>
          <el-empty v-else description="暂无集章点展台" />
        </el-form-item>
      </el-form>
      <!-- 展台分页 -->
      <div class="booth-pagination" v-if="form.staffType === 'booth' && boothsPagination.total > 0">
        <el-pagination
          v-model:current-page="boothsPagination.currentPage"
          v-model:page-size="boothsPagination.pageSize"
          :page-sizes="[5, 10, 20]"
          :total="boothsPagination.total"
          layout="total, sizes, prev, pager, next"
          @size-change="handleBoothSizeChange"
          @current-change="handleBoothCurrentChange"
        />
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showBoothDialog = false">取消</el-button>
          <el-button type="primary" @click="confirmSetStaff" :disabled="!canConfirm">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Check } from '@element-plus/icons-vue'
import { getUserList, setAsStaff as apiSetAsStaff } from '@/api/userManage/userList'
import { getCheckpointBooths } from '@/api/boothManage/boothList'

const loading = ref(false)
const userList = ref([])
const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})
const keyword = ref('')

// 展台选择相关
const showBoothDialog = ref(false)
const booths = ref([])
const boothsPagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})
const form = ref({ 
  boothId: '',
  staffType: 'booth'
})
const currentUser = ref(null)

// 是否可以确认
const canConfirm = computed(() => {
  if (form.value.staffType === 'booth') {
    return form.value.boothId !== ''
  }
  return form.value.staffType === 'gift_exchange'
})

// 获取用户列表
const getUserListData = async () => {
  loading.value = true
  try {
    const response = await getUserList({
      page: pagination.value.currentPage,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value
    })
    userList.value = response.data.users
    pagination.value.total = response.data.total
  } catch (error) {
    ElMessage.error('获取用户列表失败')
  } finally {
    loading.value = false
  }
}

// 获取集章点展台列表
const getCheckpointBoothsList = async () => {
  try {
    const response = await getCheckpointBooths({
      type: 'task',
      page: boothsPagination.value.currentPage,
      pageSize: boothsPagination.value.pageSize
    })
    booths.value = response.data.booths
    boothsPagination.value.total = response.data.total
  } catch (error) {
    ElMessage.error('获取展台列表失败')
  }
}

// 展台分页处理
const handleBoothSizeChange = (size) => {
  boothsPagination.value.pageSize = size
  getCheckpointBoothsList()
}

const handleBoothCurrentChange = (current) => {
  boothsPagination.value.currentPage = current
  getCheckpointBoothsList()
}

// 设置为工作人员
const setAsStaff = async (row) => {
  currentUser.value = row
  boothsPagination.value.currentPage = 1
  form.value.boothId = ''
  form.value.staffType = 'booth'
  showBoothDialog.value = true
  // 展台列表通过 @opened 事件加载
}

// 身份类型变更
const handleStaffTypeChange = () => {
  form.value.boothId = ''
}

// 确认设置工作人员
const confirmSetStaff = async () => {
  if (form.value.staffType === 'booth' && !form.value.boothId) {
    ElMessage.warning('请选择展台')
    return
  }
  
  showBoothDialog.value = false
  
  try {
    await apiSetAsStaff(currentUser.value.id, {
      booth_id: form.value.boothId || null,
      staff_type: form.value.staffType
    })
    ElMessage.success('设置成功')
    getUserListData()
  } catch (error) {
    ElMessage.error('设置失败')
  }
}

// 分页处理
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  getUserListData()
}

const handleCurrentChange = (current) => {
  pagination.value.currentPage = current
  getUserListData()
}

// 获取用户类型名称
const getUserTypeName = (type) => {
  const typeMap = {
    normal: '普通用户',
    single_day: '单日票',
    two_day: '两日票',
    vip: 'VIP',
    staff: '工作人员',
    guest: '游客'
  }
  return typeMap[type] || type
}

// 获取用户类型标签类型
const getUserTypeTagType = (type) => {
  const tagTypeMap = {
    normal: 'info',
    single_day: 'warning',
    two_day: 'warning',
    vip: 'danger',
    staff: 'success',
    guest: 'info'
  }
  return tagTypeMap[type] || 'info'
}

// 初始化
onMounted(() => {
  getUserListData()
})
</script>

<style scoped>
.user-list {
  padding: 20px;
  width: 100%;
  box-sizing: border-box;
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.el-card {
  width: 100%;
  overflow: hidden;
}

.el-table {
  width: 100%;
  max-height: calc(100vh - 280px);
  overflow-y: auto;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.booth-pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.no-operation {
  color: #999;
}
</style>