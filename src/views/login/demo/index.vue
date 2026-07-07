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
    </div>
  </div>
</template>

<script>
import SelectTreePanel from '@/components/SelectTreePanel/index.vue'

// 人员编辑模式的预填数据（id 需为树中真实存在的人员节点）
const PERSON_INITIAL = [
  { id: 'p_00001', copId: 'p_00001', name: '张三', type: 'person' },
  { id: 'p_00006', copId: 'p_00006', name: '周八', type: 'person' }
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
  components: { SelectTreePanel },
  data() {
    return {
      result: [],           // 最近一次保存的选中结果
      embedCount: 0,        // 嵌入式实例的已选数量
      dialogVisible: false, // 统一弹窗显隐
      dialogConfig: null,   // 当前打开案例的 props
      openKey: 0,           // 递增 key，切换案例时强制重建弹窗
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
          desc: '用逗号分隔字符串控制左侧筛选框的显示与顺序。可选 key：name / personType / classManagerId / payStructure。',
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
        }
      ]
    }
  },
  methods: {
    // 跳转到 SelectTreePanel 组件完整演示文档页
    goToDoc() {
      this.$router.push('/select-tree-demo')
    },
    // 打开指定案例：组装最终 props（含编辑预填、校验、下载），换 key 重建弹窗
    openDemo(item) {
      const props = { ...item.props }
      if (item.initial === 'person') props.initialData = PERSON_INITIAL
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
</style>
