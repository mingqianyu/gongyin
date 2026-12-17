<template>
  <div class="demo-page">
    <div class="demo-container">
      <div class="header-area">
        <h1>SelectTreePanel 组件测试</h1>
        <el-button
          type="text"
          icon="el-icon-document"
          @click="goToDoc"
        >
          查看完整文档
        </el-button>
      </div>

      <!-- Tab 切换：SelectTreePanel 演示 / 人员部门混选演示 -->
      <el-tabs
        v-model="activeTab"
        type="card"
      >
        <!-- ===== Tab 1：SelectTreePanel 演示 ===== -->
        <el-tab-pane
          label="SelectTreePanel 演示"
          name="tree"
        >
          <!-- 分组案例：每组下若干卡片，点击「打开演示」用统一弹窗实例呈现 -->
          <div
            v-for="group in demoGroups"
            :key="group.title"
            class="demo-group"
          >
            <h2 class="group-title">{{ group.title }}</h2>
            <p
              v-if="group.desc"
              class="group-desc"
            >
              {{ group.desc }}
            </p>
            <div class="case-grid">
              <div
                v-for="item in group.cases"
                :key="item.title"
                class="case-card"
              >
                <div class="case-head">
                  <span class="case-title">{{ item.title }}</span>
                  <el-button
                    type="primary"
                    size="mini"
                    @click="openDemo(item)"
                  >
                    打开演示
                  </el-button>
                </div>
                <p class="case-desc">{{ item.desc }}</p>
                <pre class="case-code">{{ item.code }}</pre>
              </div>
            </div>
          </div>

          <!-- 嵌入式模式：useDialog=false，直接内联渲染 -->
          <div class="demo-group">
            <h2 class="group-title">五、嵌入式模式（useDialog = false）</h2>
            <p class="group-desc">
              不使用弹窗外壳，直接内联渲染；本例开启右侧筛选框 + 左侧仅「名称 / 人员类型」。当前已选
              <em class="embed-count">{{ embedCount }}</em> 人。
            </p>
            <div class="embed-box">
              <SelectTreePanel
                :use-dialog="false"
                select-type="person"
                filter-layout="name, personType"
                right-filter
                @change="handleEmbedChange"
              />
            </div>
          </div>

          <!-- 最近一次保存结果 -->
          <div
            v-if="result.length > 0"
            class="result-area"
          >
            <h3>最近一次保存结果（{{ result.length }} 项）：</h3>
            <el-table
              :data="result"
              border
              size="small"
              max-height="300"
              style="width: 100%"
            >
              <el-table-column prop="id" label="ID" width="120" />
              <el-table-column prop="name" label="名称" width="100" />
              <el-table-column prop="type" label="类型" width="80" />
              <el-table-column label="人员类型" width="100" :formatter="formatPerType" />
              <el-table-column prop="jobNo" label="工号" width="120" />
              <el-table-column prop="superId" label="所属组织" />
            </el-table>
          </div>

          <!-- 统一弹窗实例：由 openDemo 注入配置，openKey 变化强制重建以应用新 props -->
          <SelectTreePanel
            v-if="dialogConfig"
            :key="openKey"
            v-bind="dialogConfig"
            :visible.sync="dialogVisible"
            @confirm="handleConfirm"
          />
        </el-tab-pane>

        <!-- ===== Tab 2：PersonOrgSelect 人员/部门混选 ===== -->
        <el-tab-pane
          label="人员/部门混选"
          name="personOrg"
        >
          <div class="demo-group">
            <h2 class="group-title">PersonOrgSelect 人员/部门混选组件</h2>
            <p class="group-desc">
              弹窗内切换「选择人员 / 选择部门」，确定后返回部门 + 人员合并数组；编辑模式传入合并数组自动拆分复现。
            </p>
            <div class="case-grid">
              <div class="case-card">
                <div class="case-head">
                  <span class="case-title">新增选择</span>
                  <el-button
                    type="primary"
                    size="mini"
                    @click="openPersonOrg(false)"
                  >
                    打开演示
                  </el-button>
                </div>
                <p class="case-desc">空白打开，默认「选择部门」，可切换到「选择人员」。</p>
                <pre class="case-code">:visible.sync="visible"</pre>
              </div>
              <div class="case-card">
                <div class="case-head">
                  <span class="case-title">编辑选择（含预填）</span>
                  <el-button
                    type="primary"
                    size="mini"
                    @click="openPersonOrg(true)"
                  >
                    打开演示
                  </el-button>
                </div>
                <p class="case-desc">传入部门 + 人员合并数组，按 type 拆分并复现已勾选。</p>
                <pre class="case-code">:initial-data="mergedArray"</pre>
              </div>
            </div>
            <div
              v-if="personOrgResult.length > 0"
              class="person-org-result"
            >
              <span>已选部门（{{ personOrgOrgCount }}）：{{ personOrgOrgNames || '无' }}</span>
              <span>已选人员（{{ personOrgPersonCount }}）：{{ personOrgPersonNames || '无' }}</span>
            </div>
          </div>

          <!-- PersonOrgSelect 弹窗实例（变量控制显隐） -->
          <PersonOrgSelect
            :visible.sync="personOrgVisible"
            :initial-data="personOrgEditData"
            @confirm="handlePersonOrgConfirm"
          />
        </el-tab-pane>

        <!-- ===== Tab 3：PersonOrgFieldSelect 人员/部门/字段三选 ===== -->
        <el-tab-pane
          label="人员/部门/字段三选"
          name="personOrgField"
        >
          <div class="demo-group">
            <h2 class="group-title">PersonOrgFieldSelect 人员/部门/字段三选组件</h2>
            <p class="group-desc">
              弹窗内切换「直接选择人员 / 按部门选择人员 / 按字段选择人员」三 Tab；
              按字段选择时可动态增删字段行，确定后返回 { persons, orgs, fields }。
            </p>
            <div class="case-grid">
              <div class="case-card">
                <div class="case-head">
                  <span class="case-title">新增选择</span>
                  <el-button
                    type="primary"
                    size="mini"
                    @click="openFieldAdd"
                  >打开演示</el-button>
                </div>
                <p class="case-desc">空白打开，默认「直接选择人员」Tab。</p>
                <pre class="case-code">:visible.sync="visible"
