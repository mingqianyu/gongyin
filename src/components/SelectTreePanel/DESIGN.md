# SelectTreePanel 通用选人/选机构组件设计方案

## 一、组件概述

### 1.1 目标

开发一个通用穿梭框组件，支持两种模式：**选组织** 和 **选人员**。

### 1.2 两种模式

| 模式 | 说明 | 左侧展示 | 右侧展示 |
|------|------|----------|----------|
| `org` | 选组织 | 组织树（仅组织节点） | 已选组织列表 |
| `person` | 选人员 | 组织树（含人员叶子节点） | 已选人员卡片网格 |

---

## 二、选组织模式（selectType="org"）

### 2.1 交互规则

1. **勾选生效范围**：勾选某一组织后，默认对该组织及其所有下级组织生效
2. **默认展开**：展开根节点及其下的第一级组织，更下级组织默认收起
3. **下级禁用**：勾选某一组织后，其所有下级组织的复选框显示为禁用状态
4. **上级覆盖**：先勾选某一组织后，再勾选其上级组织时：
   - 取消原勾选
   - 按当前勾选的上级（附带下级）处理
5. **左侧树仅显示组织节点**（type="org"），不显示人员

### 2.2 示例

```text
总公司
├── 技术研发部        ← 先勾选此项
│   ├── 前端组       ← 自动禁用
│   └── 后端组       ← 自动禁用
├── 产品设计部
└── 市场营销部

用户再勾选"总公司" →
  - 取消"技术研发部"的勾选
  - "总公司"生效（含所有下级）
  - 所有下级组织禁用
```

---

## 三、选人员模式（selectType="person"）

### 3.1 交互规则

1. **左侧按组织展示员工**：树结构中组织为父节点，人员为叶子节点
2. **勾选组织名称**：全选该组织下（含下级组织下的）所有员工
3. **一键全选**：支持全选当前可见人员，全选数目 > 1000 人时报错提示
4. **右侧展示**：已选人员卡片网格 + 已选数量 + 支持单个移除 + 一键清空
5. **批量搜索**：支持按工号、姓名搜索，逗号分隔，上限 50 人
6. **搜索结果**：左侧展示搜索结果，支持勾选后移至右侧，支持一键全选搜索结果

### 3.2 筛选条件（3 个）

| 筛选项 | 类型 | 字段 | 选项 |
|--------|------|------|------|
| 搜索框 | input | name / gyh1 | 支持批量搜索（逗号分隔，上限50人） |
| 排班状态 | select | gyh2 | 已排班("1") / 未排班("0") |
| 计薪方式 | select | gyh3 | 时薪 / 月薪 |

### 3.3 批量搜索规则

- 支持按**工号（gyh1）**和**姓名（name）**搜索
- 工号与姓名之间以**逗号**分隔
- 上限 **50 人**，超出提示
- 搜索结果在左侧树中高亮/过滤展示
- 支持一键全选搜索结果

---

## 四、UI 布局（基于截图）

### 4.1 选人员模式布局

