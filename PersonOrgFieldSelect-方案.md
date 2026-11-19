# PersonOrgFieldSelect 组件开发方案

> 状态：待开发  
> 日期：2026-11-19

---

## 一、背景与定位

在现有 `PersonOrgSelect`（人员/部门二 Tab）基础上，新增「按字段选择人员」能力，升级为三 Tab 组件。

**不修改原组件**，新建独立组件 `PersonOrgFieldSelect`。

---

## 二、文件清单

| 操作 | 路径 |
|---|---|
| **新建** | `src/components/PersonOrgFieldSelect/index.vue` |
| **追加** | `src/views/person-org-demo/index.vue`（原演示保留，下方追加新演示区） |
| 不改动 | `src/router/index.js`（`/person-org-demo` 路由已存在） |
| 不改动 | `src/components/PersonOrgSelect/index.vue` |
| 不改动 | `src/components/SelectTreePanel/` |

---

## 三、Props

| Prop | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `visible` | Boolean | `false` | 弹窗显隐，支持 `.sync` |
| `title` | String | `'选择人员/部门'` | 弹窗标题 |
| `initialData` | Object | `{persons:[],orgs:[],fields:[]}` | 编辑预填数据 |
| `fetchApi` | Function | `null` | person/org 树接口，透传 SelectTreePanel |
| `fetchFieldApi` | Function | `null` | 字段列表接口，返回 `{data:{codeList:[]}}` |
| `maxCount` | Number | `0` | 最大人数，透传 SelectTreePanel |
| `maxFieldCount` | Number | `2` | 最大字段行数，可配置，第一期默认 2 |
| `personFilterLayout` | String | `'orgName, name, personType, classManagerId, payStructure'` | Tab1 左侧筛选项布局，透传给 SelectTreePanel |
| `orgFilterLayout` | String | `'orgName, name, personType, employeeType'` | Tab2 左侧筛选项布局，透传给 SelectTreePanel |

---

## 四、内部 data

```js
data() {
  return {
    activeTab: 'person',    // 'person' | 'org' | 'field'
    openKey: 0,             // 每次打开弹窗自增，驱动 Tab1/2 panel 重建
    personSelected: [],     // Tab1 已选人员缓存
    orgSelected: [],        // Tab2 已选部门缓存
    fieldColumnList: [],    // 接口返回的 codeList，Tab3 进入时拉取一次后不重复请求
    fieldLoading: false,    // Tab3 加载态
    fieldRows: [],          // 字段行数组，见下方结构说明
  }
}
```

**fieldRows 单行结构：**
```js
{
  fieldId: '133445623',          // 对应 codeList[i].id
  fieldLabel: '工作性质',         // 对应 codeList[i].label
  children: [...],               // 该字段完整子选项（从 fieldColumnList 中找）
  selectedIds: ['31358300864']   // 右侧已勾选的 codeItemId 数组
}
```

---

## 五、Template 结构

```
el-dialog（width="80%", title="选择人员/部门"）
│
├── 顶部说明条
│   └── el-icon-warning（橙色）+ 说明文字
│       "直接选择人员时，仅按当前员工进行算薪，不受部门规则影响；
│        按部门选择人员时，默认包含所选部门的全部员工；
│        按字段选择人员时，该类型新增员工，自动将员工纳入薪酬组。"
│       （三段中加粗显示对应关键词）
│
├── 三 Tab 栏（自定义样式，选中红字+红色下划线）
│   ├── "直接选择人员"   activeTab==='person'
│   ├── "按部门选择人员" activeTab==='org'
│   └── "按字段选择人员" activeTab==='field'
│
├── Tab 内容区
│   ├── [v-show person] SelectTreePanel
│   │     ref="panelPerson"
│   │     selectType='person'
│   │     use-dialog=false
│   │     :key="'person-' + openKey"
│   │     :initial-data="personSelected"
│   │     @change="handlePersonChange"
│   │
│   ├── [v-show org] SelectTreePanel
│   │     ref="panelOrg"
│   │     selectType='personOrg'
│   │     use-dialog=false
│   │     :key="'org-' + openKey"
│   │     :initial-data="orgSelected"
│   │     @change="handleOrgChange"
│   │
│   └── [v-show field] 字段选择区（见第六节）
│
└── dialog footer
    ├── 左侧统计：已选 X个部门  X个人员  X个字段（数字红色 em）
    └── 右侧按钮：取消 / 确认（红色主色）
```

---

## 六、Tab3 字段选择区结构

```
div.field-tab-content（v-loading="fieldLoading"）
│
├── 字段行列表（v-for="(row, index) in fieldRows"）
│   └── div.field-row
│       ├── el-select（左侧：选字段名）
│       │     宽度约 35%
│       │     placeholder="请选择字段"
│       │     v-model="row.fieldId"
│       │     @change="handleFieldTypeChange(index, $event)"
│       │     └── el-option v-for fieldColumnList
│       │           :disabled="已被其他行占用"
│       │
│       ├── el-select（右侧：选字段值，多选）
│       │     宽度 flex:1，铺满剩余空间
│       │     multiple（全量展示 tag，不加 collapse-tags）
│       │     :disabled="!row.fieldId"
│       │     v-model="row.selectedIds"
│       │     placeholder="请选择选项"
│       │     └── el-option v-for row.children
│       │           :key="item.codeItemId"
│       │           :label="item.codeItemName"
│       │           :value="item.codeItemId"
│       │
│       └── el-button（删除）
│             icon el-icon-delete，红色
│             @click="removeFieldRow(index)"
│
└── div.add-field-bar
    └── el-tooltip（content="最多可添加X个字段"，:disabled="fieldRows.length < maxFieldCount"）
        └── span.add-btn
              :class="{ 'is-disabled': fieldRows.length >= maxFieldCount }"
              @click="addFieldRow"
              内容：⊕ 添加字段（已有行数/上限，如 0/2）
```

