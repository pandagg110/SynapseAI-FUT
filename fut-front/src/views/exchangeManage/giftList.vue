<template>
  <div class="gift-list-container">
    <el-card shadow="never" class="gift-list-card">
      <template #header>
        <div class="card-header">
          <h2 class="card-title">礼物管理</h2>
          <el-button type="primary" @click="handleAddGift">
            <el-icon><Plus /></el-icon>
            新增礼物
          </el-button>
        </div>
      </template>
      
      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="giftList"
          style="width: 100%"
          border
        >
          <el-table-column prop="id" label="礼物ID" width="80" />
          <el-table-column prop="name" label="礼物名称" />
          <el-table-column prop="price" label="价格" />
          <el-table-column prop="image" label="礼物图片" width="120">
            <template #default="scope">
              <el-image
                v-if="scope.row.imageUrl"
                :src="scope.row.imageUrl"
                fit="cover"
                :preview-src-list="[scope.row.imageUrl]"
                style="width: 60px; height: 60px"
              />
              <span v-else>无图片</span>
            </template>
          </el-table-column>
          <el-table-column prop="exchange_count" label="已兑换数量" width="120" />
          <el-table-column prop="stock" label="库存数量" width="120" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'">
                {{ scope.row.status === 'active' ? '上架' : '下架' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="scope">
              <el-button type="primary" size="small" @click="handleEditGift(scope.row)">
                编辑
              </el-button>
              <el-button type="danger" size="small" @click="handleDeleteGift(scope.row.id)">
                删除
              </el-button>
              <el-button 
                :type="scope.row.status === 'active' ? 'warning' : 'success'" 
                size="small" 
                @click="handleStatusChange(scope.row.id, scope.row.status === 'active' ? 'inactive' : 'active')"
              >
                {{ scope.row.status === 'active' ? '下架' : '上架' }}
              </el-button>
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
    
    <!-- 新增礼物弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      title="新增礼物"
      width="500px"
    >
      <el-form :model="giftForm" :rules="rules" ref="giftFormRef" label-width="100px">
        <el-form-item label="礼物名称" prop="name">
          <el-input v-model="giftForm.name" placeholder="请输入礼物名称" />
        </el-form-item>
        
        <el-form-item label="价格" prop="price">
          <el-input v-model.number="giftForm.price" type="number" placeholder="请输入礼物价格" />
        </el-form-item>
        
        <el-form-item label="库存" prop="stock">
          <el-input v-model.number="giftForm.stock" type="number" placeholder="请输入库存数量" />
        </el-form-item>
        
        <el-form-item label="状态">
          <el-radio-group v-model="giftForm.status">
            <el-radio value="active">上架</el-radio>
            <el-radio value="inactive">下架</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="礼物图片">
          <el-upload
            class="upload-demo"
            action="/api/upload/image"
            name="file"
            :on-success="handleUploadSuccess"
            :on-error="handleUploadError"
            :file-list="fileList"
            list-type="picture"
            accept="image/*"
            limit="1"
          >
            <el-button type="primary">
              <el-icon><Plus /></el-icon>
              选择图片
            </el-button>
            <template #tip>
              <div class="el-upload__tip">
                请上传礼物图片，支持jpg、jpeg、png、gif、webp格式，大小不超过10MB
              </div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
    
    <!-- 编辑礼物弹窗 -->
    <el-dialog
      v-model="editDialogVisible"
      title="编辑礼物"
      width="500px"
    >
      <el-form :model="giftForm" :rules="rules" ref="giftFormRef" label-width="100px">
        <el-form-item label="礼物名称" prop="name">
          <el-input v-model="giftForm.name" placeholder="请输入礼物名称" />
        </el-form-item>
        
        <el-form-item label="价格" prop="price">
          <el-input v-model.number="giftForm.price" type="number" placeholder="请输入礼物价格" />
        </el-form-item>
        
        <el-form-item label="库存" prop="stock">
          <el-input v-model.number="giftForm.stock" type="number" placeholder="请输入库存数量" />
        </el-form-item>
        
        <el-form-item label="状态">
          <el-radio-group v-model="giftForm.status">
            <el-radio value="active">上架</el-radio>
            <el-radio value="inactive">下架</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="礼物图片">
          <el-upload
            class="upload-demo"
            action="/api/upload/image"
            :on-success="handleUploadSuccess"
            :on-error="handleUploadError"
            :file-list="fileList"
            list-type="picture"
            accept="image/*"
          >
            <el-button type="primary">
              <el-icon><Plus /></el-icon>
              选择图片
            </el-button>
            <template #tip>
              <div class="el-upload__tip">
                请上传礼物图片，支持jpg、jpeg、png、gif、webp格式，大小不超过10MB
              </div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleEditSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import giftApi from '@/api/exchangeManage/giftList'

const loading = ref(false)
const giftList = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

// 弹窗相关变量
const dialogVisible = ref(false)
const editDialogVisible = ref(false)
const giftFormRef = ref(null)
const giftForm = ref({
  id: '',
  name: '',
  price: '',
  stock: 0,
  status: 'active',
  image: ''
})
const rules = {
  name: [
    { required: true, message: '请输入礼物名称', trigger: 'blur' }
  ],
  price: [
    { required: true, message: '请输入礼物价格', trigger: 'blur' },
    { type: 'number', min: 1, message: '价格必须大于0', trigger: 'blur' }
  ],
  stock: [
    { required: true, message: '请输入库存数量', trigger: 'blur' },
    { type: 'number', min: 0, message: '库存数量必须大于等于0', trigger: 'blur' }
  ]
}
const fileList = ref([])

// 获取文件下载链接
const getFileDownloadUrl = async (fileId) => {
  try {
    const response = await fetch('/api/upload/image/download', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ file_id: fileId })
    })
    const data = await response.json()
    if (data.code === 200) {
      return data.data.download_url
    }
    return ''
  } catch (error) {
    console.error('获取文件下载链接失败:', error)
    return ''
  }
}

