<template>
  <div class="seat-manage">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>座位管理</span>
        </div>
      </template>
      
      <!-- 日期选择 -->
      <div class="date-selector">
        <el-radio-group v-model="selectedDate" @change="handleDateChange">
          <el-radio-button value="2026-04-08">4月8日</el-radio-button>
          <el-radio-button value="2026-04-09">4月9日</el-radio-button>
        </el-radio-group>

        <div class="header-actions">
          <el-input
            v-model="searchSeatNumber"
            placeholder="请输入座位号"
            clearable
            style="width: 150px; margin-right: 10px;"
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          />
          <el-select
            v-model="searchStatus"
            placeholder="选择状态"
            clearable
            style="width: 120px; margin-right: 10px;"
            @change="handleSearch"
          >
            <el-option label="可用" value="available" />
            <el-option label="已售" value="sold" />
            <el-option label="预留" value="reserved" />
            <el-option label="已赠票" value="gift" />
            <el-option label="已核销" value="checked" />
          </el-select>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <!-- <el-select v-model="selectedSeatType" placeholder="选择座位类型" style="width: 120px; margin-right: 10px;">
            <el-option
              v-for="item in seatTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <el-upload
            class="import-btn"
            :action="uploadUrl"
            :headers="uploadHeaders"
            :data="uploadData"
            :show-file-list="false"
            :on-success="handleImportSuccess"
            :on-error="handleImportError"
            accept=".csv,.xlsx,.xls"
          >
            <el-button type="primary">座位导入</el-button>
          </el-upload> -->
        </div>
      </div>
      
      <!-- 统计信息 -->
      <div class="statistics">
        <el-row :gutter="20">
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-value">{{ statistics.total }}</div>
              <div class="stat-label">总座位数</div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-value">{{ statistics.available }}</div>
              <div class="stat-label">可用</div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-value">{{ statistics.sold }}</div>
              <div class="stat-label">已售</div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-value">{{ statistics.reserved }}</div>
              <div class="stat-label">预留</div>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="20" style="margin-top: 10px;">
          <el-col :span="6">
            <div class="stat-item stat-type">
              <span>普通票:</span>
              <span class="value">{{ statistics.count_by_seat_type?.normal || 0 }}</span>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item stat-type">
              <span>媒体票:</span>
              <span class="value">{{ statistics.count_by_seat_type?.media || 0 }}</span>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item stat-type">
              <span>友情票:</span>
              <span class="value">{{ statistics.count_by_seat_type?.gift || 0 }}</span>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item stat-type">
              <span>机动票:</span>
              <span class="value">{{ statistics.count_by_seat_type?.mobile || 0 }}</span>
            </div>
          </el-col>
        </el-row>
      </div>
      
      <!-- 座位表格 -->
      <el-table class="seat-table" :data="seatList">
        <el-table-column prop="seat_number" label="座位号" />
        <el-table-column prop="seat_type" label="座位类型" width="120">
          <template #default="scope">
            <el-tag :type="getSeatTypeTag(scope.row.seat_type)">
              {{ getSeatTypeText(scope.row.seat_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="ticket_type" label="票种类型" width="150">
          <template #default="scope">
            <el-tag :type="getTicketTypeTag(scope.row.ticket_type)">
              {{ getTicketTypeText(scope.row.ticket_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusTag(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="scope">
            <el-button size="small" type="primary" @click="handleEdit(scope.row)" style="margin-right: 5px;">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.current"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[20, 50, 100, 200]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
      
      <!-- 编辑弹窗 -->
      <el-dialog
        v-model="dialogVisible"
        title="编辑座位类型"
        width="400px"
      >
        <el-form :model="editForm" label-width="80px">
          <el-form-item label="座位号">
            <el-input v-model="editForm.seat_number" disabled />
          </el-form-item>
          <el-form-item label="座位类型">
            <el-select v-model="editForm.seat_type" placeholder="请选择座位类型">
              <el-option
                v-for="item in seatTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="dialogVisible = false">取消</el-button>
            <el-button type="primary" @click="handleUpdate">确定</el-button>
          </span>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import seatApi from '@/api/ticket/seatManage';
import { getToken } from '@/utils/auth';

// 日期选项
const dateOptions = [
  { label: '4月8日', value: '2026-04-08' },
  { label: '4月9日', value: '2026-04-09' }
];

// 选中的日期
const selectedDate = ref('2026-04-08');

// 座位列表
const seatList = ref([]);

// 分页信息
const pagination = reactive({
  current: 1,
  pageSize: 50,
  total: 0
});

// 统计数据
const statistics = ref({
  total: 0,
  available: 0,
  sold: 0,
  reserved: 0,
  sold_by_type: {
    single_day: 0,
    two_day: 0,
    gift: 0
  },
  count_by_seat_type: {
    normal: 0,
    media: 0,
    gift: 0,
    mobile: 0
  }
});

// 上传URL和 headers
const uploadUrl = computed(() => {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
  return `${baseUrl}/api/admin/seat/import`;
});

const uploadHeaders = computed(() => ({
  Authorization: `Bearer ${getToken()}`
}));

// 座位类型选项
const seatTypeOptions = [
  { label: '普通票', value: 'normal' },
  { label: '媒体票', value: 'media' },
  { label: '友情票', value: 'gift' },
  { label: '机动票', value: 'mobile' }
];

// 选中的座位类型
const selectedSeatType = ref('normal');

// 搜索条件
const searchSeatNumber = ref('');
const searchStatus = ref('');

// 编辑弹窗
const dialogVisible = ref(false);
const editForm = reactive({
  id: '',
  seat_number: '',
  seat_type: ''
});

// 搜索处理
const handleSearch = () => {
  pagination.current = 1;
  getSeatList();
};

const uploadData = computed(() => ({
  event_date: selectedDate.value,
  seat_type: selectedSeatType.value
}));

// 获取座位列表
const getSeatList = async () => {
  try {
    const params = {
      event_date: selectedDate.value,
      page: pagination.current,
      pageSize: pagination.pageSize,
      seat_number: searchSeatNumber.value || undefined,
      status: searchStatus.value || undefined
    };

    const response = await seatApi.getSeatList(params);
    if (response.code === 200) {
      seatList.value = response.data.seats;
      pagination.total = response.data.total;
    } else {
      ElMessage.error(response.message || '获取座位列表失败');
    }
  } catch (error) {
    ElMessage.error('获取座位列表失败');
    console.error('获取座位列表失败:', error);
  }
};

// 获取统计数据
const getStatistics = async () => {
  try {
    const response = await seatApi.getStatistics({ event_date: selectedDate.value });
    if (response.code === 200) {
      statistics.value = response.data;
    }
  } catch (error) {
    console.error('获取统计数据失败:', error);
  }
};

// 日期切换
const handleDateChange = () => {
  pagination.current = 1;
  searchSeatNumber.value = '';
  searchStatus.value = '';
  getSeatList();
  getStatistics();
};

// 分页处理
const handleSizeChange = (size) => {
  pagination.pageSize = size;
  getSeatList();
};

const handleCurrentChange = (current) => {
  pagination.current = current;
  getSeatList();
};

// 删除座位
const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该座位吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const response = await seatApi.deleteSeat(row.id);
      if (response.code === 200) {
        ElMessage.success('删除成功');
        getSeatList();
        getStatistics();
      } else {
        ElMessage.error(response.message || '删除失败');
      }
    } catch (error) {
      ElMessage.error('删除失败');
    }
  }).catch(() => {});
};

// 编辑座位
const handleEdit = (row) => {
  editForm.id = row.id;
  editForm.seat_number = row.seat_number;
  editForm.seat_type = row.seat_type;
  dialogVisible.value = true;
};

// 更新座位
const handleUpdate = async () => {
  try {
    const response = await seatApi.updateSeat(editForm.id, {
      seat_type: editForm.seat_type
    });
    if (response.code === 200) {
      ElMessage.success('更新成功');
      dialogVisible.value = false;
      getSeatList();
      getStatistics();
    } else {
      ElMessage.error(response.message || '更新失败');
    }
  } catch (error) {
    ElMessage.error('更新失败');
    console.error('更新座位失败:', error);
  }
};

// 导入成功
const handleImportSuccess = (response) => {
  if (response.code === 200) {
    ElMessage.success(`导入成功，共导入 ${response.data.count} 个座位`);
    getSeatList();
    getStatistics();
  } else {
    ElMessage.error(response.message || '导入失败');
  }
};

// 导入失败
const handleImportError = (error) => {
  ElMessage.error('导入失败，请检查文件格式');
  console.error('导入失败:', error);
};

// 座位类型映射
const getSeatTypeTag = (type) => {
  const tagMap = {
    normal: 'info',
    media: 'primary',
    gift: 'warning',
    mobile: 'danger'
  };
  return tagMap[type] || '';
};

const getSeatTypeText = (type) => {
  const textMap = {
    normal: '普通票',
    media: '媒体票',
    gift: '友情票',
    mobile: '机动票'
  };
  return textMap[type] || type;
};

// 票种类型映射
const getTicketTypeTag = (type) => {
  const tagMap = {
    single_day: 'primary',
    two_day: 'success',
    gift: 'warning'
  };
  return tagMap[type] || '';
};

const getTicketTypeText = (type) => {
  const textMap = {
    single_day: '单日票',
    two_day: '两日票',
    gift: '友情票'
  };
  return textMap[type] || type;
};

// 状态映射
const getStatusTag = (status) => {
  const tagMap = {
    available: 'success',
    sold: 'danger',
    reserved: 'warning',
    gift: 'info',
    checked: 'success'
  };
  return tagMap[status] || '';
};

const getStatusText = (status) => {
  const textMap = {
    available: '可用',
    sold: '已售',
    reserved: '预留',
    gift: '已赠票',
    checked: '已核销'
  };
  return textMap[status] || status;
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
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

// 初始化
onMounted(() => {
  getSeatList();
  getStatistics();
});
</script>

<style scoped>
.seat-manage {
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

.date-selector {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.import-btn {
  display: inline-block;
}

.statistics {
  background-color: #f5f7fa;
  padding: 15px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.seat-table {
 width: 100%;
 max-height: calc(100vh - 420px);
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 5px;
}

.stat-type {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 5px;
  font-size: 14px;
  color: #606266;
}

.stat-type .value {
  font-weight: bold;
  color: #409eff;
}

.el-table {
  flex: 1;
  overflow: auto;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