:fetch-field-api="fn"</pre>
              </div>
              <div class="case-card">
                <div class="case-head">
                  <span class="case-title">编辑（含预填）</span>
                  <el-button
                    type="primary"
                    size="mini"
                    @click="openFieldEdit"
                  >打开演示</el-button>
                </div>
                <p class="case-desc">传入扁平数组（按 type 区分 person / org / fieldColumn），三 Tab 均自动复现已勾选。</p>
                <pre class="case-code">:initial-data="[{ type: 'person' }, { type: 'org' }, { type: 'fieldColumn' }]"</pre>
              </div>
            </div>
            <!-- 结果展示 -->
            <div
              v-if="fieldResult.persons.length || fieldResult.orgs.length || fieldResult.fields.length"
              class="person-org-result"
            >
              <span>已选部门（{{ fieldResult.orgs.length }}）：{{ fieldResult.orgs.map(i => i.name).join('、') || '无' }}</span>
              <span>已选人员（{{ fieldResult.persons.length }}）：{{ fieldResult.persons.map(i => i.name).join('、') || '无' }}</span>
              <span>已选字段（{{ fieldResult.fields.length }}）：
                <template v-if="fieldResult.fields.length === 0">无</template>
                <template v-else>
                  <span
                    v-for="(f, fi) in fieldResult.fields"
                    :key="fi"
                  >{{ f.label }} → {{ fieldOptionNames(f) }}<span v-if="fi < fieldResult.fields.length - 1">；</span></span>
                </template>
              </span>
            </div>
          </div>

          <PersonOrgFieldSelect
            :visible.sync="fieldDialogVisible"
            :initial-data="fieldEditData"
            :fetch-field-api="mockFetchFieldApi"
            :max-field-count="2"
            title="选择人员/部门"
            @confirm="handleFieldConfirm"
          />
        </el-tab-pane>
        <!-- ===== Tab 4：TableSelectFilter 表头单选筛选 ===== -->
        <el-tab-pane
          label="表头单选筛选"
          name="tableFilter"
        >
          <div class="demo-group">
            <h2 class="group-title">TableSelectFilter 表头单选筛选组件</h2>
            <p class="group-desc">
              表头标题后显示一个下拉箭头图标，点击图标弹出 el-select 单选下拉；选择后抛出 change，由页面调用初始化表格的方法。
            </p>
            <div class="table-filter-toolbar">
              <el-button size="mini" @click="resetTableFilters">重置筛选</el-button>
              <span class="table-filter-count">共 {{ tableDisplayData.length }} 条</span>
            </div>
            <el-table :data="tableDisplayData" border style="width: 100%">
              <el-table-column prop="date" label="日期" sortable width="200">
                <template slot="header">
                  <TableSelectFilter
                    label="日期"
                    v-model="tableFilters.date"
                    :options="tableDateOptions"
                    placeholder="选择日期"
                    @change="initTable"
                  />
                </template>
              </el-table-column>
              <el-table-column prop="name" label="姓名" width="160" />
              <el-table-column prop="address" label="地址" />
              <el-table-column prop="tag" label="标签" width="180">
                <template slot="header">
                  <TableSelectFilter
                    label="标签"
                    v-model="tableFilters.tag"
                    :options="tableTagOptions"
                    placeholder="选择标签"
                    @change="initTable"
                  />
                </template>
                <template slot-scope="scope">
                  <el-tag
                    :type="scope.row.tag === '家' ? 'primary' : 'success'"
                    disable-transitions
                  >{{ scope.row.tag }}</el-tag>
                </template>
              </el-table-column>
            </el-table>
            <pre class="case-code">{{ tableFilterCode }}</pre>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script>