```text
┌─────────────────────────────────────────────────────────────────┐
│                         选择人员                            [×]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  待选择人员列表   共 N 名人员    已选择人员列表  已选 M 个人员  清空│
│                                                                 │
│  ┌─────────────────────┐    ┌───────────────────────────────┐  │
│  │ [🔍 请输入人员名搜索]  │    │                               │  │
│  │ [排班状态 ▼] [计薪▼]  │    │  [头像]姓名 × [头像]姓名 ×   │  │
│  │                     │    │  [头像]姓名 × [头像]姓名 ×   │  │
│  │ ▼ 总公司            │ ↔  │  [头像]姓名 × [头像]姓名 ×   │  │
│  │   □ 技术研发部      │    │  [头像]姓名 × [头像]姓名 ×   │  │
│  │   □ 产品设计部      │    │                               │  │
│  │   ☑ 市场营销部      │    │                               │  │
│  │   □ 人力资源部      │    │                               │  │
│  │   □ 财务部          │    │                               │  │
│  └─────────────────────┘    └───────────────────────────────┘  │
│                                                                 │
│              [取消]                    [保存]                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 五、Props 设计

```javascript
props: {
  // 选择模式：'person' 选人员 | 'org' 选组织
  selectType: {
    type: String,
    default: 'person',
    validator: v => ['person', 'org'].includes(v)
  },

  // 是否使用 Dialog 包裹
  useDialog: {
    type: Boolean,
    default: true
  },

  // Dialog 标题（默认根据 selectType 自动设置）
  title: {
    type: String,
    default: ''
  },

  // Dialog 宽度
  dialogWidth: {
    type: String,
    default: '860px'
  },

  // 数据源 API 函数，签名：(params) => Promise<TreeNode[]>
  fetchApi: {
    type: Function,
    required: true
  },

  // 已禁用项（编辑时传入，不可取消）
  disabledItems: {
    type: Array,
    default: () => []
  },

  // 最大可选数量（0=不限制，选人员模式下一键全选上限 1000）
  maxCount: {
    type: Number,
    default: 0
  },

  // 左侧筛选项配置（仅选人员模式）
  filters: {
    type: Array,
    default: () => []
  },

  // 是否启用虚拟滚动
  virtualScroll: {
    type: Boolean,
    default: false
  },

  // 右侧是否显示分页
  showPagination: {
    type: Boolean,
    default: false
  },

  // 分页大小
  pageSize: {
    type: Number,
    default: 20
  }
}
```

---

## 六、Events 设计

| 事件名 | 参数 | 触发时机 |
|--------|------|----------|
| `change` | `(selectedItems: Array)` | 选中项变化时实时触发 |
| `confirm` | `(selectedItems: Array)` | 点击保存按钮时 |
| `cancel` | — | 点击取消按钮时 |

---

## 七、Methods（对外暴露）

| 方法名 | 参数 | 说明 |
|--------|------|------|
| `open(disabledItems?)` | 可选：禁用项数组 | 打开弹窗并初始化 |
| `close()` | — | 关闭弹窗 |
| `getSelected()` | — | 获取当前选中项 |
| `reset()` | — | 重置所有选中状态 |

---

## 八、核心逻辑

### 8.1 选组织模式 - 勾选逻辑

```javascript
handleOrgCheck(node, checkedInfo) {
  const checkedKeys = checkedInfo.checkedKeys

  if (!checkedKeys.includes(node.id)) {
    // 取消勾选：移除该组织，恢复其下级的可选状态
    this.removeOrg(node)
    this.enableChildren(node)
    return
  }

  // 勾选：检查是否有已勾选的下级 → 取消下级勾选
  this.uncheckDescendants(node)

  // 检查是否有已勾选的上级 → 如果有，不允许重复（上级已覆盖）
  // 实际逻辑：上级覆盖下级，所以这里是"先选下级再选上级"的场景
  this.uncheckDescendantsInSelected(node)

  // 添加到已选
  this.selectedItems.push({
    id: node.id, name: node.name, type: 'org',
    copId: node.copId, disabled: false
  })

  // 禁用所有下级组织的复选框
  this.disableChildren(node)
}
```

### 8.2 选组织模式 - 上级覆盖下级

```javascript
// 先勾选"技术研发部"，再勾选"总公司"时：
uncheckDescendantsInSelected(parentNode) {
  const descendantIds = this.getAllDescendantOrgIds(parentNode)
  // 从 selectedItems 中移除所有属于 parentNode 下级的组织
  this.selectedItems = this.selectedItems.filter(
    item => !descendantIds.includes(item.id)
  )
  // 取消树中对应节点的勾选
  descendantIds.forEach(id => {
    this.$refs.tree.setChecked(id, false)
  })
}
```

### 8.3 选人员模式 - 勾选组织全选员工

```javascript
handlePersonCheck(node, checkedInfo) {
  if (node.type === 'org') {
    // 勾选组织 = 全选该组织下所有员工（含下级组织）
    const allPersons = this.getAllPersonsUnder(node)
    allPersons.forEach(person => {
      if (!this.isSelected(person.id)) {
        this.selectedItems.push({
          id: person.id, name: person.name,
          type: 'person', copId: person.copId,
          disabled: false
        })
      }
    })
  } else if (node.type === 'person') {
    // 勾选单个人员
    if (checkedInfo.checkedKeys.includes(node.id)) {
      this.selectedItems.push({ ...node, disabled: false })
    } else {
      this.removeItem(node.id)
    }
  }
}
```

### 8.4 一键全选（第一处 - 在 8.3 之后）

**规则**：
- 全选范围是**当前筛选/搜索后可见的人员**，不是全部数据
- 按钮只有"全选"功能，**无 toggle 取消逻辑**，多次点击效果相同（幂等）
- 示例：搜索工号"001" → 点全选 → 选中所有工号含"001"的人员
- 示例：筛选"时薪" → 点全选 → 选中所有计薪方式为时薪的人员
- 全选数目 > 1000 时报错提示，不执行选中

```javascript
handleSelectAll() {
  // 获取当前筛选条件下可见的所有人员节点
  const visiblePersons = this.getFilteredVisiblePersons()

  if (visiblePersons.length > 1000) {
    this.$message.error('一键全选人数支持上限为1000人，请重新选择')
    return
  }

  // 将所有可见人员加入已选（跳过已选中的，避免重复）
  visiblePersons.forEach(person => {
    if (!this.isSelected(person.id)) {
      this.selectedItems.push({
        id: person.id, name: person.name,
        type: 'person', copId: person.copId,
        disabled: false
      })
    }
  })

  // 同步左侧树的勾选状态
  this.syncTreeCheckedKeys()
  this.$emit('change', this.selectedItems)
}

