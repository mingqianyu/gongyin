# SelectTreePanel 组件改动说明 · 右侧三条件筛选

> 本文档记录本次需求对 `SelectTreePanel` 组件的全部改动，方便复制到真实项目中使用。
> **涉及文件**：
> - `src/components/SelectTreePanel/PanelBody.vue`（主改动）
> - `src/views/select-tree-demo/index.vue`（示例 9 文案更新，可选）

## 需求概述

在原「右侧已选人员名称筛选」的基础上，把右侧筛选升级为**三条件筛选**，与左侧筛选项对齐（除人员类型外）：

1. **姓名/工号查询**：中英文逗号分隔，最多 50 个
2. **排班状态筛选**：已排班 / 未排班
3. **计薪方式筛选**：时薪 / 月薪（与左侧一致，受 `showPayStructure` 控制）

交互规则：

- 三条件叠加过滤右侧「已选人员」列表
- 点击「清空」：只清空**符合当前筛选条件**的人员
- 只有**所有筛选条件都为空**时，「清空」才清空全部
- 显隐仍由 `rightFilter` 总开关控制（默认 `false` 不展示）

> **左右完全隔离**：右侧筛选只过滤「已选列表」，不触碰左侧树的 `runPersonSearch` / `filterNode` / `getFilteredVisiblePersons`。
> **虚拟滚动自动生效**：右侧虚拟滚动相关 computed 已全部基于 `filteredSelectedItems`，扩展该 computed 后无需额外改动。

---

## 零、新增需求：以 `id` 作为唯一标识（`useIdAsKey`）

> **背景**：实际使用中，前端选中的人员/部门传给后端后，后端**没有存储 `superIdAndUserId` 字段**，
> 编辑时只回传 `{ id, copId, name, type }`。
> 而组件原本全链路以 `superIdAndUserId` 作为唯一键，导致：
> - `getUniqueKey(initialData)` 退化为 `id`（如 `"p_001"`）
> - 树节点来自接口、`node-key` 值为 `"root_001dept_techp_001"`
> - `setChecked("p_001", true)` 在树内查不到 → **已选人员和部门无法复现**
> - `edit-disabled` 的锁定集合同样匹配不上
> - 已选列表 `:key="item.superIdAndUserId"` 为 `undefined`，触发 Vue 重复 key 警告

### 0.1 配置项

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `useIdAsKey` | Boolean | `false` | `false`：以 `superIdAndUserId` 作为唯一标识（原有逻辑，零影响）<br>`true`：以 `id` 作为唯一标识 |

> **前提**：`id` 在整棵树内（人员 + 部门）唯一。后端已确认唯一，故不做 id 撞号的兼容处理。

### 0.2 `index.vue` 改动

1. `props` 新增：

```javascript
// false（默认）：以 superIdAndUserId 作为唯一标识，保持原有逻辑不变。
// true：以 id 作为唯一标识。适用于后端未存储 superIdAndUserId、编辑时只回传
//      { id, copId, name, type } 的场景，否则预填数据无法在树中定位、编辑态无法复现。
// 前提：后端返回的 id 在整棵树内（人员 + 部门）唯一。
useIdAsKey: { type: Boolean, default: false }
```

2. 两处 `<PanelBody>`（Dialog 外壳 + 嵌入式）均透传 `:use-id-as-key="useIdAsKey"`。

### 0.3 `PanelBody.vue` 改动

**① `props` 新增 `useIdAsKey`（同上）**

**② 新增 `computed.uniqueKeyField`**

供 `vue-easy-tree` 的 `node-key` 使用，必须与 `getUniqueKey` 口径一致：

```javascript
uniqueKeyField() {
  return this.useIdAsKey ? 'id' : 'superIdAndUserId'
}
```

**③ 模板改动（3 处）**

| 位置 | 改动前 | 改动后 |
|---|---|---|
| 树 | `node-key="superIdAndUserId"` | `:node-key="uniqueKeyField"` |
| 已选列表（虚拟滚动） | `:key="item.superIdAndUserId"` | `:key="getUniqueKey(item)"` |
| 已选列表（普通） | `:key="item.superIdAndUserId"` | `:key="getUniqueKey(item)"` |

**④ `getUniqueKey` 按配置分支**

```javascript
getUniqueKey(item) {
  if (this.useIdAsKey) return item.id
  return item.superIdAndUserId || item.id
}
```

**⑤ `normalizeUniqueKey` 在 id 模式下跳过**

