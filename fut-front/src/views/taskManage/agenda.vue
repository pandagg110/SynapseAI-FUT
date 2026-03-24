<template>
  <div class="agenda">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>大会议程配置</span>
          <el-button type="primary" @click="saveAgenda">
            <el-icon><Check /></el-icon>
            保存配置
          </el-button>
        </div>
      </template>
      
      <el-form :model="form" label-width="150px">
        <!-- 第一天议程 -->
        <el-form-item label="第一天（2026年4月8日）">
          <el-upload
            class="upload-demo"
            action=""
            :auto-upload="false"
            :on-change="handleFirstDayImageUpload"
            :file-list="firstDayFileList"
            list-type="picture"
          >
            <el-button type="primary">
              <el-icon><Upload /></el-icon>
              选择图片
            </el-button>
            <template #tip>
              <div class="el-upload__tip">
                请上传第一天的议程图片，支持jpg、jpeg、png、gif、webp格式，大小不超过10MB
              </div>
            </template>
          </el-upload>
        </el-form-item>
        
        <!-- 第二天议程 -->
        <el-form-item label="第二天（2026年4月9日）">
          <el-upload
            class="upload-demo"
            action=""
            :auto-upload="false"
            :on-change="handleSecondDayImageUpload"
            :file-list="secondDayFileList"
            list-type="picture"
          >
            <el-button type="primary">
              <el-icon><Upload /></el-icon>
              选择图片
            </el-button>
            <template #tip>
              <div class="el-upload__tip">
                请上传第二天的议程图片，支持jpg、jpeg、png、gif、webp格式，大小不超过10MB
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
import { getAgenda, saveAgenda as saveAgendaApi } from '@/api/task/agenda'

const form = ref({
  first_day_image: '',
  second_day_image: ''
})

const firstDayFileList = ref([])
const secondDayFileList = ref([])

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

// 处理第一天议程图片上传
const handleFirstDayImageUpload = async (file) => {
  try {
    const formData = new FormData()
    formData.append('file', file.raw)

    const response = await uploadFile(formData)
    // 保存文件ID到表单
    form.value.first_day_image = response.data.url
    // 获取下载链接用于展示
    const downloadUrl = await getFileDownloadUrl(response.data.url)
    firstDayFileList.value = [{ url: downloadUrl }]
    ElMessage.success('图片上传成功')
  } catch (error) {
    ElMessage.error('图片上传失败')
  }
}

// 处理第二天议程图片上传
const handleSecondDayImageUpload = async (file) => {
  try {
    const formData = new FormData()
    formData.append('file', file.raw)

    const response = await uploadFile(formData)
    // 保存文件ID到表单
    form.value.second_day_image = response.data.url
    // 获取下载链接用于展示
    const downloadUrl = await getFileDownloadUrl(response.data.url)
    secondDayFileList.value = [{ url: downloadUrl }]
    ElMessage.success('图片上传成功')
  } catch (error) {
    ElMessage.error('图片上传失败')
  }
}

// 保存议程配置
const saveAgenda = async () => {
  try {
    await saveAgendaApi(form.value)
    ElMessage.success('保存成功')
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

// 获取议程配置
const getAgendaConfig = async () => {
  try {
    const response = await getAgenda()
    if (response.data.agenda) {
      form.value = response.data.agenda
      if (form.value.first_day_image) {
        const firstDayUrl = await getFileDownloadUrl(form.value.first_day_image)
        if (firstDayUrl) {
          firstDayFileList.value = [{ url: firstDayUrl }]
        }
      }
      if (form.value.second_day_image) {
        const secondDayUrl = await getFileDownloadUrl(form.value.second_day_image)
        if (secondDayUrl) {
          secondDayFileList.value = [{ url: secondDayUrl }]
        }
      }
    }
  } catch (error) {
    console.error('获取议程配置失败:', error)
  }
}

// 初始化
onMounted(() => {
  getAgendaConfig()
})
</script>

<style scoped>
.agenda {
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