// 获取当前筛选后可见的人员节点
getFilteredVisiblePersons() {
  const allPersons = this.flattenPersons(this.treeData)
  return allPersons.filter(person => {
    // 搜索条件匹配（工号或姓名）
    const matchSearch = !this.searchText ||
      this.searchKeywords.some(kw =>
        person.name.includes(kw) || (person.gyh1 && person.gyh1.includes(kw))
      )
    // 排班状态筛选
    const matchGyh2 = !this.filterValues.gyh2 ||
      person.gyh2 === this.filterValues.gyh2
    // 计薪方式筛选
    const matchGyh3 = !this.filterValues.gyh3 ||
      person.gyh3 === this.filterValues.gyh3

    return matchSearch && matchGyh2 && matchGyh3
  })
}
```

### 8.5 批量搜索

```javascript
handleBatchSearch(searchText) {
  // 按逗号分隔关键词
  const keywords = searchText.split(/[,，]/)
    .map(s => s.trim())
    .filter(Boolean)

  if (keywords.length > 50) {
    this.$message.warning('批量搜索上限为50人')
    return
  }

  // 按工号(gyh1)和姓名(name)匹配
  this.$refs.tree.filter(keywords)
}

// 对应的 filterNode 方法
filterNode(keywords, data) {
  if (!keywords || keywords.length === 0) return true
  // 组织节点始终显示（作为容器）
  if (data.type === 'org') return true
  // 人员节点：匹配工号或姓名
  return keywords.some(kw =>
    data.name.includes(kw) || (data.gyh1 && data.gyh1.includes(kw))
  )
}
```

---

## 九、数据结构

### 9.1 树节点数据（TreeNode）

```javascript
{
  copId: String,           // 节点 ID
  name: String,            // 显示名称
  id: String,              // 唯一标识
  superId: String,         // 父节点 ID
  superIdAndUserId: String,// 层级路径拼接
  type: String,            // 'org' 组织 | 'person' 人员
  orgFullName: String,     // 组织全路径名（仅 org）
  disabled: Boolean,       // 是否禁用
  children: Array,         // 子节点
  // 人员节点扩展字段
  gyh1: String,            // 工号，如 "EMP1001"
  gyh2: String,            // 排班状态，"1"=已排班 "0"=未排班
  gyh3: String             // 计薪方式，"时薪" | "月薪"
}
```

### 9.2 已选项数据 — confirm 事件返回格式

```javascript
// 选人员模式：返回人员完整信息
{
  id: String,
  copId: String,
  name: String,
  type: 'person',
  superId: String,
  superIdAndUserId: String,
  gyh1: String,
  gyh2: String,
  gyh3: String,
  disabled: Boolean
}