const getGiftList = async () => {
  loading.value = true
  try {
    const res = await giftApi.getGiftList({
      page: currentPage.value,
      pageSize: pageSize.value
    })
    if (res.code === 200) {
      // 为每个礼物获取下载链接
      const giftsWithUrls = await Promise.all(res.data.list.map(async (gift) => {
        if (gift.image) {
          const downloadUrl = await getFileDownloadUrl(gift.image)
          return {
            ...gift,
            imageUrl: downloadUrl
          }
        }
        return gift
      }))
      giftList.value = giftsWithUrls
      total.value = res.data.total
    }
  } catch (error) {
    console.error('获取礼物列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAddGift = () => {
  // 重置表单
  giftForm.value = {
    name: '',
    price: '',
    stock: 0,
    status: 'active',
    image: ''
  }
  fileList.value = []
  // 显示弹窗
  dialogVisible.value = true
}

const handleEditGift = (gift) => {
  // 打开编辑弹窗
  editDialogVisible.value = true
  // 填充表单数据
  giftForm.value = {
    id: gift.id,
    name: gift.name,
    price: gift.price,
    stock: gift.stock || 0,
    status: gift.status,
    image: gift.image
  }
  // 重置文件列表
  fileList.value = []
  // 如果有图片，添加到文件列表
  if (gift.imageUrl) {
    fileList.value = [{
      url: gift.imageUrl
    }]
  }
}

const handleDeleteGift = (giftId) => {
  ElMessageBox.confirm('确定要删除这个礼物吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await giftApi.deleteGift(giftId)
      if (res.code === 200) {
        ElMessage.success('删除成功')
        getGiftList()
      }
    } catch (error) {
      console.error('删除礼物失败:', error)
      ElMessage.error('删除失败')
    }
  }).catch(() => {
    // 取消删除
  })
}

const handleStatusChange = async (giftId, status) => {
  try {
    const res = await giftApi.updateGiftStatus(giftId, status)
    if (res.code === 200) {
      ElMessage.success(`${status === 'active' ? '上架' : '下架'}成功`)
      getGiftList()
    }
  } catch (error) {
    console.error('更新状态失败:', error)
    ElMessage.error('操作失败')
  }
}

const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
  getGiftList()
}

const handleCurrentChange = (page) => {
  currentPage.value = page
  getGiftList()
}