---

## 七、字段行交互规则

| 场景 | 处理逻辑 |
|---|---|
| 进入 Tab3，`fieldColumnList` 为空 | 调用 `fetchFieldApi`，loading 中，成功后存入 `fieldColumnList` |
| 进入 Tab3，`fieldColumnList` 已有数据 | 不重复请求 |
| 点击"添加字段"，`fieldRows.length < maxFieldCount` | `fieldRows.push({ fieldId:'', children:[], selectedIds:[] })` |
| 已达 `maxFieldCount` 时点击 | 按钮 disabled，tooltip 显示"最多可添加X个字段" |
| 左侧下拉选中字段 | 从 `fieldColumnList` 找对应项，赋值 `children`，**清空 `selectedIds: []`** |
| 左侧下拉切换到另一字段 | 同上，`children` 和 `selectedIds` 均重置 |
| 右侧多选 | 直接 `v-model` 绑定 `row.selectedIds` |
| 点行末删除按钮 | `fieldRows.splice(index, 1)` |
| 左侧下拉 disabled 判断 | `fieldColumnList` 中某项的 `id` 已出现在**其他行**的 `fieldId` 中，则该项 disabled |

---

## 八、Tab 切换逻辑

```
切换 Tab 时：
1. 若离开的是 Tab1（person）：
     personSelected = this.$refs.panelPerson.getSelected()
2. 若离开的是 Tab2（org）：
     orgSelected = this.$refs.panelOrg.getSelected()
3. 若切入 Tab3（field）且 fieldColumnList 为空：
     调用 fetchFieldApi 拉取字段列表
4. fieldRows 切换时不清空，保留用户已配置内容
```

**v-show 策略**：Tab1/Tab2 的 SelectTreePanel 均用 `v-show` 保持 DOM，弹窗打开时通过 `openKey` 自增触发两个面板同时 mounted，各自发一次请求。后续切换 Tab 不重新请求。

---

## 九、弹窗打开/关闭生命周期

**打开（`visible: false → true`）：**
```js
openKey++                     // 触发 Tab1/Tab2 panel 重建
activeTab = 'person'          // 默认展示 Tab1
// 从 initialData 还原缓存
personSelected = initialData.persons || []
orgSelected = initialData.orgs || []
fieldRows = initFieldRowsFromData(initialData.fields || [])
// fieldColumnList 保留（若已请求过不清空）
```

**关闭（取消/确认/点 X）：**
```js
// 不清空 fieldColumnList（下次打开不重复请求）
// 其他状态在下次打开时 initFromData 覆盖，无需手动清空
emit('update:visible', false)
```

---

## 十、编辑回显

`initialData.fields` 格式与接口返回一致（含 `selectIds` 字段）：

```js
function initFieldRowsFromData(fields) {
  return fields.map(f => ({
    fieldId: f.id,
    fieldLabel: f.label,
    children: f.children || [],
    selectedIds: f.selectIds
      ? f.selectIds.split(',').filter(Boolean)
      : []
  }))
}
```

回显时 `fieldColumnList` 可能未加载，右侧多选 `children` 直接从 `initialData.fields[i].children` 还原，不依赖 `fieldColumnList`。

---

## 十一、confirm 输出格式

```js
// emit('confirm', result)
{
  persons: [...],   // personSelected 原始格式
  orgs: [...],      // orgSelected 原始格式
  fields: [
    {
      id: '133445623',
      label: '工作性质',
      type: 'fieldCloumn',
      selectIds: '31358300864,31358300866',   // selectedIds.join(',')
      children: [...]   // 完整 children 原样带出
    }
  ]
}
```

**注意**：`selectIds` 为空字符串 `''` 时表示该字段行未选具体选项（左侧已选字段名但右侧未选值）。

---

## 十二、底部统计

```
已选 X个部门  X个人员  X个字段

X个部门 = orgSelected.length
X个人员 = personSelected.length
X个字段 = fieldRows.filter(r => r.fieldId).length  // 仅统计左侧已选字段名的行
```

三个数字用红色 `<em>` 高亮，不统计总人数。

---

## 十三、演示页追加内容

在 `person-org-demo/index.vue` 原有演示下方，追加独立 section：

```
<h2>PersonOrgFieldSelect 演示（三 Tab，含按字段选择）</h2>

<el-button @click="openFieldAdd">新增选择</el-button>
<el-button @click="openFieldEdit">编辑（含预填）</el-button>

结果展示区：
  已选人员（X）: 姓名列表
  已选部门（X）: 部门列表
  已选字段（X）: 字段名 → 选项名列表

<PersonOrgFieldSelect
  :visible.sync="fieldDialogVisible"
  :initial-data="fieldEditData"
  :fetch-field-api="mockFetchFieldApi"
  :max-field-count="2"
  @confirm="handleFieldConfirm"
/>
```

`mockFetchFieldApi` 返回 Promise，resolve 固定 mock JSON（含"人员类型"和"工作性质"两个字段，格式与真实接口一致）。

---

## 十四、待确认（开发前需再次对齐）

- [x] 底部统计格式：`已选 X个部门  X个人员  X个字段`，无"共XX人"
- [x] Tab3 添加字段按钮旁只显示"已选X个字段"，不统计人数
- [x] 右侧多选全量展示 tag，不加 collapse-tags
- [x] Tab3 内容区高度自适应，最小高度 280px
- [x] Tab1/Tab2 筛选项通过 `personFilterLayout` / `orgFilterLayout` prop 控制