// 选组织模式：返回组织完整信息（不含 children）
{
  id: String,
  copId: String,
  name: String,
  type: 'org',
  superId: String,
  superIdAndUserId: String,
  orgFullName: String,
  disabled: Boolean
  // 注意：不包含 children 字段
}
```

---

## 十、filters 配置（选人员模式）

```javascript
// 默认筛选配置
filters: [
  {
    type: 'input',
    key: 'searchText',
    placeholder: '请输入人员名搜索',
    supportBatch: true,     // 支持批量搜索（逗号分隔）
    batchLimit: 50,         // 批量上限
    matchFields: ['name', 'gyh1']  // 匹配字段：姓名、工号
  },
  {
    type: 'select',
    key: 'gyh2',
    placeholder: '排班状态',
    options: [
      { label: '全部', value: '' },
      { label: '已排班', value: '1' },
      { label: '未排班', value: '0' }
    ]
  },
  {
    type: 'select',
    key: 'gyh3',
    placeholder: '计薪方式',
    options: [
      { label: '全部', value: '' },
      { label: '时薪', value: '时薪' },
      { label: '月薪', value: '月薪' }
    ]
  }
]
```

---

## 十一、使用示例

### 11.1 选人员模式

```vue
<template>
  <el-button @click="openPersonSelect">选择人员</el-button>
  <SelectTreePanel
    ref="personPanel"
    select-type="person"
    :fetch-api="fetchPersonTree"
    :filters="personFilters"
    @confirm="handlePersonConfirm"
  />
</template>

<script>
import SelectTreePanel from '@/components/SelectTreePanel'

export default {
  data() {
    return {
      personFilters: [
        { type: 'input', key: 'searchText', placeholder: '请输入人员名搜索',
          supportBatch: true, batchLimit: 50, matchFields: ['name', 'gyh1'] },
        { type: 'select', key: 'gyh2', placeholder: '排班状态',
          options: [{ label: '全部', value: '' }, { label: '已排班', value: '1' }, { label: '未排班', value: '0' }] },
        { type: 'select', key: 'gyh3', placeholder: '计薪方式',
          options: [{ label: '全部', value: '' }, { label: '时薪', value: '时薪' }, { label: '月薪', value: '月薪' }] }
      ]
    }
  },
  methods: {
    openPersonSelect() {
      this.$refs.personPanel.open()
    },
    // 编辑模式
    openPersonEdit(existingList) {
      this.$refs.personPanel.open(existingList)
    },
    fetchPersonTree(params) {
      return api.getPersonTree(params).then(res => res.data.data)
    },
    handlePersonConfirm(items) {
      // items: SelectedItem[]
    }
  }
}
</script>
```

### 11.2 选组织模式

```vue
<template>
  <el-button @click="openOrgSelect">选择组织</el-button>
  <SelectTreePanel
    ref="orgPanel"
    select-type="org"
    title="选择组织"
    :fetch-api="fetchOrgTree"
    @confirm="handleOrgConfirm"
  />
</template>

