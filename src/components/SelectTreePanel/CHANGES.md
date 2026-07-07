# SelectTreePanel 组件改动说明

> 本文档记录本次需求对 `SelectTreePanel` 组件的全部改动，方便复制到真实项目中使用。
> **涉及文件**：
> - `src/components/SelectTreePanel/PanelBody.vue`（主改动）
> - `src/components/SelectTreePanel/index.vue`（新增 prop 透传）
> - `src/views/select-tree-demo/index.vue`（演示文档页，示例 8 / 9）

## 需求概述

1. **左侧「人员类型」筛选**：内置人员类型下拉，按人员 `perType` 字段过滤
2. **右侧已选人员名称筛选**：`rightFilter=true` 开启；有筛选时「清空」只清筛选结果，无筛选时清空全部
3. **左侧筛选布局可配置**：`filterLayout` 字符串按顺序控制左侧筛选框显示与排列（对标 element-ui 的 `layout`）
4. **模拟数据**：15000 人中随机挑选 500 人分配 `perType`（后续接口对接后可移除）

---

## 一、`PanelBody.vue` 顶部常量

在 `TREE_SIZE_THRESHOLD` 常量后新增：

```javascript
// ===== 新增：左侧筛选项布局默认值 =====
// 类似 element-ui 的 layout，按字符串顺序渲染对应筛选框，逗号分隔。
// 支持的 key：name(名称/工号搜索) / personType(人员类型) / classManagerId(排班状态) / payStructure(计薪方式)
// 默认全部显示，保持向后兼容。
const DEFAULT_FILTER_LAYOUT = "name, personType, classManagerId, payStructure";
```

---

## 二、`PanelBody.vue` — `props` 新增

在 `showPayStructure` prop 后新增两个 prop：

```javascript
// ===== 新增：左侧筛选项布局配置 =====
// 类似 element-ui 的 layout，用逗号分隔的字符串按顺序控制左侧筛选框的显示与排列。
// 支持的 key：'name'(名称/工号搜索) / 'personType'(人员类型) / 'classManagerId'(排班状态) / 'payStructure'(计薪方式)
// 示例：filterLayout="name, personType" 只显示搜索框和人员类型两项。
// 注意：payStructure 额外受 showPayStructure 控制，为 false 时即使 layout 含 payStructure 也隐藏。
filterLayout: { type: String, default: DEFAULT_FILTER_LAYOUT },
// ===== 新增：是否显示右侧「已选人员」筛选框 =====
// 默认 false（不展示）；传 true 时在右侧已选列表顶部显示按名称筛选的搜索框。
rightFilter: { type: Boolean, default: false },
```

---

## 三、`PanelBody.vue` — `data()` 新增字段

在 `totalPersonCount` 后追加：

```javascript
// ===== 新增：人员类型筛选相关 =====
personTypeList: [
  { CODEITEMID: '50010001', CODEITEMNAME: '合伙人' },
  { CODEITEMID: '50010002', CODEITEMNAME: '员工' },
  { CODEITEMID: '50010003', CODEITEMNAME: '实习生' },
  { CODEITEMID: '50010004', CODEITEMNAME: '高管' },
  { CODEITEMID: '50010005', CODEITEMNAME: '总监' },
  { CODEITEMID: '50010006', CODEITEMNAME: '临时工' }
], // 人员类型选项列表（模拟数据，后续改为接口获取）
selectedPersonType: '', // 当前选中的人员类型 ID
// ===== 新增：右侧已选人员筛选相关 =====
rightSearchKeyword: '' // 右侧搜索关键词
```

> **接口对接提示**：`personTypeList` 后续改为接口返回的 `data` 数组即可，字段名保持 `CODEITEMID` / `CODEITEMNAME`。

---

## 四、`PanelBody.vue` — 模板改动

### 4.1 左侧筛选区：改为按 `filterLayout` 顺序渲染

将原来固定顺序的「搜索框 + 三个下拉」整段，替换为 `v-for` 遍历 `filterLayoutList` 动态渲染：

