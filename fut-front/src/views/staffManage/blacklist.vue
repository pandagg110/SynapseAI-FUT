<template>
  <div class="blacklist-container">
    <PageTitle title="黑名单管理" />
    
    <!-- 操作按钮 -->
    <div class="action-bar">
      <el-button type="primary" @click="openAddDialog">新增</el-button>
    </div>
    
    <!-- 黑名单列表 -->
    <el-table :data="blacklistData" style="width: 100%">
      <el-table-column prop="phone" label="手机号" width="180" />
      <el-table-column prop="id_card" label="身份证号" />
      <el-table-column prop="created_at" label="添加时间" />
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="scope">
          <el-button type="primary" size="small" @click="openEditDialog(scope.row)">编辑</el-button>
          <el-button type="danger" size="small" @click="deleteItem(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    
    <!-- 分页 -->
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="pageParams.page"
        v-model:page-size="pageParams.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
    
    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
    >
      <el-form :model="formData" :rules="formRules" ref="formRef" label-width="80px">
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="formData.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="身份证号" prop="id_card">
          <el-input v-model="formData.id_card" placeholder="请输入身份证号（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageTitle from '@/components/PageTitle'
import { getBlacklistList, addBlacklist, updateBlacklist, deleteBlacklist } from '@/api/staffManage/blacklist'

const blacklistData = ref([])
const total = ref(0)
const pageParams = reactive({
  page: 1,
  pageSize: 10
})

const dialogVisible = ref(false)
const dialogTitle = ref('新增黑名单')
const formData = reactive({
  id: '',
  phone: '',
  id_card: ''
})
const formRef = ref(null)

const formRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ]
}

// 获取黑名单列表
const getList = async () => {
  try {
    const response = await getBlacklistList(pageParams)
    blacklistData.value = response.data.list
    total.value = response.data.total
  } catch (error) {
    ElMessage.error('获取黑名单列表失败')
    console.error('获取黑名单列表失败:', error)
  }
}

// 打开新增弹窗
const openAddDialog = () => {
  dialogTitle.value = '新增黑名单'
  formData.id = ''
  formData.phone = ''
  formData.id_card = ''
  dialogVisible.value = true
}

// 打开编辑弹窗
const openEditDialog = (row) => {
  dialogTitle.value = '编辑黑名单'
  formData.id = row.id
  formData.phone = row.phone
  formData.id_card = row.id_card
  dialogVisible.value = true
}

// 提交表单
const submitForm = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (formData.id) {
          // 编辑
          await updateBlacklist(formData.id, formData)
          ElMessage.success('编辑成功')
        } else {
          // 新增
          await addBlacklist(formData)
          ElMessage.success('新增成功')
        }
        dialogVisible.value = false
        getList()
      } catch (error) {
        ElMessage.error(error.response?.data?.message || '操作失败')
        console.error('操作失败:', error)
      }
    }
  })
}

// 删除
const deleteItem = (id) => {
  ElMessageBox.confirm('确定要删除这条记录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteBlacklist(id)
      ElMessage.success('删除成功')
      getList()
    } catch (error) {
      ElMessage.error('删除失败')
      console.error('删除失败:', error)
    }
  })
}

// 分页处理
const handleSizeChange = (size) => {
  pageParams.pageSize = size
  getList()
}

const handleCurrentChange = (current) => {
  pageParams.page = current
  getList()
}

// 挂载时获取列表
onMounted(() => {
  getList()
})
</script>

<style scoped>
.blacklist-container {
  width: 100%;
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 60px);
}

.action-bar {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  text-align: right;
}

.dialog-footer {
  text-align: right;
}
</style>