```javascript
normalizeUniqueKey(nodes) {
  // useIdAsKey 模式下直接以 id 作键，无需注入 superIdAndUserId，
  // 也就不必依赖「后端保证 superIdAndUserId 必返回」这一前提。
  if (this.useIdAsKey || !nodes) return
  // ...原逻辑
}
```

**⑥ 其余链路零改动、自动生效**

以下方法本来就统一走 `getUniqueKey`，无需逐处修改：

`initPanel`（disabledIdSet）、`initPreselectedItems`、`getDefaultExpandedKeys`（expandedKeys）、
`buildNodeMap` / `findNodeById` / `_nodeMap`、`markDisabledNodes`、`handleOrgCheck`、
`removePersonFromSelected`、`handlePersonCheck`、`doSelectAll`、`handleClear`、`syncTreeCheckedKeys`。

**⑦ `confirm` 返回结构**

id 模式下若节点本身没有 `superIdAndUserId`，返回项中该字段为 `undefined`（保留字段、不做裁剪）。
后端不存该字段，故对外无影响。

### 0.4 示例页与文档

- `select-tree-demo/index.vue` 新增 **示例 10：以 id 作为唯一标识 (useIdAsKey)**，
  预填数据为后端实际格式 `{ id, copId, name, type }`，用于验证编辑态复现。
- 组件参数表 `propsTable` 增加 `useIdAsKey` 行。

### 0.5 测试要点

- [ ] 不传 / 传 `false`：原有选人员、选组织、编辑复现行为与改动前完全一致
- [ ] 传 `true` + `initialData` 只含 `{ id, copId, name, type }`：已选人员和部门正确复现并勾选
- [ ] 传 `true` + `edit-disabled`：预填项在树中被禁用、右侧不可删除
- [ ] 传 `true` + `selectType="org"`：部门预填复现，下级禁用逻辑正常
- [ ] 传 `true` 时控制台无 Vue duplicate key 警告
- [ ] 传 `true` 时全选 / 清空 / 单项删除 / 右侧筛选后清空均正常

---

## 一、`PanelBody.vue` — `data()` 新增字段

将原来的单个 `rightSearchKeyword` 扩展为三个独立字段（**不复用左侧 `filterClassManagerId` / `filterPayStructure`**，避免左右串扰）：

```javascript
// ===== 新增：右侧已选人员筛选相关 =====
rightSearchKeyword: '', // 右侧姓名/工号关键词（中英文逗号分隔，最多50）
rightClassManagerId: '', // 右侧排班状态筛选：'1'=已排班，'0'=未排班，''=全部
rightPayStructure: '' // 右侧计薪方式筛选：'60010001'=时薪，'60010002'=月薪
```

---

## 二、`PanelBody.vue` — `computed` 改动

### 2.1 新增 `hasRightFilter`（右侧是否存在任一筛选条件）

供「清空逻辑」和「按钮文案」共用：

```javascript
// ===== 新增：右侧是否存在任一筛选条件（供清空逻辑 / 按钮文案共用） =====
hasRightFilter() {
  return !!(
    (this.rightSearchKeyword && this.rightSearchKeyword.trim()) ||
    this.rightClassManagerId ||
    this.rightPayStructure
  );
},
```

### 2.2 改造 `filteredSelectedItems`（右侧筛选核心，单条件 → 三条件叠加）

```javascript
// ===== 新增：右侧已选人员筛选计算属性（姓名工号 / 排班 / 计薪 三条件叠加） =====
// 姓名/工号复用左侧 parseKeywords（中英文逗号分隔、区分大小写），最多 50 个静默截断。
// 超限提示放在 watch.rightSearchKeyword 中，避免 computed 因 selectedItems 变化反复弹窗。
// 虚拟滚动相关 computed 均基于本结果，故筛选后虚拟滚动自动生效。
filteredSelectedItems() {
  if (!this.hasRightFilter) {
    return this.selectedItems;
  }
  // 与左侧一致：批量上限 50，超出取前 50
  const keywords = this.parseKeywords(this.rightSearchKeyword).slice(0, 50);
  return this.selectedItems.filter((item) => {
    const matchText =
      keywords.length === 0 ||
      keywords.some(
        (kw) =>
          item.name.includes(kw) || (item.jobNo && item.jobNo.includes(kw))
      );
    const matchClassManagerId =
      !this.rightClassManagerId ||
      (this.rightClassManagerId === "1"
        ? !!item.classManagerId
        : !item.classManagerId);
    const matchPayStructure =
      !this.rightPayStructure ||
      item.payStructure === this.rightPayStructure;
    return matchText && matchClassManagerId && matchPayStructure;
  });
},
```