<script>
export default {
  methods: {
    openOrgSelect() {
      this.$refs.orgPanel.open()
    },
    fetchOrgTree(params) {
      return api.getOrgTree(params).then(res => res.data.data)
    },
    handleOrgConfirm(items) {
      // items: [{ id, name, type: 'org', ... }]
      // 每个 item 代表该组织及其所有下级
    }
  }
}
</script>
```

---

## 十二、内部状态

```javascript
data() {
  return {
    visible: false,
    loading: false,
    treeData: [],
    selectedItems: [],
    searchText: '',
    filterValues: {},        // { gyh2: '', gyh3: '' }
    expandedKeys: [],
    disabledIdSet: new Set(),
    pagination: { currentPage: 1, pageSize: 20 }
  }
}
```

---

## 十三、文件结构

```text
gongyin/src/components/SelectTreePanel/
├── index.vue              # 主组件入口（Dialog + 左右布局）
├── TreePanel.vue          # 左侧面板（筛选 + 搜索 + 树）
├── SelectedList.vue       # 右侧面板（已选列表 + 清空 + 分页）
├── useOrgSelect.js        # 选组织模式逻辑（composable）
├── usePersonSelect.js     # 选人员模式逻辑（composable）
├── mockData.js            # 模拟数据
└── DESIGN.md              # 本设计文档
```

---

## 十四、注意事项

1. **选组织模式必须 check-strictly**：组件内部自动设置，父子节点独立勾选，由组件逻辑控制关联
2. **选人员模式不需要 check-strictly**：勾选组织自动勾选下属人员
3. **一键全选上限 1000 人**：超出时 `$message.error` 提示
4. **批量搜索上限 50 人**：超出时 `$message.warning` 提示
5. **默认展开**：根节点 + 第一级子节点展开，更深层级收起
6. **右侧清空按钮**：不清除 disabled 项（编辑模式下的预设项）

---

**文档版本**：v2.0
**创建日期**：2026-05-15
**更新日期**：2026-05-26

### 4.2 选组织模式布局

```text
┌─────────────────────────────────────────────────────────────────┐
│                         选择组织                            [×]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  待选择组织列表              已选择组织列表    已选 M 个组织  清空│
│                                                                 │
│  ┌─────────────────────┐    ┌───────────────────────────────┐  │
│  │ [🔍 搜索组织名称]     │    │                               │  │
│  │                     │    │  技术研发部              [×]   │  │
│  │ ▼ 总公司            │ ↔  │  产品设计部              [×]   │  │
│  │   ☑ 技术研发部      │    │                               │  │
│  │     ☐ 前端组 (禁用) │    │                               │  │
│  │     ☐ 后端组 (禁用) │    │                               │  │
│  │   ☑ 产品设计部      │    │                               │  │
│  │   □ 市场营销部      │    │                               │  │
│  │   □ 人力资源部      │    │                               │  │
│  └─────────────────────┘    └───────────────────────────────┘  │
│                                                                 │
│              [取消]                    [保存]                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 五、Props 设计

```javascript
props: {
  // 选择模式：'person' 选人员 | 'org' 选组织
  selectType: {
    type: String,
    default: 'person',
    validator: v => ['person', 'org'].includes(v)
  },

  // 是否使用 Dialog 包裹
  useDialog: {
    type: Boolean,
    default: true
  },

  // Dialog 标题（默认根据 selectType 自动设置）
  title: {
    type: String,
    default: ''
  },

  // Dialog 宽度
  dialogWidth: {
    type: String,
    default: '860px'
  },

  // 数据源 API 函数，签名：(params) => Promise<TreeNode[]>
  fetchApi: {
    type: Function,
    required: true
  },

  // 已禁用项（编辑时传入，不可取消）
  disabledItems: {
    type: Array,
    default: () => []
  },

  // 最大可选数量（0=不限制，选人员模式下一键全选上限 1000）
  maxCount: {
    type: Number,
    default: 0
  },

  // 左侧筛选项配置（仅选人员模式）
  filters: {
    type: Array,
    default: () => []
  },

  // 是否启用虚拟滚动
  virtualScroll: {
    type: Boolean,
    default: false
  },

  // 右侧是否显示分页
  showPagination: {
    type: Boolean,
    default: false
  },

  // 分页大小
  pageSize: {
    type: Number,
    default: 20
  }
}
```

---

## 六、Events 设计