import SelectTreePanel from '@/components/SelectTreePanel/index.vue'
import PersonOrgSelect from '@/components/PersonOrgSelect/index.vue'
import PersonOrgFieldSelect from '@/components/PersonOrgFieldSelect/index.vue'
import TableSelectFilter from '@/components/TableSelectFilter/index.vue'
import mockTreeData5000 from '@/components/SelectTreePanel/mock5000.json'

// PersonOrgFieldSelect 字段接口 mock：返回 { data: { codeList: [] } }
function mockFetchFieldApi() {
  return Promise.resolve({
    code: 0,
    data: {
      codeList: [
        {
          id: '5001', label: '人员类型', type: 'fieldCloumn', selectIds: '',
          children: [
            { codeItemId: '50010001', codeSetId: '5001', superId: '-1', codeItemName: '合伙人', codeItemStatus: '1' },
            { codeItemId: '50010002', codeSetId: '5001', superId: '-1', codeItemName: '正式员工', codeItemStatus: '1' },
            { codeItemId: '50010003', codeSetId: '5001', superId: '-1', codeItemName: '实习生', codeItemStatus: '1' },
            { codeItemId: '50010004', codeSetId: '5001', superId: '-1', codeItemName: '高管', codeItemStatus: '1' }
          ]
        },
        {
          id: '6001', label: '工作性质', type: 'fieldCloumn', selectIds: '',
          children: [
            { codeItemId: '60010001', codeSetId: '6001', superId: '-1', codeItemName: '全职', codeItemStatus: '1' },
            { codeItemId: '60010002', codeSetId: '6001', superId: '-1', codeItemName: '兼职', codeItemStatus: '1' },
            { codeItemId: '60010003', codeSetId: '6001', superId: '-1', codeItemName: '外包', codeItemStatus: '1' }
          ]
        }
      ]
    }
  })
}

// 大数据量编辑回显：mock5000 树中全部人员（首次使用时扁平化一次并缓存）
let bigPersonCache = null

// 获取 mock5000 中全部人员节点（只读，勿修改）
function getAllMockPersons() {
  if (!bigPersonCache) {
    bigPersonCache = []
    const walk = nodes => nodes.forEach(node => {
      if (node.type === 'person') bigPersonCache.push(node)
      if (node.children) walk(node.children)
    })
    walk(mockTreeData5000)
  }
  return bigPersonCache
}

