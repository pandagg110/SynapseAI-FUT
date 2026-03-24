<template>
  <div class="question-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>题目列表</span>
          <el-button type="primary" @click="addQuestion">
            <el-icon><Plus /></el-icon>
            新增题目
          </el-button>
        </div>
      </template>
      
      <!-- 筛选条件 -->
      <div class="filter-section">
        <el-form :inline="true" :model="filterForm">
          <el-form-item label="题目类型">
            <el-select v-model="filterForm.questionType" placeholder="请选择题目类型">
              <el-option label="单选题" value="single_choice" />
              <el-option label="判断题" value="true_false" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="filterForm.status" placeholder="请选择状态">
              <el-option label="启用" value="active" />
              <el-option label="停用" value="inactive" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="getQuestionList">查询</el-button>
            <el-button @click="resetFilter">重置</el-button>
          </el-form-item>
        </el-form>
      </div>
      
      <!-- 题目列表 -->
      <el-table v-loading="loading" :data="questionList" style="width: 100%">
        <el-table-column prop="question" label="题目摘要" min-width="300" />
        <el-table-column prop="question_type" label="题目类型" width="100">
          <template #default="scope">
            <span>{{ getQuestionTypeName(scope.row.question_type) }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="correct_rate" label="正确率" width="100">
          <template #default="scope">
            <span>{{ (scope.row.correct_rate || 0) * 100 }}%</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'">
              {{ scope.row.status === 'active' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updated_at" label="更新时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.updated_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="scope">
            <el-button size="small" @click="editQuestion(scope.row)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button size="small" :type="scope.row.status === 'active' ? 'warning' : 'success'" @click="toggleStatus(scope.row)">
              {{ scope.row.status === 'active' ? '停用' : '启用' }}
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
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, ElUpload } from 'element-plus'
import { Plus, Edit, Upload, Download } from '@element-plus/icons-vue'
import { getQuestions, toggleQuestionStatus, deleteQuestion } from '@/api/questionBank/questionList'
import dayjs from 'dayjs'

const router = useRouter()
const loading = ref(false)
const questionList = ref([])
const filterForm = ref({
  questionType: '',
  status: ''
})
const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

// 获取题目列表
const getQuestionList = async () => {
  loading.value = true
  try {
    const response = await getQuestions({
      page: pagination.value.currentPage,
      pageSize: pagination.value.pageSize,
      questionType: filterForm.value.questionType,
      status: filterForm.value.status
    })
    questionList.value = response.data.questions
    pagination.value.total = response.data.total
  } catch (error) {
    ElMessage.error('获取题目列表失败')
  } finally {
    loading.value = false
  }
}

// 新增题目
const addQuestion = () => {
  router.push('/questionBankManage/questionForm')
}

// 编辑题目
const editQuestion = (row) => {
  router.push(`/questionBankManage/questionForm?id=${row.id}`)
}

// 切换题目状态
const toggleStatus = async (row) => {
  try {
    await toggleQuestionStatus(row.id, row.status === 'active' ? 'inactive' : 'active')
    ElMessage.success('操作成功')
    getQuestionList()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 重置筛选
const resetFilter = () => {
  filterForm.value = {
    questionType: '',
    status: ''
  }
  getQuestionList()
}

// 分页处理
const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  getQuestionList()
}

const handleCurrentChange = (current) => {
  pagination.value.currentPage = current
  getQuestionList()
}

// 获取题目类型名称
const getQuestionTypeName = (type) => {
  const typeMap = {
    single_choice: '单选题',
    true_false: '判断题'
  }
  return typeMap[type] || type
}

// 获取难度等级名称
const getDifficultyName = (difficulty) => {
  const difficultyMap = {
    easy: '简单',
    medium: '中等',
    hard: '困难'
  }
  return difficultyMap[difficulty] || difficulty
}

// 获取难度等级对应的标签类型
const getDifficultyType = (difficulty) => {
  const typeMap = {
    easy: 'success',
    medium: 'warning',
    hard: 'danger'
  }
  return typeMap[difficulty] || 'info'
}

// 格式化时间
const formatTime = (timeString) => {
  if (!timeString) return '-'
  return dayjs(timeString).format('YYYY-MM-DD HH:mm:ss')
}

// 初始化
onMounted(() => {
  getQuestionList()
})
</script>

<style scoped>
.question-list {
  width: 100%;
  height: calc(100vh - 50px);
  padding: 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.el-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.el-card__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.el-table {
  flex: 1;
  overflow: auto;
  max-height: calc(100vh - 300px);
}

/* 滚动条样式 */
:deep(.el-table__body-wrapper) {
  overflow-y: auto;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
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

.filter-section {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f9fafb;
  border-radius: 8px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
