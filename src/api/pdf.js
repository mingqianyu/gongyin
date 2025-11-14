import request from '@/utils/request'

/**
 * 获取PDF文件流
 * @param {Object} params - 请求参数
 * @param {string} params.fileId - 文件ID
 * @param {string} params.fileName - 文件名
 * @returns {Promise} 返回PDF文件流
 */
export function getPdfStream(params) {
  return request({
    url: '/api/pdf/stream',
    method: 'post',
    data: params,
    responseType: 'blob' // 重要：设置响应类型为blob以处理二进制数据
  })
}

/**
 * 获取PDF文件信息
 * @param {Object} params - 请求参数
 * @returns {Promise} 返回PDF文件信息
 */
export function getPdfInfo(params) {
  return request({
    url: '/api/pdf/info',
    method: 'post',
    data: params
  })
}