// 树人员节点 → 已选项（字段格式与组件 confirm 返回值一致）
function toSelectedItem(node) {
  return {
    id: node.id,
    copId: node.copId,
    name: node.name,
    type: 'person',
    superId: node.superId,
    superIdAndUserId: node.superIdAndUserId,
    jobNo: node.jobNo,
    classManagerId: node.classManagerId,
    payStructure: node.payStructure
  }
}

/**
 * 构造大数据量编辑预填数据：取 mock5000 树中前 count 名人员
 * @param {number} count 预填人数
 * @returns {Array}
 */
function buildBigInitial(count) {
  return getAllMockPersons().slice(0, count).map(toSelectedItem)
}

// 单部门场景：前 count 名人员全部挂到同一个部门下（模拟门店/车间一个部门几千人）
function buildFlatPersons(count) {
  return getAllMockPersons().slice(0, count).map(node => ({
    ...node,
    superId: 'dept_flat',
    superIdAndUserId: 'root_flatdept_flat' + node.id
  }))
}

// 单部门场景的树数据（每次返回新对象，组件内部会 freeze / 补字段）
function buildFlatTree(count) {
  return [{
    copId: 'root_flat', id: 'root_flat', name: '总公司', superId: '', superIdAndUserId: 'root_flat', type: 'org',
    children: [{
      copId: 'dept_flat', id: 'dept_flat', name: `大部门（${count} 人）`, superId: 'root_flat',
      superIdAndUserId: 'root_flatdept_flat', type: 'org', children: buildFlatPersons(count)
    }]
  }]
}

// 人员编辑模式的预填数据（id 需为树中真实存在的人员节点）
const PERSON_INITIAL = [
  { id: 'p_00001', copId: 'p_00001', name: '张三', type: 'person' },
  { id: 'p_00006', copId: 'p_00006', name: '周八', type: 'person' }
]

// PersonOrgSelect 编辑预填：部门 + 人员合并数组（id 需为树中真实存在的节点）
const PERSON_ORG_INITIAL = [
  { id: 'dept_tech', copId: 'dept_tech', name: '技术研发部', type: 'org' },
  { id: 'p_00001', copId: 'p_00001', name: '余刚', type: 'person' },
  { id: 'p_00002', copId: 'p_00002', name: '罗凡', type: 'person' }
]

// 人员类型映射（用于结果表格展示中文名，与组件内 personTypeList 一致）
const PERSON_TYPE_MAP = {
  '50010001': '合伙人',
  '50010002': '员工',
  '50010003': '实习生',
  '50010004': '高管',
  '50010005': '总监',
  '50010006': '临时工'
}