```vue
<!--
  选人员模式：按 filterLayout 配置顺序渲染筛选项
  - 通过 filterLayout 字符串控制显示哪些筛选框及顺序（类似 element-ui 的 layout）
  - 支持的 key：name(名称/工号搜索) / personType(人员类型) / classManagerId(排班状态) / payStructure(计薪方式)
  - payStructure 额外受 showPayStructure 控制：为 false 时即使 layout 含 payStructure 也隐藏
  - 各项 flex 等分（flex:1），隐藏后剩余项自动等分整行宽度
-->
<div
  v-if="selectType === 'person'"
  class="filter-area"
>
  <div class="filter-row">
    <template v-for="key in filterLayoutList">
      <!-- 名称/工号搜索 -->
      <el-input
        v-if="key === 'name'"
        :key="key"
        v-model="searchText"
        prefix-icon="el-icon-search"
        placeholder="请输入人员名称,工号搜索"
        clearable
        size="small"
        class="filter-cell filter-input"
        @input="debouncedPersonSearch"
        @clear="runPersonSearch"
      />
      <!-- 人员类型 -->
      <el-select
        v-else-if="key === 'personType'"
        :key="key"
        v-model="selectedPersonType"
        placeholder="全部人员类型"
        clearable
        size="small"
        class="filter-cell"
        @change="runPersonSearch"
      >
        <el-option
          v-for="item in personTypeList"
          :key="item.CODEITEMID"
          :label="item.CODEITEMNAME"
          :value="item.CODEITEMID"
        />
      </el-select>
      <!-- 排班状态 -->
      <el-select
        v-else-if="key === 'classManagerId'"
        :key="key"
        v-model="filterClassManagerId"
        placeholder="排班状态"
        clearable
        size="small"
        class="filter-cell"
        @change="runPersonSearch"
      >
        <el-option label="已排班" value="1" />
        <el-option label="未排班" value="0" />
      </el-select>
      <!-- 计薪方式（额外受 showPayStructure 控制） -->
      <el-select
        v-else-if="key === 'payStructure' && showPayStructure"
        :key="key"
        v-model="filterPayStructure"
        placeholder="计薪方式"
        clearable
        size="small"
        class="filter-cell"
        @change="runPersonSearch"
      >
        <el-option label="时薪" value="60010001" />
        <el-option label="月薪" value="60010002" />
      </el-select>
    </template>
  </div>
</div>
```

### 4.2 右侧已选区改动

**（1）已选数量改用 `filteredSelectedItems.length`**（筛选后显示筛选数量）：

```vue
<span class="panel-count">
  已选 <em>{{ filteredSelectedItems.length }}</em>
  {{ selectType === "person" ? "个人员" : "个组织" }}
</span>
```

**（2）清空按钮文本动态化**（提示当前清空范围）：

```vue
<el-button type="text" size="small" class="btn-clear" @click="handleClear">
  <i class="el-icon-delete" /> {{ rightSearchKeyword ? '清空筛选结果' : '清空' }}
</el-button>
```

**（3）在 `panel-header` 之后、`selected-list` 之前，新增筛选框（由 `rightFilter` 控制显隐）**：

```vue
<!-- ===== 新增：右侧筛选输入框（由 rightFilter 控制显隐，默认不展示） ===== -->
<div
  v-if="selectType === 'person' && rightFilter"
  class="right-filter-area"
>
  <el-input
    v-model="rightSearchKeyword"
    prefix-icon="el-icon-search"
    placeholder="搜索已选人员"
    clearable
    size="small"
    class="right-filter-input"
  />
</div>
```

**（4）非虚拟滚动模式的 `v-for` 改用 `filteredSelectedItems`**：

```vue
<template v-else>
  <div
    v-for="item in filteredSelectedItems"
    :key="item.id"
    class="selected-item"
  >
```

---

## 五、`PanelBody.vue` — `computed` 改动

### 5.1 新增 `filterLayoutList`（解析左侧布局字符串）

在 `treeProps` 之后新增：

```javascript
// ===== 新增：解析 filterLayout 字符串为数组 =====
// 支持中英文逗号分隔、去空格；仅保留合法 key，防止误传导致渲染异常。
// 渲染顺序即数组顺序（对标 element-ui layout）。
filterLayoutList() {
  const VALID_KEYS = ["name", "personType", "classManagerId", "payStructure"];
  return (this.filterLayout || "")
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter((key) => VALID_KEYS.includes(key));
},
```

### 5.2 新增 `filteredSelectedItems`（右侧筛选核心）

```javascript
// ===== 新增：右侧已选人员筛选计算属性 =====
filteredSelectedItems() {
  if (!this.rightSearchKeyword || !this.rightSearchKeyword.trim()) {
    return this.selectedItems;
  }
  const keyword = this.rightSearchKeyword.trim().toLowerCase();
  return this.selectedItems.filter((item) =>
    item.name.toLowerCase().includes(keyword)
  );
},
```

### 5.3 虚拟滚动相关计算属性改用 `filteredSelectedItems`

```javascript
// useVirtualScroll
useVirtualScroll() {
  return (
    this.selectType === "person" &&
    this.filteredSelectedItems.length >= this.virtualScrollThreshold
  );
},
// rowCount
rowCount() {
  return Math.ceil(this.filteredSelectedItems.length / this.itemsPerRow);
},
// visibleItems
visibleItems() {
  if (!this.useVirtualScroll) return this.filteredSelectedItems;
  const start = this.visibleRowStart * this.itemsPerRow;
  const end = this.visibleRowEnd * this.itemsPerRow;
  return this.filteredSelectedItems.slice(start, end);
},
```

