import request from '@/utils/request'

/**
 * 获取争议诉讼列表
 * @param {Object} params 查询参数
 * @param {string} params.withholdingAgent 扣缴义务人
 * @param {string} params.appealMatter 申诉事项
 * @param {string} params.appealYear 申诉年份
 * @param {number} params.page 页码
 * @param {number} params.pageSize 每页条数
 * @param {string} params.sortProp 排序字段
 * @param {string} params.sortOrder 排序方式
 * @returns {Promise}
 */
export function getDisputeList(params) {
  return request({
    url: '/api/dispute/list',
    method: 'get',
    params
  })
}

/**
 * 获取争议诉讼详情
 * @param {string|number} id 争议诉讼ID
 * @returns {Promise}
 */
export function getDisputeDetail(id) {
  return request({
    url: `/api/dispute/detail/${id}`,
    method: 'get'
  })
}

/**
 * 拉取税局信息
 * @param {Object} data 拉取参数
 * @param {string} data.withholdingAgent 扣缴义务人
 * @param {string} data.taxBureauCode 税局代码
 * @param {string} data.deptCode 部门代码
 * @returns {Promise}
 */
export function pullTaxBureauInfo(data) {
  return request({
    url: '/api/dispute/pull-tax-info',
    method: 'post',
    data
  })
}

/**
 * 发起申诉争议处理
 * @param {Object} data 发起参数
 * @param {Array} data.disputeIds 争议诉讼ID列表
 * @returns {Promise}
 */
export function initiateDisputeProcess(data) {
  return request({
    url: '/api/dispute/initiate-process',
    method: 'post',
    data
  })
}

/**
 * 处理争议诉讼
 * @param {string|number} id 争议诉讼ID
 * @param {Object} data 处理数据
 * @param {string} data.selfCheckResult 自查处理结果（任职受雇信息异议必填）
 * @param {string} data.feedbackPersonName 反馈人姓名
 * @param {string} data.feedbackPersonPhone 反馈人联系电话
 * @param {string} data.feedbackDate 反馈日期
 * @param {string} data.feedbackNote 反馈说明
 * @param {Array} data.evidenceFiles 证明材料文件列表
 * @param {Array} data.appealDetails 申诉明细列表（收入信息异议必填）
 * @returns {Promise}
 */
export function processDispute(id, data) {
  return request({
    url: `/api/dispute/process/${id}`,
    method: 'post',
    data
  })
}

/**
 * 获取申诉明细列表（收入信息异议）
 * @param {string|number} disputeId 争议诉讼ID
 * @returns {Promise}
 */
export function getAppealDetailList(disputeId) {
  return request({
    url: `/api/dispute/appeal-detail/${disputeId}`,
    method: 'get'
  })
}

/**
 * 上传证明材料
 * @param {FormData} formData 文件数据
 * @returns {Promise}
 */
export function uploadEvidence(formData) {
  return request({
    url: '/api/dispute/upload-evidence',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 获取扣缴义务人列表
 * @returns {Promise}
 */
export function getWithholdingAgentList() {
  return request({
    url: '/api/dispute/withholding-agents',
    method: 'get'
  })
}

/**
 * 获取申诉事项字典
 * @returns {Promise}
 */
export function getAppealMatterDict() {
  return request({
    url: '/api/dispute/appeal-matter-dict',
    method: 'get'
  })
}

/**
 * 获取状态字典
 * @returns {Promise}
 */
export function getStatusDict() {
  return request({
    url: '/api/dispute/status-dict',
    method: 'get'
  })
}