> **为什么 `$message` 不放在这里**：`filteredSelectedItems` 依赖 `selectedItems`，每次增删人员都会重新求值。若把「超 50」提示写在 computed 里，会导致移除人员时也反复弹窗。故把提示移到下方 watch。

> **依赖前提**：`selectedItems` 每一项都已带 `jobNo` / `classManagerId` / `payStructure` 字段（由 `addPersonToSelected` 写入），因此右侧无需改数据结构即可过滤。

---

## 三、`PanelBody.vue` — `watch` 新增超限提示

在 `watch` 里新增对 `rightSearchKeyword` 的监听，只在用户改关键词时提示一次（不受 `selectedItems` 变化影响）：

```javascript
watch: {
  useVirtualScroll(enabled) {
    if (enabled) this.$nextTick(() => this.measureViewport());
  },
  // ===== 新增：右侧关键词超 50 个时提示一次（放 watch 避免 computed 反复弹窗） =====
  rightSearchKeyword(val) {
    if (this.parseKeywords(val).length > 50) {
      this.$message.warning("批量搜索上限为50人，已截取前50个");
    }
  },
},
```

---

## 四、`PanelBody.vue` — 模板改动

### 4.1 右侧筛选区：单输入框 → 三控件

将原来 `.right-filter-area` 里的单个 `el-input`，替换为「姓名工号 + 排班 + 计薪」三控件（计薪 `v-if="showPayStructure"` 与左侧一致受控）：

```vue
<!-- ===== 右侧筛选区（由 rightFilter 控制显隐，默认不展示）：姓名工号 / 排班 / 计薪 ===== -->
<div
  v-if="selectType === 'person' && rightFilter"
  class="right-filter-area"
>
  <div class="filter-row">
    <!-- 姓名/工号（中英文逗号分隔，最多50） -->
    <el-input
      v-model="rightSearchKeyword"
      prefix-icon="el-icon-search"
      placeholder="姓名/工号，逗号分隔最多50"
      clearable
      size="small"
      class="filter-cell"
    />
    <!-- 排班状态 -->
    <el-select
      v-model="rightClassManagerId"
      placeholder="排班状态"
      clearable
      size="small"
      class="filter-cell"
    >
      <el-option
        label="已排班"
        value="1"
      />
      <el-option
        label="未排班"
        value="0"
      />
    </el-select>
    <!-- 计薪方式（与左侧一致受 showPayStructure 控制） -->
    <el-select
      v-if="showPayStructure"
      v-model="rightPayStructure"
      placeholder="计薪方式"
      clearable
      size="small"
      class="filter-cell"
    >
      <el-option
        label="时薪"
        value="60010001"
      />
      <el-option
        label="月薪"
        value="60010002"
      />
    </el-select>
  </div>
</div>
```

### 4.2 清空按钮文案动态化（判断从 `rightSearchKeyword` 改为 `hasRightFilter`）

```vue
<el-button type="text" size="small" class="btn-clear" @click="handleClear">
  <i class="el-icon-delete" /> {{ hasRightFilter ? '清空筛选结果' : '清空' }}
</el-button>
```

> 已选数量沿用 `filteredSelectedItems.length`（筛选后显示筛选数量），无需改动。

---

## 五、`PanelBody.vue` — `handleClear` 判断条件改造

把「是否处于筛选态」的判断从「仅看 `rightSearchKeyword`」改为「看 `hasRightFilter`」。分支内部的移除逻辑（移除 `filteredSelectedItems` 的 id + `setChecked(false)` + org 恢复下级可选）保持不变：

