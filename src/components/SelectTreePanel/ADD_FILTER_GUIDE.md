# 新增一个左侧筛选项 —— 开发指南

> 以「新增 `peopleStatus`（人员状态：在职 / 离职 / 待入职）」为例，说明多加一个筛选项需要改哪些地方、为什么。
> 适用组件：`src/components/SelectTreePanel/`（`PanelBody.vue` 为主，`index.vue` 为辅）

---

## 一、先理解筛选是怎么串起来的（数据流）

一个筛选项能生效，靠的是一条**贯穿始终的链路**，缺一环就出 bug：

```
用户操作下拉框
   ↓ v-model
data 里的状态字段 (selectedPersonType / peopleStatus)
   ↓ @change 触发
runPersonSearch()  → 把所有筛选条件打包传给 tree.filter({...})
   ↓
filterNode(value, data)  → 左侧树：决定每个节点显示/隐藏
   ↓
getFilteredVisiblePersons()  → 全选/点部门时：算出"当前筛选下可见的人"
   ↓
hasFilter 判断  → 点部门级联时：判断"是否处于筛选态"
```

**核心结论**：新增筛选项，本质是把这个新条件「塞进上面每一个环节」。漏掉任何一个，就会出现"某个场景下筛选不生效"的 bug（就像之前 `personType` 漏了 `hasFilter` 那次）。

---

## 二、需要修改的清单（7 处）

### ① 模板：新增下拉框 UI —— `PanelBody.vue` 左侧筛选区

**改什么**：在 `filter-row` 的 `<template v-for="key in filterLayoutList">` 里，仿照 `personType` 再加一个 `v-else-if` 分支。

```vue
<!-- 人员状态 -->
<el-select
  v-else-if="key === 'peopleStatus'"
  :key="key"
  v-model="peopleStatus"
  placeholder="全部人员状态"
  clearable
  size="small"
  class="filter-cell"
  @change="runPersonSearch"
>
  <el-option label="在职" value="1" />
  <el-option label="离职" value="2" />
  <el-option label="待入职" value="3" />
</el-select>
```

**为什么**：本组件左侧筛选已改成「由 `filterLayout` 字符串驱动、`v-for` 动态渲染」。所以新控件必须作为一个新的 `key` 分支挂进去，`@change` 必须绑 `runPersonSearch` 触发筛选。

---

### ② `data()`：新增状态字段 —— `PanelBody.vue`

**改什么**：

```javascript
peopleStatus: '', // 人员状态筛选：'1'在职 / '2'离职 / '3'待入职，''=全部
```

**为什么**：下拉框的 `v-model` 需要一个响应式字段存当前选中值。空字符串代表"不筛选"。

---

### ③ `filterLayoutList` 的合法 key 白名单 —— `PanelBody.vue` computed

**改什么**：在 `VALID_KEYS` 数组里加上新 key。

```javascript
const VALID_KEYS = ["name", "personType", "classManagerId", "payStructure", "peopleStatus"];
```

**为什么**：`filterLayoutList` 会过滤掉不在白名单里的 key（防止误传）。不加进去，即使调用方写了 `filter-layout="...peopleStatus"` 也**不会渲染**。

> 同时建议把顶部常量 `DEFAULT_FILTER_LAYOUT` 也加上新 key（如果想默认显示的话）。

---

### ④ `runPersonSearch`：把新条件打包传给树 —— `PanelBody.vue` methods

**改什么**：`this.$refs.tree.filter({...})` 的参数对象里加一行。

```javascript
this.$refs.tree.filter({
  text: this.searchText,
  classManagerId: this.filterClassManagerId,
  payStructure: this.filterPayStructure,
  personType: this.selectedPersonType,
  peopleStatus: this.peopleStatus,        // ← 新增
});
```

**为什么**：`filterNode` 是通过这个参数对象拿到筛选条件的。不传，`filterNode` 里根本收不到 `peopleStatus`。

---

### ⑤ `filterNode`：左侧树的显示/隐藏判断 —— `PanelBody.vue` methods

**改什么**：解构出新字段 + 加空值判断 + 加一条匹配逻辑 + 拼进最终 return。

```javascript
// 1) 解构
const { text, classManagerId, payStructure, personType, peopleStatus } = value || {};

// 2) 全空短路判断里加上它
if (!text && !classManagerId && !payStructure && !personType && !peopleStatus) return true;

// 3) 新增匹配逻辑（假设人员节点字段也叫 peopleStatus）
const matchPeopleStatus =
  !peopleStatus || data.peopleStatus === peopleStatus;

// 4) 拼进最终结果
return matchText && matchClassManagerId && matchPayStructure
  && matchPersonType && matchPeopleStatus;
```

**为什么**：`filterNode` 是 vue-easy-tree 对**每个节点**调用的过滤函数，决定左侧树里哪些人显示。这是"看得见的筛选"，最直观的一环。

---

### ⑥ `getFilteredVisiblePersons`：全选/点部门的"可见人集合" —— `PanelBody.vue` methods

**改什么**：在 `allPersons.filter(...)` 里加一条匹配 + 拼进 return。

