# SelectTreePanel 新增 `personOrg` 模式 — 开发文档

> 状态：**已定稿，待指令开发**
> 目标读者：后续实现者 / 需求方
> 关联文件：`PanelBody.vue`、`index.vue`

---

## 〇、总原则

**新增 `personOrg` 模式，绝不影响原有 `person` / `org` 两个模式的任何功能与逻辑。**
所有新逻辑只挂在新增的 `personOrg` 判断分支上，`person` / `org` 各走原有路径，行为完全不变。

---

## 一、需求描述

在现有 `selectType`（`person` 选人员 / `org` 选组织）基础上，新增第三种模式 **`personOrg`**。

**一句话定位：`personOrg` 就是 `org` 模式，只是额外把人员展示出来（禁用）、并把顶部筛选换成按人员筛选。**

- 勾选目标、右侧「已选组织列表」、父子组织互斥等 **全部与 `org` 模式一致**；
- 左侧树 **额外展示所有人员节点，但人员一律禁用**（灰显、不可勾选），仅组织可勾选；
- 顶部筛选改为 **按人员维度筛选**（名称/工号、人员类型、排班状态、计薪方式）；
- 用途：**通过筛选人员，反查 / 定位这些人员所在的部门，从而快速勾选对应组织**。

### 核心规则：筛选后隐藏无人部门
> 按人员筛选后，**某部门下没有匹配到人员，则该部门隐藏**；
> 左侧只展示「其下含匹配人员、因而可供勾选」的部门。（不是置灰禁用，而是直接隐藏。）

与 `org` 的唯一实现差别：
> `org` 加载时用 `stripPersons` 把人员从树里剔除；
> `personOrg` 保留这些人员并禁用，顶部按人员筛选，筛掉的人所在的空部门随之隐藏。

---

## 二、已确认的设计决策

| # | 决策项 | 结论 |
| --- | --- | --- |
| 1 | 左侧筛选方式 | **按人员筛选**（名称/工号、人员类型、排班状态、计薪方式），同 `person` 模式 |
| 2 | 勾选目标 / 右侧结果 / 父子互斥 | **完全照搬 `org` 模式**（勾组织、右侧组织、勾父禁子、删除恢复下级等） |
| 3 | 人员节点 | **全部禁用展示**，仅作筛选定位用途，不进右侧、无头像卡片 |
| 4 | 预填数据 | **支持**（`edit` / `edit-disabled`）。`initialData` 传入的是**组织（部门）**，格式与 org 一致 |
| 5 | 空状态提示 | **不需要**。筛选后无可勾选组织时沿用树的默认展示 |
| 6 | 左侧文案 / 计数 | `leftTitle` 用「待选择组织列表」；**显示「共 X 名人员」计数**（辅助按人员筛部门）；**不显示「全选」按钮** |
| 7 | 预填禁用修正范围 | 预填组织后补 `disableDescendants` 使其与手动勾选一致，**仅对 `personOrg` 生效**，不动 org 现状 |
| 8 | 筛选后组织展示 | **隐藏**无匹配人员的部门（借树 filter 的父级联动机制），**不**用「禁用」方案 |

---

## 三、现状分析：两个正交维度

现有代码里 `selectType` 的判断散落多处，其实混合了两个**相互独立的维度**。`personOrg` 在两个维度上分别取 `person` 和 `org` 的行为：

| 维度 | 含义 | `person` | `org` | `personOrg`（新） |
| --- | --- | --- | --- | --- |
| **左侧展示 / 筛选** | 树里展示什么、按什么筛 | 人员筛选 + 展示人员 | 组织名搜索 + 只展示组织 | **人员筛选 + 展示人员(禁用)+组织** |
| **勾选目标 / 右侧结果** | 勾谁、右侧存什么、父子互斥 | 勾人员，结果人员 | 勾组织，结果组织，父子互斥 | **同 `org`** |

**实现思路：引入两个语义计算属性，取代散落的字符串判断**

```js
// 左侧按「人员」筛选、并展示人员节点：person 与 personOrg
isPersonFilterMode() { return this.selectType !== 'org' }      // person || personOrg
// 勾选目标是「组织」、右侧存组织、父子互斥：org 与 personOrg
isOrgSelectMode()    { return this.selectType !== 'person' }    // org || personOrg
```

后续所有改动 = 把现有 `selectType === 'person'` / `=== 'org'` 判断，按语义替换为这两个属性。**person / org 现有行为完全不变**（等价替换）。

---

## 四、改动清单（逐处）

### PanelBody.vue

#### 1. 数据加载 `loadData`
- `assignPersonTypes(data)`：条件 `selectType === 'person'` → `isPersonFilterMode`（personOrg 需人员类型用于筛选）。
- **`stripPersons` 仅 `org` 执行**：判断收紧为 `selectType === 'org'`（personOrg 保留人员节点）。
- **新增：标记人员禁用**。加载后遍历树，把所有 `type === 'person'` 节点设 `disabled = true`
  （新增方法 `markPersonsDisabled`，用 `$set` 保证响应式）。与 `edit-disabled` 的 `disabledIdSet` 互不影响。
- `_allPersons` 缓存：条件 `selectType === 'person'` → `isPersonFilterMode`。

