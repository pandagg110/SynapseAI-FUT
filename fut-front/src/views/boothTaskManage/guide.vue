<template>
  <div class="guide">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>参会指南配置</span>
          <el-button type="primary" @click="saveGuideConfig">
            <el-icon><Check /></el-icon>
            保存配置
          </el-button>
        </div>
      </template>
      
      <el-form :model="form" ref="formRef" label-width="150px">
        <el-form-item label="参会指南图片">
          <el-upload
            class="upload-demo"
            action=""
            :auto-upload="false"
            :on-change="handleImageUpload"
            :file-list="fileList"
            list-type="picture"
          >
            <el-button type="primary">
              <el-icon><Upload /></el-icon>
              选择图片
            </el-button>
            <template #tip>
              <div class="el-upload__tip">
                请上传参会指南图片
              </div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { uploadFile } from '@/api/common'
import { getGuide, saveGuide } from '@/api/boothTask/guide'

const baseUrl = import.meta.env.VITE_APP_BASE_API

const form = ref({
  guide_image: ''
})

const fileList = ref([])
const formRef = ref(null)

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

// 处理图片上传
const handleImageUpload = async (file) => {
  try {
    const formData = new FormData()
    formData.append('file', file.raw)

    const response = await uploadFile(formData)
    // 保存文件ID到表单
    form.value.guide_image = response.data.url
    // 获取下载链接用于展示
    const downloadUrl = await getFileDownloadUrl(response.data.url)
    fileList.value = [{ url: downloadUrl }]
    ElMessage.success('图片上传成功')
  } catch (error) {
    ElMessage.error('图片上传失败')
  }
}

// 保存参会指南配置
const saveGuideConfig = async () => {
  try {
    await saveGuide(form.value)
    ElMessage.success('保存成功')
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

// 获取参会指南配置
const getGuideConfig = async () => {
  try {
    const response = await getGuide()
    if (response.data.guide) {
      form.value = response.data.guide
      if (form.value.guide_image) {
        // 将文件ID转换为下载链接
        const downloadUrl = await getFileDownloadUrl(form.value.guide_image)
        fileList.value = [{ url: downloadUrl }]
      }
    }
  } catch (error) {
    console.error('获取参会指南配置失败:', error)
  }
}

// 初始化
onMounted(() => {
  getGuideConfig()
})
</script>

<style scoped>
.guide {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.upload-demo {
  width: 100%;
}
</style>