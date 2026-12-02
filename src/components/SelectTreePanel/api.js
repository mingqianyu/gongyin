import request from '@/utils/request'
import mockTreeData5000 from './mock5000.json'

const baseUrl = process.env.VUE_APP_BASE_API

/**
 * 默认数据源接口
 * 当组件未传 fetchApi 时，调用此函数获取树数据
 *
 * 当前实现：返回 mock 数据（5000 节点）
 * 后续切换：取消下方 mock 注释，改为调用真实接口
 *
 * @param {Object} params 查询参数
 * @returns {Promise<TreeNode[]>}
 */
export function getDefaultTreeList(params = {}) {
  // ===== 真实接口（后续启用，请取消下方注释并删除 mock 部分）=====
  // return request({
  //   url: baseUrl + '/api/hrcloud/select-tree/getList',
  //   method: 'get',
  //   params
  // }).then(res => {
  //   if (res.data.code === 0) return res.data.data || []
  //   return []
  // })

  // ===== 模拟数据（开发阶段使用）=====
  return new Promise(resolve => {
    setTimeout(() => {
      resolve(JSON.parse(JSON.stringify(mockTreeData5000)))
    }, 100)
  })
}