> 这三处确保右侧筛选后虚拟滚动仍能正确工作（占位高度、切片渲染都基于筛选结果）。

---

## 六、`PanelBody.vue` — `methods` 改动

### 6.1 `loadData` 中新增 `perType` 分配调用

在 `let data = await fetcher({});` 之后、`if (this.selectType === "org")` 之前插入：

```javascript
// ===== 新增：为人员数据添加 perType 属性（模拟数据） =====
if (this.selectType === "person") {
  this.assignPersonTypes(data);
}
```

### 6.2 新增 `assignPersonTypes` 方法（模拟数据，接口对接后可删除）

在 `stripPersons` 方法之前新增：

```javascri

### 6.3 `runPersonSearch` 中传入 `personType`

`this.$refs.tree.filter({...})` 的参数对象增加一行：

```javascript
this.$refs.tree.filter({
  text: this.searchText,
  classManagerId: this.filterClassManagerId,
  payStructure: this.filterPayStructure,
  personType: this.selectedPersonType, // 新增：人员类型筛选
});
```

### 6.4 `filterNode` 增加人员类型匹配（左侧树筛选）

```javascript
filterNode(value, data) {
  if (this.selectType === "org") {
    if (!value) return true;
    return this.isOrgNode(data) && data.name.indexOf(value) !== -1;
  }
  const { text, classManagerId, payStructure, personType } = value || {};
  if (!text && !classManagerId && !payStructure && !personType) return true;
  if (this.isOrgNode(data)) return true;
  const keywords = this.parseKeywords(text);
  const matchText =
    keywords.length === 0 ||
    keywords.some(
      (kw) => data.name.includes(kw) || (data.jobNo && data.jobNo.includes(kw))
    );
  const matchClassManagerId =
    !classManagerId ||
    (classManagerId === "1" ? !!data.classManagerId : !data.classManagerId);
  const matchPayStructure =
    !payStructure || data.payStructure === payStructure;
  // 新增：人员类型筛选逻辑
  const matchPersonType =
    !personType || data.perType === personType;
  return matchText && matchClassManagerId && matchPayStructure && matchPersonType;
},
```

### 6.5 `handleClear` 支持筛选后的智能清空

替换整个 `handleClear` 方法：

```javascript
/**
 * 一键清空（保留 disabled 项），选组织模式下恢复所有节点可选
 * ===== 新增：支持右侧筛选后的智能清空 =====
 * - 有筛选关键词：只清空筛选结果
 * - 无筛选关键词：清空所有已选项
 */
handleClear() {
  // loading 期间忽略重复点击
  if (this.loading) return;

  // ===== 新增：右侧筛选模式下，只清空筛选结果 =====
  if (this.rightSearchKeyword && this.rightSearchKeyword.trim()) {
    // 有筛选关键词：只清空筛选后的数据
    const idsToRemove = this.filteredSelectedItems.map((item) => item.id);
    this.selectedItems = this.selectedItems.filter(
      (item) => !idsToRemove.includes(item.id)
    );
    // 取消树的勾选状态
    idsToRemove.forEach((id) => {
      this.$refs.tree.setChecked(id, false);
    });
    // 选组织模式：恢复被移除组织的下级可选
    if (this.selectType === "org") {
      idsToRemove.forEach((id) => {
        const treeNode = this.findNodeById(this.treeData, id);
        if (treeNode) this.enableDescendants(treeNode);
      });
      // 重新对其他已选组织的下级禁用
      this.selectedItems.forEach((selected) => {
        const selNode = this.findNodeById(this.treeData, selected.id);
        if (selNode) this.disableDescendants(selNode);
      });
    }
    this.emitChange();
    return;
  }

  // ===== 原有逻辑：无筛选时清空全部 =====
  if (this.shouldShowLoadingForTree()) {
    this.runWithLoading(() => this.doClear(true));
  } else {
    this.doClear(false);
  }
},
```

### 6.6 `getFilteredVisiblePersons` 增加人员类型筛选（全选核心）

> **关键修复**：不加这段，筛选「合伙人」后点「全选」会选中所有人而非筛选后的人员。

`return allPersons.filter((p) => {...})` 内，`matchPayStructure` 之后增加 `matchPersonType`：

```javascript
getFilteredVisiblePersons() {
  const allPersons = Array.isArray(this._allPersons)
    ? this._allPersons
    : this.flattenPersons(this.treeData);
  const keywords = this.parseKeywords(this.searchText);
  return allPersons.filter((p) => {
    const matchText =
      keywords.length === 0 ||
      keywords.some(
        (kw) => p.name.includes(kw) || (p.jobNo && p.jobNo.includes(kw))
      );
    const matchClassManagerId =
      !this.filterClassManagerId ||
      (this.filterClassManagerId === "1"
        ? !!p.classManagerId
        : !p.classManagerId);
    const matchPayStructure =
      !this.filterPayStructure ||
      p.payStructure === this.filterPayStructure;
    // 新增：人员类型筛选逻辑
    const matchPersonType =
      !this.selectedPersonType || p.perType === this.selectedPersonType;
    return matchText && matchClassManagerId && matchPayStructure && matchPersonType;
  });
},
```

---

## 七、`PanelBody.vue` — `<style>` 新增右侧筛选框样式

在 `.filter-area {...}` 之后新增：

```less
// ===== 新增：右侧筛选输入框样式 =====
.right-filter-area {
  padding: 8px 10px;
  border-bottom: 1px solid #ebeef5;
  .right-filter-input {
    width: 100%;
  }
}
```

---

## 八、`index.vue` — 新增 prop 声明与透传

### 8.1 `props` 新增

在 `showPayStructure` prop 后新增：

```javascript
// 左侧筛选项布局配置（透传给 PanelBody）。
// 类似 element-ui 的 layout，用逗号分隔字符串按顺序控制左侧筛选框显示与排列。
// 支持的 key：'name' / 'personType' / 'classManagerId' / 'payStructure'。
filterLayout: { type: String, default: 'name, personType, classManagerId, payStructure' },
// 是否显示右侧「已选人员」筛选框（透传给 PanelBody）。默认 false 不展示。
rightFilter: { type: Boolean, default: false }
```

### 8.2 两处 `<PanelBody>`（Dialog 模式 + 嵌入式模式）都增加透传

```vue
<PanelBody
  ...
  :show-pay-structure="showPayStructure"
  :filter-layout="filterLayout"
  :right-filter="rightFilter"
  @change="handleChange"