```javascript
const matchPeopleStatus =
  !this.peopleStatus || p.peopleStatus === this.peopleStatus;
return matchText && matchClassManagerId && matchPayStructure
  && matchPersonType && matchPeopleStatus;
```

**为什么**：这是"一键全选"和"点部门级联勾选"时，用来算"当前筛选下到底哪些人该被选中"的方法。
**漏了这里的后果**：左侧树显示对了（因为 ⑤ 改了），但点全选 / 点部门时会把不符合状态的人也选进右侧。

---

### ⑦ `hasFilter` 判断：级联/全选时"是否处于筛选态" —— `PanelBody.vue` methods（两处！）

**改什么**：`handlePersonCheck` 和 `doSelectAll` 里各有一个 `hasFilter`，都要加。

```javascript
const hasFilter = !!(
  this.searchText.trim() ||
  this.filterClassManagerId ||
  this.filterPayStructure ||
  this.selectedPersonType ||
  this.peopleStatus            // ← 新增
);
```

**为什么**：这是**最容易漏、最隐蔽**的一环（`personType` 上次就栽在这）。
`hasFilter=false` 时组件认为"没筛选"，走"全部收进来"的快路径。如果只选了 `peopleStatus` 却没算进 `hasFilter`，组件会误判为"无筛选" → 点部门时把整个部门的人都收进去，无视你选的状态。
**注意有两处**，别只改一处。

---

## 三、可选 / 视情况修改

### ⑧ `initPanel` / `reset`：重置时清空新字段 —— `PanelBody.vue`

**改什么**：这两个方法里，跟着 `filterPayStructure = ""` 补一行：

```javascript
this.peopleStatus = "";
```

**为什么**：弹窗关闭再打开、或调用 `reset()` 时，应该把筛选条件清干净，否则下次打开会残留上次的筛选。
（当前 `selectedPersonType`、`rightSearchKeyword` 是否已在这里重置，可对照检查——如果没重置，说明团队接受"保留筛选"，那新字段也可不加。）

### ⑨ `index.vue`：一般**不用改**

**为什么**：`index.vue` 只透传 `filterLayout` 字符串这一个总开关，不关心里面具体有哪些 key。新增筛选项属于 `PanelBody` 内部实现，`index.vue` 无感知。
**例外**：如果新筛选项需要"下拉选项由外部传入"（比如状态列表来自接口），那才需要在 `index.vue` 加一个 prop 往下透传。

### ⑩ 数据层：人员节点要有对应字段

**为什么**：`filterNode` 和 `getFilteredVisiblePersons` 里写的是 `data.peopleStatus` / `p.peopleStatus`，前提是**每个人员节点的数据里真的有这个字段**。
- 接口数据：确认后端返回的人员节点带 `peopleStatus`
- 模拟阶段：类似 `assignPersonTypes`，可能要写个 `assignPeopleStatus` 给 mock 数据造字段

---

## 四、修改清单速查表

| # | 位置 | 改动 | 漏了会怎样 |
|---|------|------|-----------|
| ① | 模板 filter-row | 加 `v-else-if` 下拉框 | 根本没这个筛选框 |
| ② | `data()` | 加状态字段 | v-model 报错/无法存值 |
| ③ | `VALID_KEYS` 白名单 | 加 key | 配了也不渲染 |
| ④ | `runPersonSearch` | filter 参数加一行 | filterNode 收不到条件 |
| ⑤ | `filterNode` | 解构+短路+匹配+return | 左侧树筛选不生效 |
| ⑥ | `getFilteredVisiblePersons` | 加匹配+return | 全选/点部门会多选 |
| ⑦ | `hasFilter`（**2 处**） | 加 `\|\| this.xxx` | 只用该筛选时点部门收全部人 |
| ⑧ | `initPanel`/`reset` | 清空字段（可选） | 重开弹窗残留筛选 |
| ⑨ | `index.vue` | 通常不改 | —— |
| ⑩ | 人员节点数据 | 确保有该字段 | 匹配永远为 false/异常 |

---

## 五、核心记忆点（一句话）

> 加一个筛选项 = 在「**UI → 状态 → 传参 → filterNode → getFilteredVisiblePersons → hasFilter(×2)**」这条链路上，**每一环都塞一遍**新条件。
> 前三环（①②③）负责"能显示、能存值"；后四环（④⑤⑥⑦）负责"筛选真正生效"，其中 **⑦ hasFilter 有两处且最易漏**。

---

## 六、自测清单（改完必测）

- [ ] 新下拉框正常显示、可选可清空
- [ ] 只选新筛选项（不输姓名）→ 左侧树只显示符合的人
- [ ] 只选新筛选项 → **点部门** → 右侧只进符合的人（验证 ⑦）
- [ ] 只选新筛选项 → **点全选** → 只选符合的人（验证 ⑥⑦）
- [ ] 新筛选项 + 姓名搜索 + 其他下拉 → 多条件叠加正确
- [ ] 关闭弹窗再打开 → 筛选是否按预期清空/保留（验证 ⑧）
- [ ] `filter-layout` 里写上新 key → 能按顺序渲染（验证 ③）