```javascript
handleClear() {
  // loading 期间忽略重复点击
  if (this.loading) return;

  // ===== 右侧存在任一筛选条件时，只清空筛选结果 =====
  if (this.hasRightFilter) {
    // 有筛选：只清空筛选后（filteredSelectedItems）的数据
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

> **仅改动首行判断** `if (this.rightSearchKeyword && this.rightSearchKeyword.trim())` → `if (this.hasRightFilter)`，其余保持原样。

---
 
## 八、`select-tree-demo/index.vue` — 示例页文案更新（可选）

仅文案更新，无逻辑改动。三处：

1. 顶部特性列表「右侧已选筛选」条目：

```html
<li><strong>右侧已选筛选</strong>：<code>rightFilter=true</code> 开启右侧「姓名工号 / 排班 / 计薪方式」三条件筛选；有筛选时「清空」只清符合筛选条件的人员，全部条件为空时才清空全部</li>
```

2. 示例 9 说明文案：

```html
<h3 class="sub-title">示例 9：开启右侧已选筛选 (rightFilter)</h3>
<p class="hint">
  <code>rightFilter</code> 默认 <code>false</code> 不展示右侧筛选框。传 <code>:right-filter="true"</code> 后，
  右侧已选列表顶部出现三个筛选条件：<strong>姓名/工号</strong>（中英文逗号分隔，最多 50 个）、<strong>排班状态</strong>、<strong>计薪方式</strong>（计薪与左侧一致受 <code>showPayStructure</code> 控制）。
  三条件叠加过滤已选人员；此时点击「清空」只清除<strong>符合筛选条件</strong>的人员，只有所有筛选条件都为空时才清空全部。
  建议先勾选多名人员，再在右侧组合筛选体验。
</p>
```

3. props 表格 `rightFilter` 描述：

```javascript
{ name: 'rightFilter', type: 'Boolean', default: 'false', desc: '是否显示右侧「已选人员」筛选框，默认不展示；开启后可按姓名/工号、排班状态、计薪方式三条件筛选已选人员，并支持只清空符合筛选条件的人员' },
```

---

## 九、改动清单速查表

| # | 位置 | 改动 | 漏了会怎样 |
|---|------|------|-----------|
| ① | `data()` | 由单字段扩为 3 个右侧筛选字段 | v-model 无处绑定 |
| ② | `computed.hasRightFilter` | 新增「任一条件非空」判断 | 清空/文案无法判断筛选态 |
| ③ | `computed.filteredSelectedItems` | 单条件 → 三条件叠加 | 排班/计薪筛选不生效 |
| ④ | `watch.rightSearchKeyword` | 超 50 提示 | 无提示（不影响功能） |
| ⑤ | 模板右侧筛选区 | 单输入框 → 3 控件 | 没有排班/计薪筛选框 |
| ⑥ | 清空按钮文案 | 改用 `hasRightFilter` | 有排班/计薪筛选时文案不对 |
| ⑦ | `handleClear` | 判断改用 `hasRightFilter` | 只用排班/计薪筛选时点清空会全清 |
| ⑧ | `initPanel` / `reset` | 补重置 3 个右侧字段 | 重开弹窗残留右侧筛选 |
| ⑨ | `<style>` | `.right-filter-area` 补等分样式 | 三控件不等分、排版乱 |

---

## 十、设计要点（记忆点）

1. **右侧独立字段**：`rightClassManagerId` / `rightPayStructure` 与左侧 `filterClassManagerId` / `filterPayStructure` **完全分离**，左右筛选互不影响。
2. **左右隔离**：右侧只过滤 `selectedItems`（已选列表），不碰左侧树过滤链路。
3. **虚拟滚动零改动**：右侧虚拟滚动相关 computed 已基于 `filteredSelectedItems`，扩展后自动生效。
4. **`$message` 移出 computed**：副作用放 `watch.rightSearchKeyword`，避免 `selectedItems` 变化时误触发弹窗。
5. **计薪一致受控**：右侧计薪方式与左侧同样受 `showPayStructure` 控制。

---

## 十一、测试要点

- [ ] `rightFilter=true` 时右侧出现三个筛选框：姓名工号 / 排班 / 计薪
- [ ] `rightFilter=false`（默认）时右侧无筛选框
- [ ] `showPayStructure=false` 时右侧计薪方式隐藏，剩余两项自动等分
- [ ] 姓名/工号支持中英文逗号分隔批量，超 50 个提示并只取前 50
- [ ] 排班、计薪单独筛选 / 组合筛选，已选列表实时过滤，数量同步更新
- [ ] 有筛选条件时点「清空」→ 只清掉符合条件的人员，其余保留
- [ ] 所有筛选条件为空时点「清空」→ 清空全部已选
- [ ] 只用排班（或计薪）筛选、不输姓名 → 点「清空」仍只清符合条件的人（验证 ⑦）
- [ ] 关闭弹窗再打开 → 右侧三个筛选条件均已清空（验证 ⑧）
- [ ] 已选 100+ 人时，右侧筛选后虚拟滚动正常渲染与滚动