| 事件名 | 参数 | 触发时机 |
|--------|------|----------|
| `change` | `(selectedItems: Array)` | 选中项变化时实时触发 |
| `confirm` | `(selectedItems: Array)` | 点击保存按钮时 |
| `cancel` | — | 点击取消按钮时 |

---

## 七、Methods（对外暴露）

| 方法名 | 参数 | 说明 |
|--------|------|------|
| `open(disabledItems?)` | 可选：禁用项数组 | 打开弹窗并初始化 |
| `close()` | — | 关闭弹窗 |
| `getSelected()` | — | 获取当前选中项 |
| `reset()` | — | 重置所有选中状态 |

---

## 八、核心逻辑

### 8.1 选组织模式 - 勾选逻辑

```javascript
handleOrgCheck(node, checkedInfo) {
  const checkedKeys = checkedInfo.checkedKeys

  if (!checkedKeys.includes(node.id)) {
    // 取消勾选：移除该组织，恢复其下级的可选状态
    this.removeOrg(node)
    this.enableChildren(node)
    return
  }

  // 勾选：检查是否有已勾选的下级 → 取消下级勾选
  this.uncheckDescendants(node)

  // 检查是否有已勾选的上级 → 如果有，不允许重复（上级已覆盖）
  // 实际逻辑：上级覆盖下级，所以这里是"先选下级再选上级"的场景
  this.uncheckDescendantsInSelected(node)

  // 添加到已选
  this.selectedItems.push({
    id: node.id, name: node.name, type: 'org',
    copId: node.copId, disabled: false
  })

  // 禁用所有下级组织的复选框
  this.disableChildren(node)
}
```

### 8.2 选组织模式 - 上级覆盖下级

```javascript
// 先勾选"技术研发部"，再勾选"总公司"时：
uncheckDescendantsInSelected(parentNode) {
  const descendantIds = this.getAllDescendantOrgIds(parentNode)
  // 从 selectedItems 中移除所有属于 parentNode 下级的组织
  this.selectedItems = this.selectedItems.filter(
    item => !descendantIds.includes(item.id)
  )
  // 取消树中对应节点的勾选
  descendantIds.forEach(id => {
    this.$refs.tree.setChecked(id, false)
  })
}
```

### 8.3 选人员模式 - 勾选组织全选员工

```javascript
handlePersonCheck(node, checkedInfo) {
  if (node.type === 'org') {
    // 勾选组织 = 全选该组织下所有员工（含下级组织）
    const allPersons = this.getAllPersonsUnder(node)
    allPersons.forEach(person => {
      if (!this.isSelected(person.id)) {
        this.selectedItems.push({
          id: person.id, name: person.name,
          type: 'person', copId: person.copId,
          disabled: false
        })
      }
    })
  } else if (node.type === 'person') {
    // 勾选单个人员
    if (checkedInfo.checkedKeys.includes(node.id)) {
      this.selectedItems.push({ ...node, disabled: false })
    } else {
      this.removeItem(node.id)
    }
  }
}
```

### 8.4 一键全选（第一处 - 在 8.3 之后）

**规则**：
- 全选范围是**当前筛选/搜索后可见的人员**，不是全部数据
- 按钮只有"全选"功能，**无 toggle 取消逻辑**，多次点击效果相同（幂等）
- 示例：搜索工号"001" → 点全选 → 选中所有工号含"001"的人员
- 示例：筛选"时薪" → 点全选 → 选中所有计薪方式为时薪的人员
- 全选数目 > 1000 时报错提示，不执行选中