// 处理图片上传
const handleImageChange = (file) => {
  // 处理图片上传逻辑
  fileList.value = [file]
  // 上传图片到微信云托管对象存储
  // 获取文件对象，适配不同环境
  console.log('File object:', file); // 查看file对象结构
  const fileObj = file.raw || file.file || file
  // 检查是否是有效的文件对象
  if (fileObj && (fileObj instanceof File || fileObj instanceof Blob)) {
    uploadImage(fileObj)
  } else {
    console.error('无效的文件对象:', fileObj)
    ElMessage.error('无效的文件对象')
  }
}

// 上传图片到服务端中转
const uploadImage = (file) => {
  // 创建FormData对象
  const formData = new FormData();
  formData.append('file', file);
  
  // 显示上传中提示
  ElMessage({ type: 'info', message: '图片上传中...', duration: 0 });
  
  // 调用服务端上传接口
  fetch('/api/upload/image', {
    method: 'POST',
    body: formData
  })
  .then(response => response.json())
  .then(data => {
    // 关闭上传中提示
    ElMessage.closeAll();
    
    if (data.code === 200) {
      console.log('上传成功，URL:', data.data.url);
      // 保存图片URL到表单
      giftForm.value.image = data.data.url;
      // 更新文件列表中的图片URL
      if (fileList.value.length > 0) {
        fileList.value[0].url = data.data.url;
      }
      ElMessage.success('图片上传成功');
    } else {
      console.error('上传失败:', data.msg);
      ElMessage.error(`图片上传失败: ${data.msg}`);
    }
  })
  .catch(error => {
    // 关闭上传中提示
    ElMessage.closeAll();
    
    console.error('上传失败:', error);
    ElMessage.error('网络错误，图片上传失败');
  });
}

// 处理表单提交
const handleSubmit = async () => {
  if (!giftFormRef.value) return
  
  await giftFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        // 检查图片是否已经上传
        if (fileList.value.length > 0 && !giftForm.value.image) {
          ElMessage.warning('图片正在上传，请稍后再提交')
          return
        }
        
        const res = await giftApi.createGift(giftForm.value)
        if (res.code === 200) {
          ElMessage.success('新增礼物成功')
          dialogVisible.value = false
          getGiftList()
        } else {
          ElMessage.error(res.message || '新增礼物失败')
        }
      } catch (error) {
        console.error('新增礼物失败:', error)
        ElMessage.error('新增礼物失败')
      }
    }
  })
}

// 处理编辑表单提交
const handleEditSubmit = async () => {
  if (!giftFormRef.value) return
  
  await giftFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        // 检查图片是否已经上传
        if (fileList.value.length > 0 && !giftForm.value.image) {
          ElMessage.warning('图片正在上传，请稍后再提交')
          return
        }
        
        const res = await giftApi.updateGift(giftForm.value.id, giftForm.value)
        if (res.code === 200) {
          ElMessage.success('编辑礼物成功')
          editDialogVisible.value = false
          getGiftList()
        } else {
          ElMessage.error(res.message || '编辑礼物失败')
        }
      } catch (error) {
        console.error('编辑礼物失败:', error)
        ElMessage.error('编辑礼物失败')
      }
    }
  })
}

// 处理上传成功
const handleUploadSuccess = (response, file, fileList) => {
  if (response.code === 200) {
    console.log('上传成功，URL:', response.data.url);
    // 保存图片URL到表单
    giftForm.value.image = response.data.url;
    // 更新文件列表
    fileList.value = fileList;
    ElMessage.success('图片上传成功');
  } else {
    console.error('上传失败:', response.msg);
    ElMessage.error(`图片上传失败: ${response.msg}`);
  }
}

// 处理上传失败
const handleUploadError = (error, file, fileList) => {
  console.error('上传失败:', error);
  ElMessage.error('网络错误，图片上传失败');
}

onMounted(() => {
  getGiftList()
})
</script>

<style scoped>
.gift-list-container {
  width: 100%;
  height: 100vh;
  padding: 20px;
  box-sizing: border-box;
  overflow: hidden;
}

.gift-list-card {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.table-wrap {
  flex: 1;
  padding: 20px;
  height: calc(100vh - 290px);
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