#### 2. 树渲染 `<vue-easy-tree>`
- `:check-strictly="selectType === 'org'"` → `isOrgSelectMode`（personOrg 勾组织，父子互斥手动管理，不用自动联动）。

#### 3. 左侧筛选区（模板 `v-if`）
- 人员筛选区 `v-if="selectType === 'person'"` → `isPersonFilterMode`。
- 组织搜索框 `v-else` 仅 `org` 保留。
- 搜索框 `@input`：personOrg 走 `debouncedPersonSearch`（人员筛选逻辑）。

#### 4. 左侧 header（标题 / 计数 / 全选按钮）
- `leftTitle`：`personOrg` 用「待选择组织列表」。
- 人员计数 `共 X 名人员`：**personOrg 显示**（辅助按人员筛部门），判断由 `selectType === 'person'` → `isPersonFilterMode`。
- **「全选」按钮不展示**：按钮 `v-if="selectType === 'person'"` **保持不变**（不改为 isPersonFilterMode），personOrg 天然不显示。

#### 5. 勾选逻辑 `handleCheck`
- `if (selectType === 'org')` 分支 → `isOrgSelectMode`，走 `handleOrgCheck`（复用 org 全部逻辑）。
- person 叶子增量分支仅 `person`（personOrg 人员禁用，点不到）。

#### 6. 组织相关方法内的模式判断（全部并入 org 逻辑）
以下 `selectType === 'org'` 均改为 `isOrgSelectMode`：
- `handleRemove`：右侧删组织 → 恢复下级可选 + 其他已选组织下级仍禁用。
- `handleClear` / `doClear`：清空 → `enableAllNodes` 恢复全部可选。

#### 7. 筛选 `filterNode`（隐藏无人部门的关键）
- `if (selectType === 'org')` 组织名过滤分支保持（仅 org）。
- `personOrg` 走**人员匹配分支**：
  - 人员节点：按 关键词/排班/计薪/人员类型 匹配，返回 true/false（同 person）；
  - **组织节点：不再无条件 `return true`**。让其自身「不匹配」，交给树 filter 的父级联动机制——
    「后代有可见节点则祖先自动保留，后代全隐藏则该节点隐藏」，从而**自动隐藏无匹配人员的部门**。
- 注意：`person` 模式里组织节点仍需 `return true`（保留容器 + 置灰），**该分支保持不变**，只为 personOrg 新增区别处理。

#### 8. 筛选联动 `updateOrgDisabledByFilter` / `computeOrgMatchAndDisable`
- 仍**仅 `person` 模式使用**（保持原样，`if (selectType !== 'person') return` 不动）。
- **personOrg 不使用**：改为「隐藏」方案后，无需「筛选驱动的组织禁用」。

#### 9. 右侧已选列表
- `avatar` `v-if="selectType === 'person'"` 保持（personOrg 是组织，无头像）。
- count「个人员 / 个组织」表达式保持（personOrg 自动落「个组织」）。
- `useVirtualScroll` 仅 `person`：保持（组织数量少，无需虚拟滚动）。

### index.vue
- `dialogTitle`：`personOrg` → 「选择组织」（或调用方自定义 `title`）。
- `validateErrorText`：`personOrg` 归入组织文案分支。
- props 注释补充 `personOrg` 说明。

---

## 五、组织 `disabled` 的来源（改隐藏后已简化）

选定「隐藏」方案后，`personOrg` 里组织 `disabled` 的来源**只剩 org 的父子互斥这一条**，与 `org` 模式完全一致：

- **互斥驱动**（org 的 `collectAndDisableDescendantOrgs` / `disableDescendants`）：勾选父组织 → 禁用其全部下级组织。
- 无「筛选驱动的禁用」，因此**不存在两套禁用逻辑冲突**，也不需要额外的重算叠加。

`disabledIdSet`（edit-disabled 锁定项）优先级最高，沿用现有逻辑，不受影响。

### 编辑预填组织的禁用处理（仅 personOrg）
现有 `initPreselectedItems` 只做 `setChecked(id, true)`，未对预填组织执行 `disableDescendants`。
在 `personOrg` 下为与「手动勾选组织」一致，预填后需补一步：对每个已选组织 `disableDescendants`
（`edit-disabled` 模式再叠加 `markDisabledNodes` 锁定预填项本身）。
**此修正仅在 `personOrg` 分支生效，不改动 org 现有行为。**

---

## 六、待确认项

全部已确认（见第二节决策表）。文档定稿，可进入开发。

---

## 七、影响面与风险

- 改动集中在 `PanelBody.vue` 的模式判断处，通过语义属性等价替换，**不改变 person / org 现有行为**。
- 「隐藏无人部门」依赖 vue-easy-tree（基于 element-ui Tree）filter 的父级联动机制；
  实现时用现有 mock 数据验证虚拟滚动下的隐藏渲染是否正确。
- `check-strictly` 切换依赖 `initPanel` 里既有的 `setCheckedAll(false)` 清理（已具备）。
- 性能：personOrg 树节点数与 person 模式相当，复用现有虚拟滚动 / `_nodeMap` / `Object.freeze` 优化，无额外开销。

---

## 八、预计改动文件

- `PanelBody.vue`（主要）
- `index.vue`（标题 / 文案 / 注释）
- 无需新增依赖。