```javascript
handleSelectAll() {
  // 获取当前筛选条件下可见的所有人员节点
  const visiblePersons = this.getFilteredVisiblePersons()

  if (visiblePersons.length > 1000) {
    this.$message.error('一键全选人数支持上限为1000人，请重新选择')
    return
  }

  // 将所有可见人员加入已选（跳过已选中的，避免重复）
  visiblePersons.forEach(person => {
    if (!this.isSelected(person.id)) {
      this.selectedItems.push({
        id: person.id, name: person.name,
        type: 'person', copId: person.copId,
        disabled: false
      })
    }
  })

  // 同步左侧树的勾选状态
  this.syncTreeCheckedKeys()
  this.$emit('change', this.selectedItems)
}

// 获取当前筛选后可见的人员节点
getFilteredVisiblePersons() {
  const allPersons = this.flattenPersons(this.treeData)
  return allPersons.filter(person => {
    // 搜索条件匹配（工号或姓名）
    const matchSearch = !this.searchText ||
      this.searchKeywords.some(kw =>
        person.name.includes(kw) || (person.gyh1 && person.gyh1.includes(kw))
      )
    // 排班状态筛选
    const matchGyh2 = !this.filterValues.gyh2 ||
      person.gyh2 === this.filterValues.gyh2
    // 计薪方式筛选
    const matchGyh3 = !this.filterValues.gyh3 ||
      person.gyh3 === this.filterValues.gyh3

    return matchSearch && matchGyh2 && matchGyh3
  })
}
```

### 8.5 批量搜索

```javascript
handleBatchSearch(searchText) {
  // 按逗号分隔关键词
  const keywords = searchText.split(/[,，]/)
    .map(s => s.trim())
    .filter(Boolean)

  if (keywords.length > 50) {
    this.$message.warning('批量搜索上限为50人')
    return
  }

  // 按工号(gyh1)和姓名(name)匹配
  this.$refs.tree.filter(keywords)
}

// 对应的 filterNode 方法
filterNode(keywords, data) {
  if (!keywords || keywords.length === 0) return true
  // 组织节点始终显示（作为容器）
  if (data.type === 'org') return true
  // 人员节点：匹配工号或姓名
  return keywords.some(kw =>
    data.name.includes(kw) || (data.gyh1 && data.gyh1.includes(kw))
  )
}
```

---

## 九、数据结构

### 9.1 树节点数据（TreeNode）

```javascript
{
  copId: String,           // 节点 ID
  name: String,            // 显示名称
  id: String,              // 唯一标识
  superId: String,         // 父节点 ID
  superIdAndUserId: String,// 层级路径拼接
  type: String,            // 'org' 组织 | 'person' 人员
  orgFullName: String,     // 组织全路径名（仅 org）
  disabled: Boolean,       // 是否禁用
  children: Array,         // 子节点
  // 人员节点扩展字段
  gyh1: String,            // 工号，如 "EMP1001"
  gyh2: String,            // 排班状态，"1"=已排班 "0"=未排班
  gyh3: String             // 计薪方式，"时薪" | "月薪"
}
```

### 9.2 已选项数据 — confirm 事件返回格式

```javascript
// 选人员模式：返回人员完整信息
{
  id: String,
  copId: String,
  name: String,
  type: 'person',
  superId: String,
  superIdAndUserId: String,
  gyh1: String,
  gyh2: String,
  gyh3: String,
  disabled: Boolean
}

// 选组织模式：返回组织完整信息（不含 children）
{
  id: String,
  copId: String,
  name: String,
  type: 'org',
  superId: String,
  superIdAndUserId: String,
  orgFullName: String,
  disabled: Boolean
  // 注意：不包含 children 字段
}
```

---

## 十、filters 配置（选人员模式）

```javascript
// 默认筛选配置
filters: [
  {
    type: 'input',
    key: 'searchText',
    placeholder: '请输入人员名搜索',
    supportBatch: true,     // 支持批量搜索（逗号分隔）
    batchLimit: 50,         // 批量上限
    matchFields: ['name', 'gyh1']  // 匹配字段：姓名、工号
  },
  {
    type: 'select',
    key: 'gyh2',
    placeholder: '排班状态',
    options: [
      { label: '全部', value: '' },
      { label: '已排班', value: '1' },
      { label: '未排班', value: '0' }
    ]
  },
  {
    type: 'select',
    key: 'gyh3',
    placeholder: '计薪方式',
    options: [
      { label: '全部', value: '' },
      { label: '时薪', value: '时薪' },
      { label: '月薪', value: '月薪' }
    ]
  }
]
```

