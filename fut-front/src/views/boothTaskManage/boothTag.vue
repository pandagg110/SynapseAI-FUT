<template>
  <div class="booth-tag">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>标签管理</span>
          <el-button type="primary" @click="handleAdd">新增标签</el-button>
        </div>
      </template>
      
      <!-- 标签列表 -->
      <el-table :data="tagList" style="width: 100%">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="标签名称" />
        <el-table-column prop="created_at" label="创建时间" width="200">
          <template #default="scope">
            {{ formatTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="scope">
            <el-button size="small" type="primary" @click="handleEdit(scope.row)" style="margin-right: 5px;">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 新增/编辑弹窗 -->
      <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="400px"
      >
        <el-form :model="form" label-width="80px">
          <el-form-item label="标签名称" required>
            <el-input v-model="form.name" placeholder="请输入标签名称" />
          </el-form-item>
        </el-form>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="dialogVisible = false">取消</el-button>
            <el-button type="primary" @click="handleSubmit">确定</el-button>
          </span>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import boothTagApi from '@/api/booth/boothTag';

// 标签列表
const tagList = ref([]);

// 弹窗
const dialogVisible = ref(false);
const dialogTitle = ref('新增标签');
const form = ref({
  id: '',
  name: ''
});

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

// 新增标签
const handleAdd = () => {
  dialogTitle.value = '新增标签';
  form.value = {
    id: '',
    name: ''
  };
  dialogVisible.value = true;
};

// 编辑标签
const handleEdit = (row) => {
  dialogTitle.value = '编辑标签';
  form.value = {
    id: row.id,
    name: row.name
  };
  dialogVisible.value = true;
};

// 删除标签
const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该标签吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const response = await boothTagApi.deleteTag(row.id);
      if (response.code === 200) {
        ElMessage.success('删除成功');
        getTagList();
      } else {
        ElMessage.error(response.message || '删除失败');
      }
    } catch (error) {
      ElMessage.error('删除失败');
      console.error('删除标签失败:', error);
    }
  }).catch(() => {});
};

// 提交表单
const handleSubmit = async () => {
  if (!form.value.name) {
    ElMessage.warning('请输入标签名称');
    return;
  }
  
  try {
    let response;
    if (form.value.id) {
      // 更新标签
      response = await boothTagApi.updateTag(form.value.id, {
        name: form.value.name
      });
    } else {
      // 新增标签
      response = await boothTagApi.createTag({
        name: form.value.name
      });
    }
    
    if (response.code === 200) {
      ElMessage.success(form.value.id ? '更新成功' : '创建成功');
      dialogVisible.value = false;
      getTagList();
    } else {
      ElMessage.error(response.message || '操作失败');
    }
  } catch (error) {
    ElMessage.error('操作失败');
    console.error('操作标签失败:', error);
  }
};

// 时间格式化
const formatTime = (timeString) => {
  if (!timeString) return '-';
  const date = new Date(timeString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

// 初始化
onMounted(() => {
  getTagList();
});
</script>

<style scoped>
.booth-tag {
  width: 100%;
  padding: 20px;
  height: calc(100vh - 90px);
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

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.el-table {
  flex: 1;
  overflow: auto;
}
</style>