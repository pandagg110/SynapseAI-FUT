<template>
  <div class="booth-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>展台列表</span>
          <el-button type="primary" @click="openBoothForm()">
            <el-icon><Plus /></el-icon>
            新增展台
          </el-button>
        </div>
      </template>
      
      <!-- 展台列表 -->
      <el-table v-loading="loading" :data="boothList" style="width: 100%">
        <el-table-column prop="name" label="展台名称" width="100" />
        <el-table-column prop="code" label="展位编号" width="100" />
        <!-- <el-table-column prop="location" label="位置" width="100" /> -->
        <el-table-column prop="description" label="描述" min-width="200">
          <template #default="scope">
            {{ scope.row.description || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="展台图片" class="booth-img" width="120">
          <template #default="scope">
            <el-image
              v-if="scope.row.image"
              :src="scope.row.image"
              fit="cover"
              style="width: 80px; height: 60px; border-radius: 4px"
              :preview-src-list="[scope.row.image]"
            />
            <el-empty v-else description="无图片" style="width: 80px; height: 60px" />
          </template>
        </el-table-column>
        <el-table-column prop="is_checkpoint" label="是否集章点" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.is_checkpoint ? 'success' : 'info'">
              {{ scope.row.is_checkpoint ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="size" label="展台尺寸" width="100" />
        <el-table-column label="标签" width="200">
          <template #default="scope">
            <el-tag v-for="tag in (scope.row.tags || [])" :key="tag.id" size="small" style="margin-right: 5px;">
              {{ tag.name }}
            </el-tag>
            <span v-if="!(scope.row.tags && scope.row.tags.length)">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="today_consumed" label="今日已发币数" width="110" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'">
              {{ scope.row.status === 'active' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="is_hot" label="是否热门" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.is_hot ? 'warning' : 'info'">
              {{ scope.row.is_hot ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.updated_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" @click="manageTasks(scope.row)">
              <el-icon><Setting /></el-icon>
              管理任务
            </el-button>
            <el-button size="small" type="success" @click="openBoothForm(scope.row)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button size="small" @click="toggleCheckpointStatus(scope.row)">
              {{ scope.row.is_checkpoint ? '取消集章点' : '设为集章点' }}
            </el-button>
            <el-button size="small" type="danger" @click="toggleHotStatus(scope.row)">
              {{ scope.row.is_hot ? '取消热门' : '设为热门' }}
            </el-button>
            <!-- <el-button v-if="scope.row.is_checkpoint" size="small" type="info" @click="generateCheckinQrCode(scope.row)">
              <el-icon><View /></el-icon>
              签到二维码
            </el-button> -->
            <el-button size="small" type="warning" @click="openStaffList(scope.row)">
              <el-icon><User /></el-icon>
              工作人员列表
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
          layout="total, ->, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="onPageSizeChange"
          @current-change="onPageChange"
        />
      </div>
    </el-card>
    
    <!-- 展台表单对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="展台名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入展台名称" />
        </el-form-item>
        <el-form-item label="展位编号" prop="code">
          <el-input v-model="formData.code" placeholder="请输入展位编号" />
        </el-form-item>
        <el-form-item label="展台图片">
          <el-input v-model="formData.image" placeholder="请输入图片地址" style="margin-bottom: 10px" />
          <el-image
            v-if="formData.image"
            :src="formData.image"
            fit="cover"
            style="width: 120px; height: 80px; border-radius: 4px"
          />
          <el-button v-if="formData.image" size="small" type="danger" @click="removeImage">删除图片</el-button>
        </el-form-item>
        <el-form-item label="是否集章点" prop="is_checkpoint">
          <el-switch v-model="formData.is_checkpoint" />
        </el-form-item>
        <el-form-item label="是否热门" prop="is_hot">
          <el-switch v-model="formData.is_hot" />
        </el-form-item>
        <el-form-item label="展台尺寸" prop="size">
          <el-select v-model="formData.size" placeholder="请选择展台尺寸">
            <el-option label="3x3" value="3x3" />
            <el-option label="6x3" value="6x3" />
            <el-option label="10x10" value="10x10" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="formData.description" type="textarea" placeholder="请输入描述" show-word-limit maxlength="500" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="formData.status" placeholder="请选择状态">
            <el-option label="启用" value="active" />
            <el-option label="停用" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item label="标签">
          <div class="tag-input-container">
            <div v-for="(tag, index) in formData.tags" :key="index" class="tag-row">
              <el-tag closable @close="removeTag(index)" class="tag-item">
                {{ tag }}
              </el-tag>
              <div class="tag-buttons">
                <el-button 
                  size="small" 
                  @click="moveTagUp(index)"
                  :disabled="index === 0"
                >
                  ↑
                </el-button>
                <el-button 
                  size="small" 
                  @click="moveTagDown(index)"
                  :disabled="index === formData.tags.length - 1"
                >
                  ↓
                </el-button>
              </div>
            </div>
            <el-input
              v-model="newTag"
              placeholder="输入标签后按回车添加"
              @keyup.enter="addTag"
              class="tag-input"
            />
          </div>
          <div class="tag-hint">提示：按回车键添加标签，点击标签可删除，点击上下按钮调整顺序</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </span>
      </template>
    </el-dialog>
    
    <!-- 签到二维码弹窗 -->
    <el-dialog
      v-model="qrCodeDialogVisible"
      :title="`${currentBooth?.name || ''} - 签到二维码`"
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
          <p>扫描此二维码完成每日签到</p>
          <p class="small-text">签到成功后可获得相应奖励</p>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="qrCodeDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>
    
    <!-- 工作人员列表弹窗 -->
    <el-dialog
      v-model="staffDialogVisible"
      :title="`${currentBooth?.name || ''} - 工作人员列表`"
      width="600px"
    >
      <div class="staff-list-container">
        <div class="staff-actions">
          <el-button type="primary" @click="addStaff">
            <el-icon><Plus /></el-icon>
            添加工作人员
          </el-button>
        </div>
        <el-table v-loading="staffLoading" :data="staffList" style="width: 100%">
          <el-table-column prop="name" label="姓名" width="120" />
          <el-table-column prop="phone" label="手机号" width="150" />
          <el-table-column prop="bind_time" label="绑定时间" width="180" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'online' ? 'success' : 'info'">
                {{ scope.row.status === 'online' ? '在线' : '离线' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100">
            <template #default="scope">
              <el-button size="small" type="danger" @click="unbindStaff(scope.row)">
                解除绑定
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="staffDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Setting, Plus, Edit, View, User, Menu } from '@element-plus/icons-vue'
import { getBooths, createBooth, toggleCheckpoint, toggleHot, getBoothCheckinQrCode } from '@/api/boothTask/boothList'
import boothTagApi from '@/api/booth/boothTag'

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
const boothList = ref([])
const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

// 对话框相关
const dialogVisible = ref(false)
const dialogTitle = ref('新增展台')
const formRef = ref(null)

// 二维码弹窗相关
const qrCodeDialogVisible = ref(false)
const qrCodeLoading = ref(false)
const qrCodeUrl = ref('')
const currentBooth = ref(null)

// 工作人员列表相关
const staffDialogVisible = ref(false)
const staffLoading = ref(false)
const staffList = ref([])

// 标签列表
const tagList = ref([]);

// 新标签输入
const newTag = ref('');

// 表单数据
const formData = ref({
  id: null,
  name: '',
  code: '',
  location: '',
  is_checkpoint: false,
  is_hot: false,
  size: '3x3',
  description: '',
  image: '',
  tags: [],
  status: 'active'
})

// 表单验证规则
const rules = ref({
  name: [
    { required: true, message: '请输入展台名称', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入展位编号', trigger: 'blur' }
  ]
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

// 管理展台任务
const manageTasks = (row) => {
  router.push(`/boothTaskManage/taskList?boothId=${row.id}&boothName=${row.name}`)
}

// 切换集章点状态
const toggleCheckpointStatus = async (row) => {
  try {
    await toggleCheckpoint(row.id, !row.is_checkpoint)
    ElMessage.success('操作成功')
    getBoothList()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 切换热门状态
const toggleHotStatus = async (row) => {
  try {
    await toggleHot(row.id, !row.is_hot)
    ElMessage.success('操作成功')
    getBoothList()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 获取标签列表
const getTagList = async () => {
  try {
    const response = await boothTagApi.getTagList();
    if (response.code === 200) {
      tagList.value = response.data.tags;
    } else {
      ElMessage.error(response.message || '获取标签列表失败');
    }
  } catch (error) {
    ElMessage.error('获取标签列表失败');
    console.error('获取标签列表失败:', error);
  }
};

// 打开展台表单对话框
const openBoothForm = (row) => {
  if (row) {
    // 编辑模式
    dialogTitle.value = '编辑展台'
    formData.value = {
      id: row.id,
      name: row.name,
      code: row.code,
      is_checkpoint: row.is_checkpoint,
      is_hot: row.is_hot || false,
      size: row.size || '3x3',
      description: row.description || '',
      image: row.image || '',
      tags: row.tags ? row.tags.map(tag => tag.name) : [],
      status: row.status || 'active'
    }
  } else {
    // 新增模式
    dialogTitle.value = '新增展台'
    formData.value = {
      id: null,
      name: '',
      code: '',
      is_checkpoint: false,
      is_hot: false,
      size: '3x3',
      description: '',
      image: '',
      tags: [],
      status: 'active'
    }
  }
  // 清空新标签输入
  newTag.value = ''
  dialogVisible.value = true
}



// 删除图片
const removeImage = () => {
  formData.value.image = ''
  ElMessage.success('图片已删除')
}

// 添加标签
const addTag = () => {
  const tag = newTag.value.trim()
  if (tag && !formData.value.tags.includes(tag)) {
    formData.value.tags.push(tag)
    newTag.value = ''
  }
}

// 删除标签
const removeTag = (index) => {
  formData.value.tags.splice(index, 1)
}

// 向上移动标签
const moveTagUp = (index) => {
  if (index > 0) {
    const tags = [...formData.value.tags]
    const temp = tags[index]
    tags[index] = tags[index - 1]
    tags[index - 1] = temp
    formData.value.tags = tags
  }
}

// 向下移动标签
const moveTagDown = (index) => {
  if (index < formData.value.tags.length - 1) {
    const tags = [...formData.value.tags]
    const temp = tags[index]
    tags[index] = tags[index + 1]
    tags[index + 1] = temp
    formData.value.tags = tags
  }
}

// 提交表单
const submitForm = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await createBooth(formData.value)
        ElMessage.success('操作成功')
        dialogVisible.value = false
        getBoothList()
      } catch (error) {
        ElMessage.error('操作失败')
      }
    }
  })
}

// 生成签到二维码
const generateCheckinQrCode = async (row) => {
  currentBooth.value = row
  qrCodeLoading.value = true
  
  try {
    // 这里我们使用一个模拟的二维码生成接口
    // 实际项目中，应该调用后端接口生成真实的二维码
    // const response = await getBoothCheckinQrCode(row.id)
    // qrCodeUrl.value = response.data.qr_code_url
    
    // 模拟二维码生成
    qrCodeUrl.value = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=booth_checkin_${row.id}`
    
    qrCodeDialogVisible.value = true
  } catch (error) {
    ElMessage.error('生成二维码失败')
  } finally {
    qrCodeLoading.value = false
  }
}

// 打开工作人员列表
const openStaffList = async (row) => {
  currentBooth.value = row
  staffDialogVisible.value = true
  await getStaffList(row.id)
}

// 获取工作人员列表
const getStaffList = async (boothId) => {
  staffLoading.value = true
  try {
    // 模拟数据
    staffList.value = [
      {
        id: 1,
        name: '张三',
        phone: '13800138000',
        bind_time: '2026-03-01 10:00:00',
        status: 'online'
      },
      {
        id: 2,
        name: '李四',
        phone: '13900139000',
        bind_time: '2026-03-02 14:30:00',
        status: 'offline'
      }
    ]
  } catch (error) {
    ElMessage.error('获取工作人员列表失败')
  } finally {
    staffLoading.value = false
  }
}

// 添加工作人员
const addStaff = () => {
  ElMessage.info('添加工作人员功能开发中')
}

// 解除工作人员绑定
const unbindStaff = async (staff) => {
  try {
    await ElMessageBox.confirm(
      `确定要解除 ${staff.name} 的绑定吗？`,
      '解除绑定',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    // 模拟解除绑定
    staffList.value = staffList.value.filter(item => item.id !== staff.id)
    ElMessage.success('解除绑定成功')
  } catch (error) {
    // 取消操作
  }
}

// 分页大小改变
const onPageSizeChange = size => {
  pagination.value.pageSize = size
  pagination.value.currentPage = 1
  getBoothList()
}

// 当前页改变
const onPageChange = page => {
  pagination.value.currentPage = page
  getBoothList()
}

// 监听分页变化
watch(
  () => [pagination.value.currentPage, pagination.value.pageSize],
  () => {
    getBoothList()
  }
)

// 初始化
onMounted(() => {
  getBoothList()
})
</script>

<style scoped>
.booth-list {
  flex: 1;
  padding: 20px;
  overflow-x: auto;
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

.staff-list-container {
  padding: 10px 0;
}

.staff-actions {
  margin-bottom: 20px;
  display: flex;
  justify-content: flex-end;
}

.tag-input-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 10px;
  min-height: 40px;
}

.tag-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.tag-item {
  flex: 1;
  max-width: 200px;
}

.tag-buttons {
  display: flex;
  gap: 5px;
}

.tag-input {
  width: 100%;
  max-width: 300px;
  margin-top: 10px;
}

.tag-hint {
  font-size: 12px;
  color: #999;
  margin-top: 5px;
}
::v-deep(.el-table_1_column_4) {
  background-color: #222;
  :hover {
    background-color: #333;
  }
}
.el-image {
  background-color: #222;
}
</style>
