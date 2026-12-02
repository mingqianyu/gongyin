/**
 * SelectTreePanel 演示数据
 * - 5 个部门 + 20 名员工，覆盖「已排班/未排班」「时薪/月薪」组合
 * - 字段命名与组件内部约定保持一致（直接喂给 fetchApi，无需再做映射）：
 *     jobNo            工号
 *     classManagerId   排班状态：'1' = 已排班；'' = 未排班（组件约定：有值=已排班）
 *     payStructure     计薪方式：'60010001' = 时薪；'60010002' = 月薪
 */
export const mockTreeData = [
  {
    copId: 'root_001', name: '总公司', id: 'root_001', superId: '', superIdAndUserId: 'root_001', type: 'org', orgFullName: '总公司', disabled: null, con: '',
    children: [
      {
        copId: 'dept_tech', name: '技术研发部', id: 'dept_tech', superId: 'root_001', superIdAndUserId: 'root_001dept_tech', type: 'org', orgFullName: '总公司>技术研发部', disabled: null, con: '',
        children: [
          { copId: 'p_001', name: '张三', id: 'p_001', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001', type: 'person', jobNo: 'EMP1001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_002', name: '李四', id: 'p_002', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_002', type: 'person', jobNo: 'EMP1002', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_003', name: '王五', id: 'p_003', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_003', type: 'person', jobNo: 'EMP1003', classManagerId: '', payStructure: '60010001' },
          { copId: 'p_004', name: '赵六', id: 'p_004', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_004', type: 'person', jobNo: 'EMP1004', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_005', name: '孙七', id: 'p_005', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_005', type: 'person', jobNo: 'EMP1005', classManagerId: '1', payStructure: '60010001' }
        ]
      },
      {
        copId: 'dept_product', name: '产品设计部', id: 'dept_product', superId: 'root_001', superIdAndUserId: 'root_001dept_product', type: 'org', orgFullName: '总公司>产品设计部', disabled: null, con: '',
        children: [
          { copId: 'p_006', name: '周八', id: 'p_006', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_006', type: 'person', jobNo: 'EMP2001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_007', name: '吴九', id: 'p_007', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_007', type: 'person', jobNo: 'EMP2002', classManagerId: '', payStructure: '60010001' },
          { copId: 'p_008', name: '郑十', id: 'p_008', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_008', type: 'person', jobNo: 'EMP2003', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_009', name: '陈一一', id: 'p_009', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_009', type: 'person', jobNo: 'EMP2004', classManagerId: '1', payStructure: '60010001' }
        ]
      },
      {
        copId: 'dept_market', name: '市场营销部', id: 'dept_market', superId: 'root_001', superIdAndUserId: 'root_001dept_market', type: 'org', orgFullName: '总公司>市场营销部', disabled: null, con: '',
        children: [
          { copId: 'p_010', name: '林二二', id: 'p_010', superId: 'dept_market', superIdAndUserId: 'root_001dept_marketp_010', type: 'person', jobNo: 'EMP3001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_011', name: '黄三三', id: 'p_011', superId: 'dept_market', superIdAndUserId: 'root_001dept_marketp_011', type: 'person', jobNo: 'EMP3002', classManagerId: '', payStructure: '60010001' },
          { copId: 'p_012', name: '刘四四', id: 'p_012', superId: 'dept_market', superIdAndUserId: 'root_001dept_marketp_012', type: 'person', jobNo: 'EMP3003', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_013', name: '杨五五', id: 'p_013', superId: 'dept_market', superIdAndUserId: 'root_001dept_marketp_013', type: 'person', jobNo: 'EMP3004', classManagerId: '1', payStructure: '60010001' }
        ]
      },
      {
        copId: 'dept_hr', name: '人力资源部', id: 'dept_hr', superId: 'root_001', superIdAndUserId: 'root_001dept_hr', type: 'org', orgFullName: '总公司>人力资源部', disabled: null, con: '',
        children: [
          { copId: 'p_014', name: '朱六六', id: 'p_014', superId: 'dept_hr', superIdAndUserId: 'root_001dept_hrp_014', type: 'person', jobNo: 'EMP4001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_015', name: '秦七七', id: 'p_015', superId: 'dept_hr', superIdAndUserId: 'root_001dept_hrp_015', type: 'person', jobNo: 'EMP4002', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_016', name: '许八八', id: 'p_016', superId: 'dept_hr', superIdAndUserId: 'root_001dept_hrp_016', type: 'person', jobNo: 'EMP4003', classManagerId: '', payStructure: '60010001' }
        ]
      },
      {
        copId: 'dept_finance', name: '财务部', id: 'dept_finance', superId: 'root_001', superIdAndUserId: 'root_001dept_finance', type: 'org', orgFullName: '总公司>财务部', disabled: null, con: '',
        children: [
          { copId: 'p_017', name: '何九九', id: 'p_017', superId: 'dept_finance', superIdAndUserId: 'root_001dept_financep_017', type: 'person', jobNo: 'EMP5001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_018', name: '吕零零', id: 'p_018', superId: 'dept_finance', superIdAndUserId: 'root_001dept_financep_018', type: 'person', jobNo: 'EMP5002', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_019', name: '施一一', id: 'p_019', superId: 'dept_finance', superIdAndUserId: 'root_001dept_financep_019', type: 'person', jobNo: 'EMP5003', classManagerId: '', payStructure: '60010001' },
          { copId: 'p_020', name: '张二二', id: 'p_020', superId: 'dept_finance', superIdAndUserId: 'root_001dept_financep_020', type: 'person', jobNo: 'EMP5004', classManagerId: '1', payStructure: '60010002' }
        ]
      }
    ]
  }
]
