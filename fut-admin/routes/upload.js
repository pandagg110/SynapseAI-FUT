const Router = require('@koa/router');
const multer = require('@koa/multer');
const axios = require('axios');
const FormData = require('form-data');
require('dotenv').config();

const router = new Router({ prefix: '/api/upload' });

// 2. 配置multer接收图片（临时存在内存）
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 限制10MB
  fileFilter: (req, file, cb) => {
    // 检查文件类型
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('只允许上传图片文件'), false);
    }
  }
});

// 获取微信云托管访问令牌
async function getAccessToken() {
  try {
    const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${process.env.APP_ID}&secret=${process.env.APP_SECRET}`;
    const response = await axios.get(url);
    return response.data.access_token;
  } catch (error) {
    console.error('获取访问令牌失败:', error);
    throw error;
  }
}

// 获取文件上传链接
async function getUploadUrl(env, path) {
  try {
    const accessToken = await getAccessToken();
    const url = `https://api.weixin.qq.com/tcb/uploadfile?access_token=${accessToken}`;
    const response = await axios.post(url, {
      env,
      path
    });
    return response.data;
  } catch (error) {
    console.error('获取上传链接失败:', error);
    throw error;
  }
}

// 上传文件到COS
async function uploadFileToCOS(uploadUrl, token, authorization, cosFileId, filePath, fileBuffer, fileType) {
  try {
    const formData = new FormData();
    formData.append('key', filePath);
    formData.append('Signature', authorization);
    formData.append('x-cos-security-token', token);
    formData.append('x-cos-meta-fileid', cosFileId);
    formData.append('file', fileBuffer, {
      filename: filePath.split('/').pop(),
      contentType: fileType
    });
    
    const response = await axios.post(uploadUrl, formData, {
      headers: {
        ...formData.getHeaders()
      }
    });
    return response.data;
  } catch (error) {
    console.error('上传文件到COS失败:', error);
    throw error;
  }
}

// 3. 上传接口（H5调用这个接口传图片）
router.post('/image', upload.single('file'), async (ctx) => {
  try {
    console.log('上传图片:', ctx.file);
    // 查看上传的文件对象结构
    if (!ctx.file) {
      return ctx.body = {
        code: 400,
        msg: '请选择图片'
      };
    }

    // 验证环境变量
    if (!process.env.WECHAT_CLOUD_ENV_ID) {
      throw new Error('缺少微信云托管环境ID');
    }

    // 自定义存储路径（避免重名）
    const fileName = `gift/${Date.now()}-${Math.random().toString(36).substr(2, 8)}.${ctx.file.originalname.split('.').pop()}`;
    
    // 获取上传链接
    const uploadInfo = await getUploadUrl(process.env.WECHAT_CLOUD_ENV_ID, fileName);
    
    if (uploadInfo.errcode !== 0) {
      throw new Error(uploadInfo.errmsg || '获取上传链接失败');
    }
    
    // 上传文件到COS
    await uploadFileToCOS(
      uploadInfo.url,
      uploadInfo.token,
      uploadInfo.authorization,
      uploadInfo.cos_file_id,
      fileName,
      ctx.file.buffer,
      ctx.file.mimetype
    );

    // 根据官方文档，使用file_id生成可访问的URL
    ctx.body = {
      code: 200,
      msg: '上传成功',
      data: {
        fileKey: fileName, // 对应存储的Key，用于删除
        file_id: uploadInfo.file_id, // 文件ID
        url: uploadInfo.file_id // 直接使用file_id，前端可通过wx.cloud.getTempFileURL获取临时URL
      }
    };
  } catch (err) {
    console.error('上传失败：', err);
    ctx.body = {
      code: 500,
      msg: '上传失败',
      error: err.message
    };
  }
});

// 4. 获取文件下载链接接口
router.post('/image/download', async (ctx) => {
  try {
    const { file_id, max_age = 7200 } = ctx.request.body;
    if (!file_id) {
      return ctx.body = {
        code: 400,
        msg: '缺少file_id'
      };
    }

    // 验证环境变量
    if (!process.env.WECHAT_CLOUD_ENV_ID) {
      throw new Error('缺少微信云托管环境ID');
    }

    // 使用微信云托管的获取文件下载链接接口
    const accessToken = await getAccessToken();
    const url = `https://api.weixin.qq.com/tcb/batchdownloadfile?access_token=${accessToken}`;
    const response = await axios.post(url, {
      env: process.env.WECHAT_CLOUD_ENV_ID,
      file_list: [{
        fileid: file_id,
        max_age: max_age
      }]
    });
    
    if (response.data.errcode !== 0) {
      throw new Error(response.data.errmsg || '获取文件下载链接失败');
    }
    
    const fileInfo = response.data.file_list[0];
    if (fileInfo.status !== 0) {
      throw new Error(fileInfo.errmsg || '获取文件下载链接失败');
    }
    
    ctx.body = {
      code: 200,
      msg: '获取文件下载链接成功',
      data: {
        file_id: file_id,
        download_url: fileInfo.download_url
      }
    };
  } catch (err) {
    console.error('获取文件下载链接失败：', err);
    ctx.body = {
      code: 500,
      msg: '获取文件下载链接失败',
      error: err.message
    };
  }
});

// 5. 删除图片接口
router.post('/image/delete', async (ctx) => {
  try {
    const { file_id } = ctx.request.body;
    if (!file_id) {
      return ctx.body = {
        code: 400,
        msg: '缺少file_id'
      };
    }

    // 验证环境变量
    if (!process.env.WECHAT_CLOUD_ENV_ID) {
      throw new Error('缺少微信云托管环境ID');
    }

    // 使用微信云托管的删除文件接口
    const accessToken = await getAccessToken();
    const url = `https://api.weixin.qq.com/tcb/deletefile?access_token=${accessToken}`;
    const response = await axios.post(url, {
      env: process.env.WECHAT_CLOUD_ENV_ID,
      file_list: [file_id]
    });
    
    if (response.data.errcode !== 0) {
      throw new Error(response.data.errmsg || '删除文件失败');
    }
    
    ctx.body = {
      code: 200,
      msg: '删除成功'
    };
  } catch (err) {
    console.error('删除失败：', err);
    ctx.body = {
      code: 500,
      msg: '删除失败',
      error: err.message
    };
  }
});

module.exports = router.routes();