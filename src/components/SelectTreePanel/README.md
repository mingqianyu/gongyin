# SelectTreePanel 组件使用说明

通用选人/选机构穿梭框组件，基于 vue-easy-tree 实现虚拟滚动，支持 5000+ 数据量。

## 目录

- [快速开始](#快速开始)
- [Props 配置](#props-配置)
- [Events 事件](#events-事件)
- [使用示例](#使用示例)
- [数据格式](#数据格式)
- [性能建议](#性能建议)

---

## 快速开始

### 引入

```javascript
import SelectTreePanel from '@/components/SelectTreePanel/index.vue'
```

### 最简用法（选人员）

```vue
<template>
  <div>
    <el-button @click="showDialog = true">选择人员</el-button>
    <SelectTreePanel
      :visible.sync="showDialog"
      select-type="person"
      :fetch-api="fetchTree"
      @confirm="handleConfirm"
    />
  </div>
</template>

<script>
import SelectTreePanel from '@/components/SelectTreePanel/index.vue'

export default {
  components: { SelectTreePanel },
  data() {
    return { showDialog: false }
  },
  methods: {
    fetchTree() {
      return api.getEmpTree().then(res => res.data.data)
    },
    handleConfirm(items) {
      console.log('选中数据:', items)
    }
  }
}
</script>
```

---

## Props 配置

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| visible | Boolean | `false` | 弹窗显隐，**支持 `.sync`** |
| selectType | String | `'person'` | 选择模式：`'person'` 选人员 \| `'org'` 选组织 |
| editMode | String | `'add'` | 编辑模式（详见 [editMode 详解](#editmode-详解)） |
| initialData | Array | `[]` | 预填数据（编辑模式时传入） |
| useDialog | Boolean | `true` | 是否使用弹窗。`false` 为嵌入式 |
| title | String | `''` | 弹窗标题，为空时自动设置 |
| dialogWidth | String | `'860px'` | 弹窗宽度 |
| fetchApi | Function | `null` | 数据源函数 `(params) => Promise<TreeNode[]>`。未传时使用默认接口 `getDefaultTreeList`（见 `./api.js`） |
| validateApi | Function | `null` | 保存前校验函数 `(items) => Promise<boolean>` |
| maxCount | Number | `0` | 最大可选数量，0 不限制 |
| filters | Array | `[]` | 左侧筛选项配置（预留扩展） |
| useIdAsKey | Boolean | `false` | 唯一标识字段：`false` 用 `superIdAndUserId`（默认）；`true` 用 `id`（详见下方 useIdAsKey 详解） |

### useIdAsKey 详解

组件内部所有唯一性判断（`node-key`、去重、`_nodeMap` 查找、禁用集合）默认统一走 `superIdAndUserId`。

当后端**未存储 `superIdAndUserId`**、编辑时只回传 `{ id, copId, name, type }` 时，
预填数据的键与树节点键不一致，会导致**已选人员和部门无法复现**（勾选不上、禁用失效）。
此时传 `:use-id-as-key="true"`，组件改以 `id` 作为唯一标识，预填即可正常复现。

```vue
<!-- savedList = [{ id, copId, name, type }, ...] -->
<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  edit-mode="edit"
  :use-id-as-key="true"
  :initial-data="savedList"
  :fetch-api="fetchPersonTree"
  @confirm="handleConfirm"
/>
```

> **前提**：`id` 必须在整棵树内（人员 + 部门）唯一，否则会出现选不中或误选。
> 不传该配置时行为与改动前完全一致。

### editMode 详解

| 值 | 说明 | initialData 行为 |
|----|------|-----------------|
| `'add'` | 新增模式 | 忽略 initialData，空白打开 |
| `'edit'` | 编辑-可修改 | 预填到右侧，可自由删除/取消勾选 |
| `'edit-disabled'` | 编辑-禁用 | 预填且锁定，不可删除/取消，左侧节点禁用 |

### validateApi 详解

```javascript
// 不传：保存时直接 emit confirm，不校验
// 传入：保存前调用，false 阻断并显示左下角提示

validateApi(selectedItems) {
  return api.checkSchedule(selectedItems).then(res => res.data.valid)
}
```

校验失败文案（固定）：
- 选机构：所选机构存在已设置排班人员, 点击下载以查看详情
- 选人员：所选人员范围存在已设置排班人员, 点击下载查看详情

### 默认数据源（不传 fetchApi 时）

组件未传 `fetchApi` 时，会调用 `./api.js` 中的 `getDefaultTreeList` 获取数据。

**当前实现**：返回 mock 数据（5000 节点）。

**切换到真实接口**：编辑 `src/components/SelectTreePanel/api.js`，启用注释中的 request 调用，删除 mock 部分即可。组件调用方无需任何改动。

```javascript
// api.js
export function getDefaultTreeList(params = {}) {
  return request({
    url: baseUrl + '/api/hrcloud/select-tree/getList',
    method: 'get',
    params
  }).then(res => {
    if (res.data.code === 0) return res.data.data || []
    return []
  })
}
```

---

## Events 事件

| 事件名 | 参数 | 说明 |
|--------|------|------|
| `update:visible` | `(Boolean)` | 弹窗关闭时（配合 `.sync`） |
| `confirm` | `(items: Array)` | 点击保存且校验通过时 |
| `cancel` | — | 点击取消时 |
| `change` | `(items: Array)` | 选中项变化（实时） |
| `download` | `(items: Array)` | 校验失败时点击"下载"按钮 |

---

## 使用示例

### 1. 新增选人员（带数据源 + 校验）

```vue
<template>
  <SelectTreePanel
    :visible.sync="showDialog"
    select-type="person"
    edit-mode="add"
    :fetch-api="fetchTree"
    :validate-api="checkSelection"
    @confirm="handleConfirm"
    @download="downloadDetail"
  />
</template>

<script>
export default {
  data() {
    return { showDialog: false }
  },
  methods: {
    fetchTree() {
      return queryUnOpenBankEmps().then(res => res.data.data || [])
    },
    checkSelection(items) {
      return api.validateSchedule(items).then(res => res.data.valid)
    },
    handleConfirm(items) {
      // items 是用户最终选中的人员数组
      this.submit(items)
    },
    downloadDetail(items) {
      api.downloadInvalidList(items)
    }
  }
}
</script>
```

### 2. 新增选组织

```vue
<SelectTreePanel
  :visible.sync="orgVisible"
  select-type="org"
  title="选择生效组织"
  edit-mode="add"
  :fetch-api="fetchOrgTree"
  @confirm="handleOrgConfirm"
/>
```

### 3. 编辑模式 - 可修改

```vue
<template>
  <SelectTreePanel
    :visible.sync="showDialog"
    select-type="person"
    edit-mode="edit"
    :initial-data="existingData"
    :fetch-api="fetchTree"
    @confirm="handleConfirm"
  />
</template>

<script>
export default {
  data() {
    return { showDialog: false, existingData: [] }
  },
  methods: {
    async openEdit(id) {
      const res = await api.getSavedSelection(id)
      this.existingData = res.data.data  // 后端返回的已保存数组
      this.showDialog = true
    }
  }
}
</script>
```

### 4. 编辑模式 - 禁用（不可取消已选）

```vue
<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  edit-mode="edit-disabled"
  :initial-data="existingData"
  :fetch-api="fetchTree"
  @confirm="handleConfirm"
/>
```

预填数据锁定，用户只能新增，不能删除/取消已有项。

### 5. 不需要校验的场景

```vue
<!-- 不传 validateApi 即可，保存时直接提交 -->
<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  :fetch-api="fetchTree"
  @confirm="handleConfirm"
/>
```

### 6. 嵌入式模式（不使用弹窗）

```vue
<template>
  <SelectTreePanel
    select-type="person"
    :use-dialog="false"
    :fetch-api="fetchTree"
    @change="handleChange"
  />
  <el-button @click="submit">提交</el-button>
</template>

<script>
export default {
  created() {
    // 不放到 data 里，避免 Vue 2 对大数组做响应式
    this._currentSelection = []
  },
  methods: {
    handleChange(items) {
      this._currentSelection = items
    },
    submit() {
      api.save(this._currentSelection)
    }
  }
}
</script>
```

### 7. 自定义 fetchApi（FormData）

```javascript
methods: {
  fetchTree() {
    const formData = new FormData()
    formData.append('type', 'cus')
    formData.append('batchId', this.batchId)
    return queryUnOpenBankEmps(formData).then(res => {
      if (res.data.code === 0) return res.data.data
      return []
    })
  }
}
```

---

## 数据格式

### fetchApi 返回的树节点

```javascript
{
  id: 'dept_tech',                    // 节点唯一 ID
  copId: 'dept_tech',                 // 业务 ID
  name: '技术研发部',                  // 显示名称
  type: 'org',                        // 'org' 组织 | 'person' 人员
  superId: 'root_001',                // 父级 ID
  orgFullName: '总公司>技术研发部',     // 组织全路径（仅组织节点）
  children: [...],                    // 子节点（递归）
  // 人员节点扩展字段
  gyh1: 'EMP1001',                    // 工号
  gyh2: '1',                          // 排班状态：'1' 已排班 | '0' 未排班
  gyh3: '月薪'                         // 计薪方式：'月薪' | '时薪'
}
```

### confirm 事件返回数据

**选人员**：

```javascript
[
  {
    id: 'p_001',
    copId: 'p_001',
    name: '张三',
    type: 'person',
    superId: 'dept_tech',
    superIdAndUserId: 'root_001dept_techp_001',
    gyh1: 'EMP1001',
    gyh2: '1',
    gyh3: '月薪',
    disabled: false
  }
]
```

**选组织**：

```javascript
[
  {
    id: 'dept_tech',
    copId: 'dept_tech',
    name: '技术研发部',
    type: 'org',
    superId: 'root_001',
    orgFullName: '总公司>技术研发部',
    disabled: false
  }
]
```

> 编辑模式时 `initialData` 的格式与 `confirm` 事件返回值完全一致，后端怎么存的就怎么传。

---

## 两种选择模式行为对比

### 选人员（selectType="person"）

- 左侧树按组织展示员工（组织 + 人员）
- 勾选组织 = 全选其下所有员工（含下级组织）
- **一键全选**：仅选当前筛选后可见的人员（上限 1000 人）
- **批量搜索**：工号/姓名，中英文逗号分隔，上限 50 个关键词
- 筛选条件：搜索框、排班状态、计薪方式
- 右侧人员卡片，支持单个删除和一键清空

### 选组织（selectType="org"）

- 左侧树仅显示组织节点（过滤掉人员）
- 勾选某组织后对其及所有下级生效
- 勾选后下级组织自动禁用
- 先选下级再选上级时，取消下级勾选，按上级处理
- 默认展开根节点和第一级子组织

---

## 性能建议

### 1. 大数据量不要用 v-model 双向绑定

```javascript
// ❌ 不推荐：v-model 会触发父组件对大数组做响应式追踪
<SelectTreePanel v-model="selectedList" />

// ✅ 推荐：只在 confirm 时拿一次结果
<SelectTreePanel @confirm="handleConfirm" />
```

### 2. 嵌入式模式下不要把 change 数据存到响应式 data

```javascript
created() {
  // 用普通属性存大数组，避免 Vue 2 reactive 遍历每个字段
  this._currentSelection = []
},
methods: {
  handleChange(items) {
    this._currentSelection = items
    this.selectedCount = items.length  // 只把轻量值放 reactive
  }
}
```

### 3. fetchApi 返回数据量大时

- 组件内部已用 vue-easy-tree 虚拟滚动，5000+ 节点不卡
- 但 `fetchApi` 自己的 JSON 解析和首次响应式追踪会有开销
- 考虑后端分页或按需加载

---

## 依赖

- `element-ui` ^2.15
- `@wchbrad/vue-easy-tree` ^1.x（虚拟滚动树）

---

## 完整 API 速查

```vue
<SelectTreePanel
  :visible.sync="showDialog"      <!-- 必传，控制显隐 -->
  select-type="person"             <!-- 必传，'person' | 'org' -->
  edit-mode="add"                  <!-- 'add' | 'edit' | 'edit-disabled' -->
  :initial-data="[]"               <!-- 编辑模式传入 -->
  :fetch-api="fetchTree"           <!-- 数据源 -->
  :validate-api="checkSelection"   <!-- 可选，保存前校验 -->
  title="自定义标题"
  dialog-width="900px"
  :max-count="0"
  :use-dialog="true"
  @confirm="onConfirm"             <!-- 保存成功 -->
  @cancel="onCancel"               <!-- 取消 -->
  @change="onChange"               <!-- 选中变化 -->
  @download="onDownload"           <!-- 校验失败下载 -->
/>
```