export default {
  name: 'Demo',
  components: { SelectTreePanel, PersonOrgSelect, PersonOrgFieldSelect, TableSelectFilter },
  data() {
    return {
      activeTab: 'tree',    // 当前激活的 tab：tree / personOrg / personOrgField / tableFilter
      // ===== TableSelectFilter 表头单选筛选演示状态 =====
      tableFilters: { date: '', tag: '' },                     // 当前筛选值，空字符串表示不筛选
      tableDateOptions: [
        { label: '2016-05-01', value: '2016-05-01' },
        { label: '2016-05-02', value: '2016-05-02' },
        { label: '2016-05-03', value: '2016-05-03' },
        { label: '2016-05-04', value: '2016-05-04' }
      ],
      tableTagOptions: [
        { label: '家', value: '家' },
        { label: '公司', value: '公司' }
      ],
      tableData: [
        { date: '2016-05-02', name: '王小虎', address: '上海市普陀区金沙江路 1518 弄', tag: '家' },
        { date: '2016-05-04', name: '王小虎', address: '上海市普陀区金沙江路 1517 弄', tag: '公司' },
        { date: '2016-05-01', name: '王小虎', address: '上海市普陀区金沙江路 1519 弄', tag: '家' },
        { date: '2016-05-03', name: '王小虎', address: '上海市普陀区金沙江路 1516 弄', tag: '公司' }
      ],
      // 示例代码（仅展示用）
      tableFilterCode: `<el-table-column prop="date">
  <template slot="header">
    <TableSelectFilter
      label="日期"
      v-model="filters.date"
      :options="dateOptions"
      @change="initTable"
    />
  </template>
</el-table-column>

// 选择后触发 initTable() 重新加载/过滤表格数据`,
      tableDisplayData: [],  // 表格展示数据（初始化/筛选后）
      result: [],           // 最近一次保存的选中结果
      embedCount: 0,        // 嵌入式实例的已选数量
      dialogVisible: false, // 统一弹窗显隐
      dialogConfig: null,   // 当前打开案例的 props
      openKey: 0,           // 递增 key，切换案例时强制重建弹窗
      // ===== PersonOrgSelect 顶部模块状态 =====
      personOrgVisible: false,  // 混选弹窗显隐（变量控制）
      personOrgEditData: [],    // 混选编辑预填（部门 + 人员合并数组）
      personOrgResult: [],      // 混选确定后的合并结果
      // ===== PersonOrgFieldSelect 顶部模块状态 =====
      fieldDialogVisible: false,                                     // 三选弹窗显隐
      fieldEditData: [],                                             // 三选编辑预填（扁平数组，按 type 区分）
      fieldResult: { persons: [], orgs: [], fields: [] },            // 三选确定后的结果
      mockFetchFieldApi,                                            // 字段接口 mock（模板引用）
      // 案例分组配置：每个 case 的 props 即传给 SelectTreePanel 的属性
      demoGroups: [
        {
          title: '一、基础模式',
          desc: '选择人员 / 组织，以及三种编辑模式。',
          cases: [
            {
              title: '选择人员',
              desc: 'person 模式，新增。',
              code: 'select-type="person"',
              props: { selectType: 'person', editMode: 'add' }
            },
            {
              title: '选择组织',
              desc: 'org 模式，勾选组织自动禁用其下级。',
              code: 'select-type="org"\ntitle="选择组织"',
              props: { selectType: 'org', title: '选择组织' }
            },
            {
              title: '编辑-可修改',
              desc: '预填两条，可自由增删。',
              code: 'edit-mode="edit"\n:initial-data="..."',
              props: { selectType: 'person', editMode: 'edit' },
              initial: 'person'
            },
            {
              title: '编辑-禁用',
              desc: '预填项锁定，不可取消。',
              code: 'edit-mode="edit-disabled"\n:initial-data="..."',
              props: { selectType: 'person', editMode: 'edit-disabled' },
              initial: 'person'
            }
          ]
        },
        {
          title: '二、左侧筛选项布局 filterLayout',
          desc: '用逗号分隔字符串控制左侧筛选框的显示与顺序。可选 key：name / personType / classManagerId / payStructure / employeeType。',
          cases: [
            {
              title: '仅名称搜索',
              desc: '只保留搜索框。',
              code: 'filter-layout="name"',
              props: { selectType: 'person', filterLayout: 'name' }
            },
            {
              title: '名称 + 人员类型',
              desc: '搜索框 + 人员类型下拉。',
              code: 'filter-layout="name, personType"',
              props: { selectType: 'person', filterLayout: 'name, personType' }
            },
            {
              title: '名称 + 排班状态',
              desc: '搜索框 + 排班状态。',
              code: 'filter-layout="name, classManagerId"',
              props: { selectType: 'person', filterLayout: 'name, classManagerId' }
            },
            {
              title: '名称 + 计薪方式',
              desc: '搜索框 + 计薪方式。',
              code: 'filter-layout="name, payStructure"',
              props: { selectType: 'person', filterLayout: 'name, payStructure' }
            },
            {
              title: '调整顺序',
              desc: '人员类型排在最前。',
              code: 'filter-layout="personType, name, classManagerId"',
              props: { selectType: 'person', filterLayout: 'personType, name, classManagerId' }
            },
            {
              title: '全部四项',
              desc: '默认布局，展示全部筛选。',
              code: 'filter-layout="name, personType,\n  classManagerId, payStructure"',
              props: { selectType: 'person', filterLayout: 'name, personType, classManagerId, payStructure' }
            },
            {
              title: '名称 + 人员性质',
              desc: '搜索框 + 人员性质（employeeType）。选中某性质后，无该性质的人员会被隐藏（约 1/4 mock 人员无性质）。',
              code: 'filter-layout="name, employeeType"',
              props: { selectType: 'person', filterLayout: 'name, employeeType' }
            },
            {
              title: '隐藏计薪方式',
              desc: 'layout 含 payStructure，但 showPayStructure=false 时仍隐藏。',
              code: ':show-pay-structure="false"',
              props: { selectType: 'person', showPayStructure: false }
            }
          ]
        },
        {
          title: '三、右侧已选筛选框 rightFilter',
          desc: '控制右侧已选列表顶部是否显示按名称筛选的搜索框。',
          cases: [
            {
              title: '开启右侧筛选框',
              desc: '右侧显示搜索框；筛选后点「清空」只清筛选结果，无筛选时清空全部。',
              code: 'right-filter',
              props: { selectType: 'person', rightFilter: true }
            },
            {
              title: '关闭右侧筛选框',
              desc: '默认不显示（rightFilter=false）。',
              code: '（默认不传）',
              props: { selectType: 'person', rightFilter: false }
            }
          ]
        },
        {
          title: '四、组合与高级配置',
          desc: '校验、下载、标题、宽度等外壳能力。',
          cases: [
            {
              title: '保存校验（≤3 通过）',
              desc: '选中超过 3 项保存失败并提示下载。',
              code: ':validate-api="fn"\n:download-api="fn"',
              props: { selectType: 'person' },
              validate: true,
              download: true
            },
            {
              title: '自定义标题 + 宽度',
              desc: 'title 与 dialogWidth 自定义。',
              code: 'title="自定义标题"\ndialog-width="1000px"',
              props: { selectType: 'person', title: '自定义标题', dialogWidth: '1000px' }
            },
            {
              title: '全能配置',
              desc: '全部筛选 + 右侧筛选框 + 保存校验。',
              code: 'filter-layout="...(全部)"\nright-filter\n:validate-api="fn"',
              props: {
                selectType: 'person',
                filterLayout: 'name, personType, classManagerId, payStructure',
                rightFilter: true
              },
              validate: true
            }
          ]
        },
        {
          title: '六、大数据量编辑回显（问题复现）',
          desc: '模拟「已选 5000+ 人后再次编辑」：取 mock5000 树中前 N 名人员作为 initialData（格式同 confirm 返回值）。1000 人为对照组，5000 / 10000 人用于复现弹窗卡死。',
          cases: [
            {
              title: '编辑回显 1000 人（对照）',
              desc: 'edit 模式预填 1000 人，用于和 5000+ 对比耗时。',
              code: 'edit-mode="edit"\n:initial-data="前 1000 人"',
              props: { selectType: 'person', editMode: 'edit' },
              bigInitial: 1000
            },
            {
              title: '编辑回显 5000 人',
              desc: 'edit 模式预填 5000 人，复现弹窗卡死 / 渲染失败。',
              code: 'edit-mode="edit"\n:initial-data="前 5000 人"',
              props: { selectType: 'person', editMode: 'edit' },
              bigInitial: 5000
            },
            {
              title: '编辑回显 5000 人（禁用）',
              desc: 'edit-disabled 模式预填 5000 人，额外走整树 markDisabledNodes。',
              code: 'edit-mode="edit-disabled"\n:initial-data="前 5000 人"',
              props: { selectType: 'person', editMode: 'edit-disabled' },
              bigInitial: 5000
            },
            {
              title: '编辑回显 10000 人',
              desc: 'edit 模式预填 10000 人，极端数据量。',
              code: 'edit-mode="edit"\n:initial-data="前 10000 人"',
              props: { selectType: 'person', editMode: 'edit' },
              bigInitial: 10000
            },
            {
              title: '单部门 5000 人编辑回显',
              desc: '同一部门下直挂 5000 人并全部预填（门店/车间常见），父节点勾选态重算为 O(M²)，卡顿最明显。',
              code: ':fetch-api="单部门树"\n:initial-data="5000 人"',
              props: { selectType: 'person', editMode: 'edit' },
              flatCount: 5000
            },
            {
              title: '单部门 10000 人编辑回显',
              desc: '同一部门下直挂 10000 人并全部预填，极端场景（预计卡死数十秒）。',
              code: ':fetch-api="单部门树"\n:initial-data="10000 人"',
              props: { selectType: 'person', editMode: 'edit' },
              flatCount: 10000
            }
          ]
        }
      ]
    }
  },
  computed: {
    // PersonOrgSelect 结果拆分展示：部门 / 人员的数量与名称
    personOrgOrgCount() {
      return this.personOrgResult.filter(i => i.type === 'org').length
    },
    personOrgPersonCount() {
      return this.personOrgResult.filter(i => i.type === 'person').length
    },
    personOrgOrgNames() {
      return this.personOrgResult.filter(i => i.type === 'org').map(i => i.name).join('、')
    },
    personOrgPersonNames() {
      return this.personOrgResult.filter(i => i.type === 'person').map(i => i.name).join('、')
    }
  },
  mounted() {
    this.initTable()
  },
  methods: {
    // TableSelectFilter 演示：按当前筛选条件初始化/刷新表格数据
    initTable() {
      const { date, tag } = this.tableFilters
      this.tableDisplayData = this.tableData.filter(row => {
        if (date && row.date !== date) return false
        if (tag && row.tag !== tag) return false
        return true
      })
    },
    // 重置 TableSelectFilter 演示的筛选条件
    resetTableFilters() {
      this.tableFilters = { date: '', tag: '' }
      this.initTable()
    },
    // 跳转到 SelectTreePanel 组件完整演示文档页
    goToDoc() {
      this.$router.push('/select-tree-demo')
    },
    // 打开 PersonOrgSelect：edit=true 时带预填，通过变量控制显隐
    openPersonOrg(edit) {
      this.personOrgEditData = edit ? PERSON_ORG_INITIAL : []
      this.personOrgVisible = true
    },
    // PersonOrgSelect 确定：拿到部门 + 人员合并数组
    handlePersonOrgConfirm(items) {
      this.personOrgResult = items
      // eslint-disable-next-line no-console
      console.log('【混选保存】部门+人员:', JSON.parse(JSON.stringify(items)))
    },
    // 打开指定案例：组装最终 props（含编辑预填、校验、下载），换 key 重建弹窗
    openDemo(item) {
      const props = { ...item.props }
      if (item.initial === 'person') props.initialData = PERSON_INITIAL
      if (item.bigInitial) props.initialData = buildBigInitial(item.bigInitial)
      if (item.flatCount) {
        props.fetchApi = () => Promise.resolve(buildFlatTree(item.flatCount))
        props.initialData = buildFlatPersons(item.flatCount).map(toSelectedItem)
      }
      if (item.validate) props.validateApi = this.mockValidate
      if (item.download) props.downloadApi = this.mockDownload
      this.dialogConfig = props
      this.openKey++
      this.dialogVisible = false
      // 等新实例挂载后再置 true，触发其 visible watch → initPanel
      this.$nextTick(() => {
        this.dialogVisible = true
      })
    },
    handleConfirm(items) {
      this.result = items
      // eslint-disable-next-line no-console
      console.log('【保存】选中数据:', JSON.parse(JSON.stringify(items)))
    },
    // 嵌入式实例已选变化
    handleEmbedChange(items) {
      this.embedCount = items.length
    },
    // 结果表格：perType 转中文名
    formatPerType(row) {
      return PERSON_TYPE_MAP[row.perType] || '—'
    },
    // 模拟校验接口：选中超过 3 项时校验失败
    mockValidate(selectedItems) {
      return new Promise(resolve => {
        setTimeout(() => {
          resolve(selectedItems.length <= 3)
        }, 500)
      })
    },
    // 模拟下载
    mockDownload(selectedItems) {
      this.$message.info(`触发下载，共 ${selectedItems.length} 项`)
      // eslint-disable-next-line no-console
      console.log('【下载】', JSON.parse(JSON.stringify(selectedItems)))
    },

    // ===== PersonOrgFieldSelect 方法 =====
    openFieldAdd() {
      this.fieldEditData = []
      this.fieldDialogVisible = true
    },
    openFieldEdit() {
      // initial-data 为扁平数组，按 type 区分：person / org / fieldColumn
      this.fieldEditData = [
        { id: 'p_001', copId: 'p_001', name: '张三', type: 'person', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001' },
        { id: 'dept_tech', copId: 'dept_tech', name: '技术研发部', type: 'org', superId: 'root_001', orgFullName: '总公司>技术研发部' },
        {
          id: '5001', label: '人员类型', type: 'fieldColumn', selectIds: '50010002,50010003',
          children: [
            { codeItemId: '50010001', codeSetId: '5001', superId: '-1', codeItemName: '合伙人', codeItemStatus: '1' },
            { codeItemId: '50010002', codeSetId: '5001', superId: '-1', codeItemName: '正式员工', codeItemStatus: '1' },
            { codeItemId: '50010003', codeSetId: '5001', superId: '-1', codeItemName: '实习生', codeItemStatus: '1' },
            { codeItemId: '50010004', codeSetId: '5001', superId: '-1', codeItemName: '高管', codeItemStatus: '1' }
          ]
        }
      ]
      this.fieldDialogVisible = true
    },
    handleFieldConfirm(result) {
      // 组件返回扁平数组，按 type 拆分后展示
      const arr = Array.isArray(result) ? result : []
      this.fieldResult = {
        persons: arr.filter(i => i.type === 'person'),
        orgs: arr.filter(i => i.type === 'org'),
        fields: arr.filter(i => i.type === 'fieldColumn')
      }
    },
    // 展示字段已选选项名称（通过 children 映射 codeItemId → codeItemName）
    fieldOptionNames(field) {
      if (!field.selectIds) return '未选择选项'
      const ids = field.selectIds.split(',').filter(Boolean)
      const children = field.children || []
      const names = ids.map(id => {
        const item = children.find(c => String(c.codeItemId) === String(id))
        return item ? item.codeItemName : id
      })
      return names.join('、') || '未选择选项'
    }
  }
}
</script>

<style lang="scss" scoped>
.demo-page {
  padding: 20px;
  .demo-container {
    padding: 30px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
    h1 { margin-bottom: 20px; color: #303133; }
  }
}
.test-buttons { margin-bottom: 20px; }
.result-area { margin-top: 20px; h3 { margin-bottom: 10px; } }

/* ===== 案例区排版（新增功能所需） ===== */
.demo-group {
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px dashed #ebeef5;
}
.group-title {
  font-size: 16px;
  color: #303133;
  margin: 0 0 6px;
}
.group-desc {
  font-size: 13px;
  color: #909399;
  margin: 0 0 14px;
  line-height: 1.6;
  .embed-count { color: #e9132b; font-style: normal; font-weight: 600; }
}
.case-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 12px;
}
.case-card {
  display: flex;
  flex-direction: column;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 12px;
  background: #fafbfc;
}
.case-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.case-title { font-weight: 500; color: #303133; }
.case-desc {
  font-size: 12px;
  color: #909399;
  margin: 0 0 8px;
  min-height: 34px;
  line-height: 1.5;
}
.case-code {
  margin: 0;
  padding: 8px 10px;
  background: #f4f6f8;
  border-radius: 4px;
  font-size: 12px;
  color: #476582;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
}
.embed-box {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 12px;
}
.table-filter-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.table-filter-count {
  font-size: 13px;
  color: #909399;
}
.person-org-result {
  margin-top: 12px;
  padding: 10px 14px;
  background: #f5f7fa;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  color: #606266;
}
</style>