---

## 十一、使用示例

### 11.1 选人员模式

```vue
<template>
  <el-button @click="openPersonSelect">选择人员</el-button>
  <SelectTreePanel
    ref="personPanel"
    select-type="person"
    :fetch-api="fetchPersonTree"
    :filters="personFilters"
    @confirm="handlePersonConfirm"
  />
</template>

<script>
import SelectTreePanel from '@/components/SelectTreePanel'

export default {
  data() {
    return {
      personFilters: [
        { type: 'input', key: 'searchText', placeholder: '请输入人员名搜索',
          supportBatch: true, batchLimit: 50, matchFields: ['name', 'gyh1'] },
        { type: 'select', key: 'gyh2', placeholder: '排班状态',
          options: [{ label: '全部', value: '' }, { label: '已排班', value: '1' }, { label: '未排班', value: '0' }] },
        { type: 'select', key: 'gyh3', placeholder: '计薪方式',
          options: [{ label: '全部', value: '' }, { label: '时薪', value: '时薪' }, { label: '月薪', value: '月薪' }] }
      ]
    }
  },
  methods: {
    openPersonSelect() {
      this.$refs.personPanel.open()
    },
    // 编辑模式
    openPersonEdit(existingList) {
      this.$refs.personPanel.open(existingList)
    },
    fetchPersonTree(params) {
      return api.getPersonTree(params).then(res => res.data.data)
    },
    handlePersonConfirm(items) {
      // items: SelectedItem[]
    }
  }
}
</script>
```

### 11.2 选组织模式

```vue
<template>
  <el-button @click="openOrgSelect">选择组织</el-button>
  <SelectTreePanel
    ref="orgPanel"
    select-type="org"
    title="选择组织"
    :fetch-api="fetchOrgTree"
    @confirm="handleOrgConfirm"
  />
</template>

<script>
export default {
  methods: {
    openOrgSelect() {
      this.$refs.orgPanel.open()
    },
    fetchOrgTree(params) {
      return api.getOrgTree(params).then(res => res.data.data)
    },
    handleOrgConfirm(items) {
      // items: [{ id, name, type: 'org', ... }]
      // 每个 item 代表该组织及其所有下级
    }
  }
}
</script>
```

---

## 十二、内部状态

```javascript
data() {
  return {
    visible: false,
    loading: false,
    treeData: [],
    selectedItems: [],
    searchText: '',
    filterValues: {},        // { gyh2: '', gyh3: '' }
    expandedKeys: [],
    disabledIdSet: new Set(),
    pagination: { currentPage: 1, pageSize: 20 }
  }
}
```

---

## 十三、文件结构

```text
gongyin/src/components/SelectTreePanel/
├── index.vue              # 主组件入口（Dialog + 左右布局）
├── TreePanel.vue          # 左侧面板（筛选 + 搜索 + 树）
├── SelectedList.vue       # 右侧面板（已选列表 + 清空 + 分页）
├── useOrgSelect.js        # 选组织模式逻辑（composable）
├── usePersonSelect.js     # 选人员模式逻辑（composable）
├── mockData.js            # 模拟数据
└── DESIGN.md              # 本设计文档
```

---

## 十四、注意事项

1. **选组织模式必须 check-strictly**：组件内部自动设置，父子节点独立勾选，由组件逻辑控制关联
2. **选人员模式不需要 check-strictly**：勾选组织自动勾选下属人员
3. **一键全选上限 1000 人**：超出时 `$message.error` 提示
4. **批量搜索上限 50 人**：超出时 `$message.warning` 提示
5. **默认展开**：根节点 + 第一级子节点展开，更深层级收起
6. **右侧清空按钮**：不清除 disabled 项（编辑模式下的预设项）

---

**文档版本**：v2.0
**创建日期**：2026-05-15
**更新日期**：2026-05-26