/>
```

---

## 九、使用示例

```vue
<!-- 只显示「搜索 + 人员类型」，且人员类型排在搜索框右侧 -->
<SelectTreePanel
  :visible.sync="visible"
  select-type="person"
  filter-layout="name, personType"
  :fetch-api="fetchPersonTree"
  @confirm="onConfirm"
/>

<!-- 开启右侧已选筛选 -->
<SelectTreePanel
  :visible.sync="visible"
  select-type="person"
  :right-filter="true"
  :fetch-api="fetchPersonTree"
  @confirm="onConfirm"
/>

<!-- 组合：自定义左侧布局 + 右侧筛选 -->
<SelectTreePanel
  :visible.sync="visible"
  select-type="person"
  filter-layout="name, personType, classManagerId"
  :right-filter="true"
  :fetch-api="fetchPersonTree"
  @confirm="onConfirm"
/>
```

---

## 十、`filterLayout` key 说明

| key | 对应筛选框 | 备注 |
|-----|-----------|------|
| `name` | 名称/工号搜索框 | el-input，支持逗号分隔批量、防抖 |
| `personType` | 人员类型下拉 | 按 `perType` 过滤 |
| `classManagerId` | 排班状态下拉 | 已排班 / 未排班 |
| `payStructure` | 计薪方式下拉 | 时薪 / 月薪，额外受 `showPayStructure` 控制 |

- 顺序即字符串顺序，缺省的 key 不渲染
- 非法 key 会被自动过滤，不会报错
- 默认 `"name, personType, classManagerId, payStructure"`（全部显示，向后兼容）

---

## 十一、测试要点

- [ ] `filterLayout` 默认时，左侧显示全部 4 个筛选框，顺序为 搜索/人员类型/排班/计薪
- [ ] `filterLayout="name, personType"` 时只显示搜索框和人员类型两项，且按此顺序
- [ ] `filterLayout` 含 `payStructure` 但 `showPayStructure=false` 时，计薪方式仍隐藏
- [ ] 选择人员类型「合伙人」，左侧树只显示合伙人
- [ ] 选择类型后点「全选」，只选中筛选后的人员（**非全部**）
- [ ] 类型筛选可与名称搜索、排班状态、计薪方式叠加使用
- [ ] `rightFilter=false`（默认）时右侧无筛选框
- [ ] `rightFilter=true` 时右侧出现筛选框，输入名称已选列表实时筛选，数量同步更新
- [ ] 有筛选关键词时点「清空筛选结果」，只清掉筛选出的项
- [ ] 无筛选关键词时点「清空」，清空全部已选
- [ ] 已选 100+ 人时，右侧筛选后虚拟滚动正常渲染与滚动

---

## 十二、接口对接备注

1. **人员类型下拉数据**：将 `data().personTypeList` 改为接口返回值（保持字段 `CODEITEMID` / `CODEITEMNAME`）
2. **人员 perType 字段**：接口应在每个人员节点返回真实 `perType`，届时**删除 `assignPersonTypes` 方法及其在 `loadData` 中的调用**
