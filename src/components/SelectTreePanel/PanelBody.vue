<template>
  <!--
    通用穿梭框内容主体（左右两栏 + 中间分隔）
    - 同时承载 Dialog 模式和嵌入式模式的 panel 内容
    - 父组件 index.vue 通过 ref 调用 initPanel/getSelected/reset
    - selectedItems 变化通过 @change 抛给父组件
  -->
  <div v-loading="loading" class="select-tree-panel">
    <!-- ===== 左侧：筛选 + 树 ===== -->
    <div class="panel-left">
      <div class="panel-header">
        <span class="panel-title">{{ leftTitle }}</span>
        <span v-if="isPersonFilterMode" class="panel-count">
          共 <em>{{ totalPersonCount }}</em> 名人员
        </span>
        <el-button
          v-if="selectType === 'person'"
          type="text"
          size="small"
          class="btn-select-all"
          @click="handleSelectAll"
        >
          全选
        </el-button>
      </div>

      <!--
        选人员 / personOrg 模式：按 filterLayout 配置顺序渲染筛选项
        - 通过 filterLayout 字符串控制显示哪些筛选框及顺序（类似 element-ui 的 layout）
        - 支持的 key：name(名称/工号搜索) / personType(人员类型) / classManagerId(排班状态) / payStructure(计薪方式) / employeeType(人员性质)
        - payStructure 额外受 showPayStructure 控制：为 false 时即使 layout 含 payStructure 也隐藏
        - 各项 flex 等分（flex:1），隐藏后剩余项自动等分整行宽度
      -->
      <div v-if="isPersonFilterMode" class="filter-area">
        <div class="filter-row">
          <template v-for="key in filterLayoutList">
            <!-- 部门名称筛选（需求一）：输入部门名定位命中部门及其整棵下属子树 -->
            <el-input
              v-if="key === 'orgName'"
              :key="key"
              v-model="orgNameKeyword"
              prefix-icon="el-icon-search"
              placeholder="请输入部门名称搜索"
              clearable
              size="small"
              class="filter-cell filter-input"
              @input="debouncedPersonSearch"
              @clear="handlePersonSearchClear"
            />
            <!-- 名称/工号搜索 -->
            <el-input
              v-else-if="key === 'name'"
              :key="key"
              v-model="searchText"
              prefix-icon="el-icon-search"
              placeholder="请输入人员名称,工号搜索"
              clearable
              size="small"
              class="filter-cell filter-input"
              @input="debouncedPersonSearch"
              @clear="handlePersonSearchClear"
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
            <!-- 人员性质（按人员 natureOfWork 字段筛选） -->
            <el-select
              v-else-if="key === 'employeeType'"
              :key="key"
              v-model="selectedEmployeeType"
              placeholder="人员性质"
              clearable
              size="small"
              class="filter-cell"
              @change="runPersonSearch"
            >
              <el-option
                v-for="item in employeeTypeList"
                :key="item.codeItemId"
                :label="item.codeItemName"
                :value="item.codeItemId"
              />
            </el-select>
          </template>
        </div>
      </div>

      <!-- 选组织模式：仅搜索框 -->
      <div v-else class="filter-area">
        <el-input
          v-model="searchText"
          prefix-icon="el-icon-search"
          placeholder="搜索组织名称"
          clearable
          size="small"
          class="filter-input"
          @input="debouncedOrgSearch"
          @clear="handleOrgSearchClear"
        />
      </div>

      <div class="tree-wrap">
        <vue-easy-tree
          ref="tree"
          :data="treeData"
          show-checkbox
          :node-key="uniqueKeyField"
          :check-strictly="isOrgSelectMode"
          :default-expanded-keys="expandedKeys"
          :props="treeProps"
          :filter-node-method="filterNode"
          :virtual-scroll="true"
          height="280px"
          @check="handleCheck"
        >
          <!--
            自定义节点内容（需求一）：命中部门整名高亮。
            scoped slot 仅替换 label 区，不影响 checkbox / 展开图标 / 禁用态。
            命中判断走 _hitOrgKeySet（O(1)），整名变色、不拼接用户输入，无 XSS 风险。
          -->
          <template #default="{ data }">
            <span
              class="st-node-label"
              :class="{ 'st-hl': isHitOrg(data) }"
            >{{ data.name }}</span>
          </template>
        </vue-easy-tree>
      </div>
    </div>

    <!-- ===== 中间分隔 icon ===== -->
    <div class="panel-middle">
      <i class="el-icon-sort" style="transform: rotate(90deg)" />
    </div>

    <!-- ===== 右侧：已选列表 ===== -->
    <div class="panel-right">
      <div class="panel-header">
        <span class="panel-title">{{ rightTitle }}</span>
        <span class="panel-count">
          已选 <em>{{ filteredSelectedItems.length }}</em>
          {{ selectType === "person" ? "个人员" : "个组织" }}
        </span>
        <el-button
          type="text"
          size="small"
          class="btn-clear"
          @click="handleClear"
        >
          <i class="el-icon-delete" />
          {{ hasRightFilter ? "清空筛选结果" : "清空" }}
        </el-button>
      </div>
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
            <el-option label="已排班" value="1" />
            <el-option label="未排班" value="0" />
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
            <el-option label="时薪" value="60010001" />
            <el-option label="月薪" value="60010002" />
          </el-select>
        </div>
      </div>
      <div
        ref="selectedList"
        class="selected-list"
        :class="{ 'is-virtual': useVirtualScroll }"
        @scroll="onScroll"
      >
        <!--
          虚拟滚动模式（仅 person 且已选 >= virtualScrollThreshold 时启用）：
          placeholder 用真实总高撑出滚动条，slice 层 translateY 定位只渲染可见行的卡片。
          普通模式走下方 v-else 全量 v-for。
        -->
        <div
          v-if="useVirtualScroll"
          class="virtual-placeholder"
          :style="{ height: totalHeight + 'px' }"
        >
          <div
            class="virtual-slice"
            :style="{ transform: 'translateY(' + visibleOffset + 'px)' }"
          >
            <div
              v-for="item in visibleItems"
              :key="getUniqueKey(item)"
              class="selected-item"
            >
              <div v-if="selectType === 'person'" class="avatar">
                {{ item.name.substring(0, 1) }}
              </div>
              <span class="item-name">{{ item.name }}</span>
              <i
                v-if="!item.disabled"
                class="el-icon-close"
                @click="handleRemove(item)"
              />
            </div>
          </div>
        </div>
        <template v-else>
          <div
            v-for="item in filteredSelectedItems"
            :key="getUniqueKey(item)"
            class="selected-item"
          >
            <div v-if="selectType === 'person'" class="avatar">
              {{ item.name.substring(0, 1) }}
            </div>
            <span class="item-name">{{ item.name }}</span>
            <i
              v-if="!item.disabled"
              class="el-icon-close"
              @click="handleRemove(item)"
            />
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script>
import VueEasyTree from "@wchbrad/vue-easy-tree";
import "@wchbrad/vue-easy-tree/src/assets/index.scss";
import debounce from "lodash/debounce";
import { getDefaultTreeList } from "./api";

// ===== 新增（性能优化）：异步处理阈值常量 =====
// 小数据量直接同步执行，避免无意义的 loading 闪烁
// 超过此阈值的全选 / 清空动作走异步路径，配合 loading 遮罩
const ASYNC_THRESHOLD = 50;
// ===== 新增：loading 最小持续时间（毫秒）=====
// 即使耗时操作执行得很快，也至少显示这么久的遮罩，确保用户能看到反馈
// 避免「闪一下就消失」或「根本来不及绘制」的问题
const MIN_LOADING_DURATION = 400;
// ===== 新增（方案 2 - loading 判定按「树规模」而非「人数」）=====
// 全选/清空真正的耗时点是 setCheckedKeys —— 它遍历「整棵树」更新每个节点的勾选态，
// 耗时只与整树节点数相关，与本次新增/已选人数无关。
// 因此是否显示 loading 应以整树节点数为准：>= 此值就走 loading 路径。
// 默认 300：经验值，几百节点以内 setCheckedKeys 是毫秒级、无需遮罩；
//          上千节点（如 3000 人场景）必然卡顿，必须用 loading 覆盖。
const TREE_SIZE_THRESHOLD = 300;
// ===== 新增：左侧筛选项布局默认值 =====
// 类似 element-ui 的 layout，按字符串顺序渲染对应筛选框，逗号分隔。
// 支持的 key：name(名称/工号搜索) / personType(人员类型) / classManagerId(排班状态) / payStructure(计薪方式) / employeeType(人员性质)
// 默认显示前 4 项，employeeType 需在 filterLayout 中显式配置才显示，保持向后兼容。
const DEFAULT_FILTER_LAYOUT = "name, personType, classManagerId, payStructure";

export default {
  name: "PanelBody",
  components: { VueEasyTree },
  props: {
    // 选择模式：'person' 选人员 | 'org' 选组织 | 'personOrg' 选组织(左侧展示禁用人员+按人员筛选)
    selectType: { type: String, default: "person" },
    // 编辑模式：'add' 新增 / 'edit' 可修改 / 'edit-disabled' 禁用（预填项不可取消）
    editMode: {
      type: String,
      default: "add",
      validator: (v) => ["add", "edit", "edit-disabled"].includes(v),
    },
    // 预填数据（编辑模式时传入，格式同 confirm 事件返回值）
    initialData: { type: Array, default: () => [] },
    // 数据源函数，签名：(params) => Promise<TreeNode[]>。为空时使用内置默认接口
    fetchApi: { type: Function, default: null },
    // 最大可选数量，0 表示不限制（保留扩展）
    maxCount: { type: Number, default: 0 },
    // 左侧筛选项配置（预留扩展）
    filters: { type: Array, default: () => [] },
    // 是否显示「计薪方式」筛选下拉。
    // false 时该项隐藏，搜索框与排班状态自动等分整行宽度（依赖 flex:1 实现）
    showPayStructure: { type: Boolean, default: true },
    // ===== 新增：左侧筛选项布局配置 =====
    // 类似 element-ui 的 layout，用逗号分隔的字符串按顺序控制左侧筛选框的显示与排列。
    // 支持的 key：'name'(名称/工号搜索) / 'personType'(人员类型) / 'classManagerId'(排班状态) / 'payStructure'(计薪方式) / 'employeeType'(人员性质)
    // 示例：filterLayout="name, personType" 只显示搜索框和人员类型两项。
    // 注意：payStructure 额外受 showPayStructure 控制，为 false 时即使 layout 含 payStructure 也隐藏。
    filterLayout: { type: String, default: DEFAULT_FILTER_LAYOUT },
    // ===== 新增：是否显示右侧「已选人员」筛选框 =====
    // 默认 false（不展示）；传 true 时在右侧已选列表顶部显示按名称筛选的搜索框。
    rightFilter: { type: Boolean, default: false },
    // ===== 新增（优化项 7 - 可配置）=====
    // 异步阈值：可见人员数 >= 此值时，全选/清空走 loading 异步路径
    // 0 表示禁用阈值，所有数据量都走异步（强制显示 loading）
    // 推荐值：30~80。慢设备调低（更早出现 loading），快设备调高（减少 loading 闪烁）
    asyncThreshold: { type: Number, default: ASYNC_THRESHOLD },
    // 一键全选人数上限。> 0 时超过则提示「上限为 N 人，请重新选择」并不执行；
    // 0 表示不限制（默认）—— 可选中当前筛选下的全部人员。
    // 调用方仍可传正数自定义上限，避免一次性选过多人员导致后端处理超时。
    selectAllLimit: { type: Number, default: 0 },
    // loading 最小持续时间（毫秒）。哪怕耗时操作 < 此值，loading 也会显示这么久
    // 目的：防止「闪一下就消失」让用户怀疑没点中按钮
    minLoadingDuration: { type: Number, default: MIN_LOADING_DURATION },
    // ===== 新增（方案 2 - 树规模阈值）=====
    // 全选/清空是否走 loading 的判定阈值：整树节点数 >= 此值时强制走 loading 路径。
    // 区别于 asyncThreshold（按人数判断，已不再用于 loading 开关）——
    // 真正的耗时来自 setCheckedKeys 遍历整树，故按「树节点数」判断才准确。
    // 0 表示禁用（永不因树规模走 loading，仅保留兜底逻辑）。
    treeSizeThreshold: { type: Number, default: TREE_SIZE_THRESHOLD },
    // ===== 新增（优化项 2 - 虚拟滚动阈值）=====
    // 右侧已选列表的虚拟滚动启用阈值：selectedItems.length >= 此值时启用按行切片渲染
    // < 阈值仍走原 v-for 全量渲染（小数据量下虚拟滚动反而是负担）
    // 默认 100：经验值，100 张卡片以下原生渲染足够流畅
    virtualScrollThreshold: { type: Number, default: 100 },
    // ===== 新增：唯一标识字段配置 =====
    // false（默认）：以 superIdAndUserId 作为唯一标识，保持原有逻辑不变。
    // true：以 id 作为唯一标识。适用于后端未存储 superIdAndUserId、编辑时只回传
    //      { id, copId, name, type } 的场景，否则预填数据无法在树中定位、编辑态无法复现。
    // 前提：后端返回的 id 在整棵树内（人员 + 部门）唯一。
    useIdAsKey: { type: Boolean, default: false },
  },
  data() {
    return {
      loading: false, // 数据加载中
      // ===== 新增（优化项 2 - 虚拟滚动状态）=====
      // scrollTop：右侧已选列表的滚动位置，由 @scroll 事件更新
      // viewportHeight：列表容器可视高度（mounted 测量 + resize 时更新）
      // containerWidth：列表容器可视宽度，用于动态计算每行能放几张卡片
      // 这三个字段都是虚拟滚动的视口状态，仅 selectedItems.length >= virtualScrollThreshold 时才生效
      scrollTop: 0,
      viewportHeight: 0,
      containerWidth: 0,
      treeData: [], // 当前用于渲染的树数据
      // org 模式：已 stripPersons 处理，节点引用与渲染一致（修复历史的 disabled 不同步 bug）
      selectedItems: [], // 已选项（数组元素含 disabled 字段）
      searchText: "", // 搜索关键词（input v-model）
      orgNameKeyword: "", // 部门筛选框输入值（需求一，v-model）
      // 需求一：部门筛选版本号，每次重算命中集合后自增，供 scoped slot 的 isHitOrg 建立响应式依赖，
      // 保证高亮集合变化时已渲染节点能重新求值（_hitOrgKeySet 本身非响应式）。
      orgFilterVersion: 0,
      filterClassManagerId: "", // 排班状态筛选：'1'=已排班，'0'=未排班，''=全部
      filterPayStructure: "", // 计薪方式筛选：'60010001'=时薪，'60010002'=月薪
      expandedKeys: [], // 默认展开的节点 ID
      disabledIdSet: new Set(), // 禁用项 ID 集合（仅 edit-disabled 模式有值）
      totalPersonCount: 0, // 人员总数（loadData 后计算一次缓存）
      // ===== 新增：人员类型筛选相关 =====
      personTypeList: [
        { CODEITEMID: "50010001", CODEITEMNAME: "合伙人" },
        { CODEITEMID: "50010002", CODEITEMNAME: "员工" },
        { CODEITEMID: "50010003", CODEITEMNAME: "实习生" },
        { CODEITEMID: "50010004", CODEITEMNAME: "高管" },
        { CODEITEMID: "50010005", CODEITEMNAME: "总监" },
        { CODEITEMID: "50010006", CODEITEMNAME: "临时工" },
      ], // 人员类型选项列表（模拟数据）
      selectedPersonType: "", // 当前选中的人员类型 ID
      // ===== 新增：人员性质（natureOfWork）筛选相关 =====
      // 固定字典（codeSetId=3135），value 用 codeItemId，与人员节点的 natureOfWork 字段比对
      employeeTypeList: [
        { codeItemId: "31358300864", codeItemName: "派遣" },
        { codeItemId: "31358300865", codeItemName: "代理" },
        { codeItemId: "31358300866", codeItemName: "正式" },
        { codeItemId: "31358300867", codeItemName: "实习" },
        { codeItemId: "31358300868", codeItemName: "临时" },
      ], // 人员性质选项列表（固定字典）
      selectedEmployeeType: "", // 当前选中的人员性质 codeItemId
      // ===== 新增：右侧已选人员筛选相关 =====
      rightSearchKeyword: "", // 右侧姓名/工号关键词（中英文逗号分隔，最多50）
      rightClassManagerId: "", // 右侧排班状态筛选：'1'=已排班，'0'=未排班，''=全部
      rightPayStructure: "", // 右侧计薪方式筛选：'60010001'=时薪，'60010002'=月薪
    };
  },
  computed: {
    // ===== 新增（personOrg 模式）：两个正交维度的语义属性 =====
    // 把散落的 selectType 字符串判断归纳为两个独立维度，personOrg 分别复用 person / org 的行为，
    // person / org 走各自原路径行为不变。
    // isPersonFilterMode：左侧「按人员筛选」并展示人员节点 —— person 与 personOrg
    isPersonFilterMode() {
      return this.selectType !== "org";
    },
    // isOrgSelectMode：勾选目标是「组织」、右侧存组织、父子互斥 —— org 与 personOrg
    isOrgSelectMode() {
      return this.selectType !== "person";
    },
    leftTitle() {
      return this.selectType === "person" ? "待选择人员列表" : "待选择组织列表";
    },
    rightTitle() {
      return this.selectType === "person" ? "已选择人员列表" : "已选择组织列表";
    },
    treeProps() {
      return { children: "children", label: "name", disabled: "disabled" };
    },
    // ===== 新增：解析 filterLayout 字符串为数组 =====
    // 支持中英文逗号分隔、去空格；仅保留合法 key，防止误传导致渲染异常。
    // 渲染顺序即数组顺序（对标 element-ui layout）。
    filterLayoutList() {
      const VALID_KEYS = [
        "orgName",
        "name",
        "personType",
        "classManagerId",
        "payStructure",
        "employeeType",
      ];
      return (this.filterLayout || "")
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter((key) => VALID_KEYS.includes(key));
    },
    // ===== 新增：唯一标识字段名（供 vue-easy-tree 的 node-key 使用）=====
    // useIdAsKey=true 时用 id，否则维持 superIdAndUserId。
    // 必须与 getUniqueKey 的取值口径保持一致，否则树内部 IDs 与组件的唯一键体系会错位。
    uniqueKeyField() {
      return this.useIdAsKey ? "id" : "superIdAndUserId";
    },
    // ===== 新增：右侧是否存在任一筛选条件（供清空逻辑 / 按钮文案共用） =====
    hasRightFilter() {
      return !!(
        (this.rightSearchKeyword && this.rightSearchKeyword.trim()) ||
        this.rightClassManagerId ||
        this.rightPayStructure
      );
    },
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
    // ===== 新增（优化项 2 - 虚拟滚动）=====
    // 是否启用虚拟滚动：仅「选人员模式」且已选项数 >= 阈值才启用，否则走原 v-for 全量渲染。
    // 业务约定：选组织模式不启用（机构数量通常远小于人员，全量渲染足够流畅）。
    // 修改：使用 filteredSelectedItems 判断，确保筛选后的列表也能正确启用虚拟滚动
    useVirtualScroll() {
      return (
        this.selectType === "person" &&
        this.filteredSelectedItems.length >= this.virtualScrollThreshold
      );
    },
    // 每行能容纳的卡片数（动态计算）。卡片宽度约 100px（含 gap），容器去掉左右 padding 20px
    // 兜底 1，避免容器宽度为 0 时除以 0
    itemsPerRow() {
      if (this.containerWidth <= 0) return 1;
      return Math.max(1, Math.floor((this.containerWidth - 20) / 110));
    },
    // 总行数（用于撑出滚动条占位高度）
    // 修改：使用 filteredSelectedItems 计算
    rowCount() {
      return Math.ceil(this.filteredSelectedItems.length / this.itemsPerRow);
    },
    // 占位总高度：行高 40px（卡片 32px + gap 8px）
    totalHeight() {
      return this.rowCount * 40;
    },
    // 可见行起始索引（多渲染 2 行 buffer 提前出现，避免快速滚动时白屏）
    visibleRowStart() {
      return Math.max(0, Math.floor(this.scrollTop / 40) - 2);
    },
    // 可见行结束索引（同样多渲染 2 行 buffer）
    visibleRowEnd() {
      return Math.min(
        this.rowCount,
        Math.ceil((this.scrollTop + this.viewportHeight) / 40) + 2
      );
    },
    // 当前应渲染的项切片（仅在 useVirtualScroll=true 时使用）
    // 修改：使用 filteredSelectedItems 进行切片
    visibleItems() {
      if (!this.useVirtualScroll) return this.filteredSelectedItems;
      const start = this.visibleRowStart * this.itemsPerRow;
      const end = this.visibleRowEnd * this.itemsPerRow;
      return this.filteredSelectedItems.slice(start, end);
    },
    // 可见切片的 translateY 偏移（让切片渲染在正确的滚动位置）
    visibleOffset() {
      return this.visibleRowStart * 40;
    },
  },
  watch: {
    // ===== 新增（优化项 2 - 虚拟滚动）=====
    // 由普通渲染切到虚拟滚动的瞬间（如全选跨过 100 阈值），DOM 结构变化，
    // nextTick 重测一次视口尺寸，确保 viewportHeight/containerWidth 是切换后的最新值。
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
  mounted() {
    // ===== 新增（优化项 2 - 虚拟滚动）=====
    // 挂载完成后测量右侧已选列表的视口尺寸；window resize 时重新测量
    this.$nextTick(() => this.measureViewport());
    window.addEventListener("resize", this.measureViewport);
  },
  created() {
    // 创建防抖搜索（300ms）。
    // 必须在 created 阶段绑定（this 已可用），而不是放到 data —— 否则每个实例共享同一引用。
    this.debouncedPersonSearch = debounce(this.runPersonSearch, 300);
    this.debouncedOrgSearch = debounce(this.runOrgSearch, 300);
    // ===== 非响应式缓存的显式初始化 =====
    // _allPersons：持有全部人员节点（loadData 时填充），供 getFilteredVisiblePersons 复用
    // _nodeMap：节点 ID → 节点引用的 Map（loadData 时构建），供 findNodeById O(1) 查找
    // 都用 _ 前缀挂实例上，跳过 Vue 响应式追踪；显式初始化为 null 避免 undefined 误判
    this._allPersons = null;
    this._nodeMap = null;
    // ===== 需求一：部门筛选相关非响应式缓存 =====
    // _visibleKeySet：当前部门筛选下「可见节点唯一键」集合（祖先链 + 命中子树全部节点）。
    //   为 null 表示无部门筛选，filterNode 走原逻辑；非 null 时 filterNode O(1) 查表。
    // _hitOrgKeySet：命中部门自身的唯一键集合，供 scoped slot 整名高亮判断。
    // _descendantOrgKeysToCollapse：命中部门的后代组织键集合（命中部门自身不含），
    //   供 filter 后 collapse 纠正，实现「命中部门展开、子部门默认收起」。
    // _lastOrgFilterKeyword：上次用于计算可见集合的部门关键词，用于跳过关键词未变时的整树重算。
    this._visibleKeySet = null;
    this._hitOrgKeySet = null;
    this._descendantOrgKeysToCollapse = null;
    this._lastOrgFilterKeyword = null;
  },
  beforeDestroy() {
    // 防抖函数需要 cancel，避免组件销毁后仍触发 filter
    if (this.debouncedPersonSearch) this.debouncedPersonSearch.cancel();
    if (this.debouncedOrgSearch) this.debouncedOrgSearch.cancel();
    // ===== 新增（优化项 2 - 虚拟滚动）：释放 resize 监听 =====
    window.removeEventListener("resize", this.measureViewport);
    // ===== 释放非响应式缓存，帮助 GC =====
    // 这些缓存可能持有上千节点对象的引用，组件销毁时显式置空，避免延迟回收
    this._allPersons = null;
    this._nodeMap = null;
    // 需求一：释放部门筛选缓存
    this._visibleKeySet = null;
    this._hitOrgKeySet = null;
    this._descendantOrgKeysToCollapse = null;
    this._lastOrgFilterKeyword = null;
  },
  methods: {
    /**
     * 初始化面板（弹窗每次打开 / 嵌入式挂载时由父组件调用）
     * 重置所有交互状态，并触发数据加载
     */
    initPanel() {
      // ===== 兜底（双保险）：清空 vue-easy-tree 内部勾选态 store =====
      // 配合 index.vue 的 :key="selectType" 重建机制。即便父组件复用同一实例
      // （未触发重建，如仅 visible 变化重新打开），也先把上一次残留的树勾选态彻底清掉，
      // 避免同 id 节点继承旧勾选 + check-strictly 切换（org↔person）导致的级联误勾。
      // setCheckedAll(false) 是 O(N) 一次遍历、无回溯，性能开销可忽略。
      if (this.$refs.tree) this.$refs.tree.setCheckedAll(false);
      this.selectedItems = [];
      this.searchText = "";
      this.orgNameKeyword = "";
      this.filterClassManagerId = "";
      this.filterPayStructure = "";
      this.selectedPersonType = "";
      this.selectedEmployeeType = "";
      // 右侧已选筛选条件一并重置
      this.rightSearchKeyword = "";
      this.rightClassManagerId = "";
      this.rightPayStructure = "";
      // 需求一：清空部门筛选缓存，避免下次打开残留
      this._visibleKeySet = null;
      this._hitOrgKeySet = null;
      this._descendantOrgKeysToCollapse = null;
      this._lastOrgFilterKeyword = null;
      const disabled = this.editMode === "edit-disabled";
      this.disabledIdSet = disabled
        ? new Set(this.initialData.map((item) => this.getUniqueKey(item)))
        : new Set();
      this.loadData();
      // ===== 新增（优化项 2 - 虚拟滚动）=====
      // Dialog 打开时容器才有真实尺寸，初始化末尾补一次测量，
      // 保证预填项跨过阈值时虚拟滚动的 viewportHeight/containerWidth 已就绪。
      this.$nextTick(() => this.measureViewport());
    },

    /** 对外暴露：获取当前已选项（父组件 handleConfirm 时调用） */
    getSelected() {
      return this.selectedItems;
    },

    /**
     * 对外暴露：清空面板所有交互状态
     *
     * 清空范围（与 initPanel 的区别）：
     *   - reset 只重置交互状态（已选项 / 搜索词 / 筛选下拉 / 树勾选 / 搜索关键词缓存）
     *   - initPanel 在 reset 基础上还会触发 loadData 重新拉数据
     *   - 调用时机：reset 用于 Dialog 关闭，initPanel 用于 Dialog 打开
     *
     * 注意：disabledIdSet（edit-disabled 模式锁定项）和 _allPersons/_nodeMap 缓存不在这里清，
     *       因为它们会在下次 initPanel→loadData 时重建
     */
    reset() {
      this.selectedItems = [];
      this.searchText = "";
      this.orgNameKeyword = "";
      this.filterClassManagerId = "";
      this.filterPayStructure = "";
      this.selectedPersonType = "";
      this.selectedEmployeeType = "";
      // 右侧已选筛选条件一并重置
      this.rightSearchKeyword = "";
      this.rightClassManagerId = "";
      this.rightPayStructure = "";
      // 搜索关键词缓存同步清空，避免下次打开时 filterNode 读到上次搜索的残留
      // 需求一：清空部门筛选缓存
      this._visibleKeySet = null;
      this._hitOrgKeySet = null;
      this._descendantOrgKeysToCollapse = null;
      this._lastOrgFilterKeyword = null;
      // ===== 性能优化（优化项 1 - 关闭/取消卡死治本）=====
      // 旧实现用 setCheckedKeys([])，其内部 _getAllNodes()+sort()+对全树每个节点 setChecked(false)，
      // 万级树固定 O(N) 全树遍历 + 1 万次响应式写，且 reset 走 index.vue 的 watch.visible（无 loading 遮罩），
      // 导致关闭弹窗白卡一两分钟。
      // 改用 setCheckedAll(false)（纯 O(N) 一次遍历，无 sort/无回溯）。reset 是彻底清空，
      // 无需保留任何勾选（下次打开会 initPanel 重新初始化），直接全清最干净。
      if (this.$refs.tree) this.$refs.tree.setCheckedAll(false);
    },

    /**
     * 加载树数据
     * - 传 fetchApi：使用调用方提供的数据源
     * - 未传 fetchApi：使用默认接口 getDefaultTreeList（位于 ./api.js）
     * 加载完成后：
     * 1. org 模式下用 stripPersons 把人员节点从 children 中剔除
     *    —— 这是 v2 优化：直接修改 treeData 而不是用 computed.filterOrgOnly
     *    避免「渲染节点」与「业务操作节点」引用不一致导致 disabled 同步失败
     * 2. 计算默认展开节点 + 人员总数缓存
     * 3. 编辑模式下初始化预填项
     */
    async loadData() {
      this.loading = true;
      try {
        const fetcher = this.fetchApi || getDefaultTreeList;
        let data = await fetcher({});
        // ===== 新增：为人员数据添加 perType 属性（模拟数据） =====
        // personOrg 也需要人员类型用于左侧筛选，故用 isPersonFilterMode 判断
        if (this.isPersonFilterMode) {
          this.assignPersonTypes(data);
          this.assignEmployeeTypes(data);
        }
        if (this.selectType === "org") {
          // 就地剔除人员节点，使 treeData 与渲染节点引用一致
          data = this.stripPersons(data);
        }
        // ===== 新增（唯一键归一化）=====
        // 后端数据 copId 会重复、id 可能缺失，组件内部统一以 superIdAndUserId 作为唯一标识。
        // 在 Object.freeze 之前遍历补全：缺失 superIdAndUserId 的节点用 id 兜底，
        // 保证全树节点必有唯一键（node-key / Set 去重 / _nodeMap 查找都依赖它）。
        this.normalizeUniqueKey(data);
        // ===== 性能优化（方案 A1 - 冻结时机修正，治本「打开就卡」）=====
        // Vue 2 的 observe() 在赋值瞬间检查 Object.isExtensible：冻结数组不可扩展，
        // observe 直接 return，绝不会创建 Observer 去深度遍历整棵树（万级节点 × 每属性 defineReactive）。
        // 关键：freeze 必须在「赋值前」执行 —— 旧实现把 Object.freeze 放在 this.treeData = data
        // 之后，赋值那一刻整树早已被完整劫持，freeze 形同虚设。提前到赋值前，才真正跳过深度劫持。
        // 只冻结外层数组容器：node 对象本身未冻结，disabled 字段仍可就地修改；
        // 且 vue-easy-tree 通过 Node 包装器的 disabled getter 懒读原始数据，配合各处 setChecked/filter
        // 触发的树重渲染，禁用态显示依旧正确（不依赖原始节点的响应式）。
        Object.freeze(data);
        this.treeData = data;
        this.expandedKeys = this.getDefaultExpandedKeys(this.treeData);
        // ===== 新增（性能优化 方案 1）=====
        // 把全部人员节点缓存到非响应式属性 _allPersons，避免后续每次全选 / 计数都重新递归 treeData。
        // 用 _ 前缀的普通属性挂在实例上，不进 Vue 响应式追踪，节省大数组的 defineProperty 开销。
        // person / personOrg 模式才需要（都要按人员筛选 / 计数）；org 模式 treeData 已 stripPersons，缓存空数组即可。
        this._allPersons = this.isPersonFilterMode
          ? this.flattenPersons(this.treeData)
          : [];
        this.totalPersonCount = this._allPersons.length;
        // ===== 新增（personOrg 模式）：把所有人员节点标记为禁用 =====
        // personOrg 左侧同时展示人员和组织，但人员仅作筛选定位用途、不可勾选，故统一置 disabled。
        // 复用 _allPersons 遍历（避免再走一次整树）；与 edit-disabled 的 disabledIdSet 互不影响。
        if (this.selectType === "personOrg") {
          this.markPersonsDisabled();
        }
        // ===== 新增（优化项 3 - Map 加速查找）=====
        // 构建节点 ID → 节点引用的 Map，把 findNodeById 从 O(n) 递归降为 O(1) 查找。
        // 用 _ 前缀挂在实例上，跳过 Vue 响应式追踪（持有节点引用，不重新创建对象）。
        // 只在 loadData 时构建一次，treeData 不变期间持续命中。
        this._nodeMap = new Map();
        this.buildNodeMap(this.treeData);
        // 注：treeData 的 Object.freeze 已提前到「赋值前」执行（见上方方案 A1），此处不再重复冻结。
        if (this.initialData.length > 0 && this.editMode !== "add") {
          // ===== 修改（方案 C - 预填期间保持 loading）=====
          // 旧实现不 await：finally 先把 loading 置 false，预填勾选随后在 $nextTick 里执行，
          // 大数据量时卡顿期间既无遮罩、弹窗也画不出来，表现为「渲染失败」。
          // 现在等预填勾选完成后再关闭 loading，遮罩覆盖整个初始化过程。
          await this.initPreselectedItems();
        }
      } finally {
        this.loading = false;
      }
    },

    /**
     * ===== 新增：为人员节点分配 perType 属性（模拟数据） =====
     * 后续接口返回真实 perType 后可移除此方法。
     * 从所有人员中随机挑选 500 人分配类型，其余保持无类型状态，模拟真实场景。
     * 注意：仅当节点没有 perType 时才分配，避免覆盖接口已有的真实值。
     *
     * @param {Array} nodes 树数据
     */
    assignPersonTypes(nodes) {
      if (!nodes || !nodes.length) return;

      // 第一步：收集所有人员节点
      const allPersons = [];
      const stack = nodes.slice();
      while (stack.length) {
        const node = stack.pop();
        if (node.type === "person" && !node.perType) {
          allPersons.push(node);
        }
        if (node.children && node.children.length) {
          for (const child of node.children) stack.push(child);
        }
      }

      // 第二步：随机挑选 500 人（如果总人数不足 500，则全部分配）
      const targetCount = Math.min(500, allPersons.length);
      const selectedPersons = [];
      const allIndexes = Array.from({ length: allPersons.length }, (_, i) => i);

      // Fisher-Yates 洗牌算法随机选择
      for (let i = 0; i < targetCount; i++) {
        const randomIndex =
          Math.floor(Math.random() * (allIndexes.length - i)) + i;
        [allIndexes[i], allIndexes[randomIndex]] = [
          allIndexes[randomIndex],
          allIndexes[i],
        ];
        selectedPersons.push(allPersons[allIndexes[i]]);
      }

      // 第三步：为选中的 500 人轮询分配类型
      const typeIds = this.personTypeList.map((t) => t.CODEITEMID);
      selectedPersons.forEach((person, index) => {
        person.perType = typeIds[index % typeIds.length];
      });

      // eslint-disable-next-line no-console
      console.log(
        `[SelectTreePanel] 已为 ${selectedPersons.length}/${allPersons.length} 名人员分配 perType（模拟数据）`
      );
    },

    /**
     * ===== 新增：为人员节点分配 natureOfWork 属性（模拟数据） =====
     * 后续接口返回真实 natureOfWork 后可移除此方法。
     * 按索引轮询分配人员性质，每 4 人保留 1 人无性质，便于演示「无性质则隐藏」规则。
     * 注意：仅当节点没有 natureOfWork 时才分配，避免覆盖接口已有的真实值。
     *
     * @param {Array} nodes 树数据
     */
    assignEmployeeTypes(nodes) {
      if (!nodes || !nodes.length) return;
      const ids = this.employeeTypeList.map((t) => t.codeItemId);
      const stack = nodes.slice();
      let i = 0;
      while (stack.length) {
        const node = stack.pop();
        if (node.type === "person" && !node.natureOfWork) {
          // 每 4 人跳过 1 人，模拟部分人员无人员性质（该部分选性质时会被隐藏）
          if (i % 4 !== 3) node.natureOfWork = ids[i % ids.length];
          i++;
        }
        if (node.children && node.children.length) {
          for (const child of node.children) stack.push(child);
        }
      }
    },

    /**
     * ===== 新增（唯一键归一化）=====
     * 遍历整棵树，为缺失 superIdAndUserId 的节点补上 id 作为兜底唯一键。
     * 组件内所有唯一性判断（node-key / Set 去重 / _nodeMap 查找 / disabledIdSet）
     * 统一走 superIdAndUserId，彻底规避后端 copId 重复、id 缺失导致选不中的问题。
     * 必须在 loadData 中、Object.freeze 之前调用一次。
     *
     * 已知限制：兜底键取 id，仅当「节点有 id、只是缺 superIdAndUserId」时才唯一。
     * 若 id 也缺失（undefined），所有这类节点兜底键相同，仍无法区分（数据层缺陷，组件无法解决）。
     * 前提依赖：后端保证 superIdAndUserId 必返回。
     */
    normalizeUniqueKey(nodes) {
      // useIdAsKey 模式下直接以 id 作键，无需注入 superIdAndUserId，
      // 也就不必依赖「后端保证 superIdAndUserId 必返回」这一前提。
      if (this.useIdAsKey || !nodes) return;
      for (const node of nodes) {
        if (!node.superIdAndUserId) node.superIdAndUserId = node.id;
        if (node.children) this.normalizeUniqueKey(node.children);
      }
    },

    /**
     * 获取节点/已选项的唯一键。
     * - useIdAsKey=true：直接取 id（后端只回传 id/copId/name/type 时，预填数据与树节点才能对齐）
     * - 默认：优先 superIdAndUserId，缺失时用 id 兜底。
     * 树内节点经 normalizeUniqueKey 归一化后必有 superIdAndUserId，
     * 此处兜底仅服务于旧数据格式的 initialData（编辑模式预填/锁定）。
     */
    getUniqueKey(item) {
      if (this.useIdAsKey) return item.id;
      return item.superIdAndUserId || item.id;
    },

    /**
     * org 模式专用：递归剔除 person 节点，只保留组织节点（org / cus）
     * 注意：会修改传入的节点对象（children 被替换），但只在 loadData 中调用一次，且原数据已是 fetcher 返回的新对象，不会污染上游
     */
    stripPersons(nodes) {
      if (!nodes) return [];
      return nodes
        .filter((n) => this.isOrgNode(n))
        .map((n) => {
          if (n.children) n.children = this.stripPersons(n.children);
          return n;
        });
    },

    /**
     * 默认展开节点策略
     *
     * ===== 优化项 8：只展开根节点 =====
     * 原实现：展开根节点 + 所有第一级子组织（约 5-10 个节点）
     *   问题：大数据量场景下首屏要渲染第一级所有 org 的子树（含人员节点），
     *         3012 员工 + 5 个第一级部门，首屏渲染节点数 = 几百到上千
     *         即使有 vue-easy-tree 虚拟滚动，首屏 patch 仍偏慢
     * 现实现：只展开根节点（一个根 org），用户按需点击展开子组织
     *   收益：首屏渲染节点数降到几十，可见区域立即响应
     *   兼容性：vue-easy-tree 仍记录 expandedKeys，用户点击展开时正常工作
     *   UX 影响：首次打开看到的展开层级少一层，业务可接受（产品已确认）
     *
     * @param {Array} data 树根数据（一般只有一个顶级 org 节点）
     * @returns {Array<string>} 需要默认展开的节点 ID 列表
     */
    getDefaultExpandedKeys(data) {
      // 只返回根节点 ID，子组织默认收起
      // 注意：node-key 已改为 superIdAndUserId，expandedKeys 必须配套使用唯一键，否则默认展开失效
      if (data && data[0]) return [this.getUniqueKey(data[0])];
      return [];
    },

    /**
     * 初始化预填项（编辑模式）
     * - edit 模式：预填到右侧，可自由删除
     * - edit-disabled 模式：预填且左侧节点禁用，右侧不可删除
     *
     * 必须 $nextTick：tree 渲染未完成时 setChecked 会无效（vue-easy-tree 内部节点 map 还没建好）
     * 返回 Promise（勾选完成后 resolve），供 loadData await 以保持 loading 覆盖整个预填过程（方案 C）
     */
    async initPreselectedItems() {
      const disabled = this.editMode === "edit-disabled";
      const storeData = this.initialData.map((item) => ({ ...item, disabled }));
      this.selectedItems = storeData;
      this.emitChange();
      await this.$nextTick();
      // ===== 性能优化（方案 A - 大数据量预填卡死治本）=====
      // 上一版逐个 setChecked(id, true)：每勾一个人，vue-easy-tree 都会 reInitChecked(父部门)，
      // 其 getChildState 遍历父部门全部直属子节点 → 单部门 M 人全部预填时 O(M²)，
      // 实测单部门 1 万人主线程卡 10s+（云桌面数十秒）。
      // 改为 batchSetLeafChecked：叶子直接置勾选态，受影响的祖先每个只重算一次，整体 ≈ O(N)。
      this.batchSetLeafChecked(
        storeData.map((item) => this.getUniqueKey(item)),
        true
      );
      // ===== 新增（personOrg 模式）：预填组织后禁用其下级，与手动勾选行为一致 =====
      // 仅对 personOrg 生效，不改动 org 现状（避免影响已上线行为）。
      if (this.selectType === "personOrg") {
        storeData.forEach((item) => {
          const node = this.findNodeById(this.treeData, this.getUniqueKey(item));
          if (node) this.disableDescendants(node);
        });
      }
      if (disabled) {
        this.markDisabledNodes(this.treeData, this.disabledIdSet);
      }
    },

    /**
     * ===== 新增（方案 A/B - 批量设置勾选态，治理逐个 setChecked 的 O(M²)）=====
     * 与逐个 tree.setChecked(key, checked) 结果一致，但复杂度从 O(M × 兄弟数) 降为 ≈ O(N)：
     *   1. 叶子节点（人员）：直接置 checked / indeterminate（与 Node.setChecked 对叶子的效果相同），
     *      并收集其全部祖先（level > 0，与 reInitChecked 的回溯范围一致）
     *   2. 祖先按 level 从深到浅，各自只按子节点状态重算一次（口径同 vue-easy-tree 的 reInitChecked）
     *   3. 非叶子节点（数量极少）仍走原 tree.setChecked，保证语义不变；
     *      其结果依赖当前子节点状态，故调用前先把已累积的祖先重算刷新，保持与逐个调用的顺序语义一致
     * check-strictly（org / personOrg 模式）下父子不联动，直接置勾选态即可，无需回溯祖先。
     *
     * @param {Array<string>} keys 节点唯一键（node-key 体系）
     * @param {boolean} checked 目标勾选态
     */
    batchSetLeafChecked(keys, checked) {
      const tree = this.$refs.tree;
      if (!tree || !keys.length) return;
      const checkStrictly = tree.store.checkStrictly;
      const ancestors = new Set(); // 待重算的祖先节点（Set 去重，每个只重算一次）
      // 自底向上重算：子部门先算完，父部门再读取其最新状态
      const flushAncestors = () => {
        Array.from(ancestors)
          .sort((a, b) => b.level - a.level)
          .forEach((node) => this.recalcNodeCheckState(node));
        ancestors.clear();
      };
      keys.forEach((key) => {
        const node = tree.getNode(key);
        if (!node) return;
        if (!checkStrictly && !node.isLeaf) {
          flushAncestors();
          tree.setChecked(key, checked);
          return;
        }
        node.indeterminate = false;
        node.checked = checked;
        if (checkStrictly) return;
        let parent = node.parent;
        while (parent && parent.level > 0) {
          ancestors.add(parent);
          parent = parent.parent;
        }
      });
      flushAncestors();
    },

    /**
     * 按子节点状态重算单个节点的勾选/半选态（与 vue-easy-tree 内部 reInitChecked 判定一致，但不向上回溯）
     * - 子节点全勾选：勾选
     * - 部分勾选（含子节点半选）：半选
     * - 全未勾选：未勾选
     */
    recalcNodeCheckState(node) {
      const childNodes = node.childNodes;
      if (!childNodes.length) return;
      let all = true;
      let none = true;
      for (let i = 0; i < childNodes.length; i++) {
        const child = childNodes[i];
        if (child.checked !== true || child.indeterminate) all = false;
        if (child.checked !== false || child.indeterminate) none = false;
      }
      node.checked = all;
      node.indeterminate = !all && !none;
    },

    /**
     * 递归标记 idSet 中的节点为 disabled
     * 用 $set 是因为节点原始对象可能没有 disabled 字段，Vue 2 不会自动追踪新属性
     */
    markDisabledNodes(nodes, idSet) {
      nodes.forEach((node) => {
        if (idSet.has(this.getUniqueKey(node))) {
          this.$set(node, "disabled", true);
        }
        if (node.children) this.markDisabledNodes(node.children, idSet);
      });
    },

    /**
     * ===== 新增（personOrg 模式）=====
     * 把所有人员节点标记为禁用（灰显、不可勾选）。personOrg 左侧展示人员仅用于筛选定位，
     * 组织才是勾选目标。复用 loadData 已构建的 _allPersons 遍历，避免再走一次整树。
     * 用 $set 兜底节点无 disabled 字段的情况；treeData 外层数组虽被 Object.freeze，
     * 但节点对象本身未冻结，disabled 可就地写入，vue-easy-tree 懒读该字段渲染禁用态。
     */
    markPersonsDisabled() {
      const persons = Array.isArray(this._allPersons)
        ? this._allPersons
        : this.flattenPersons(this.treeData);
      persons.forEach((person) => {
        if (!person.disabled) this.$set(person, "disabled", true);
      });
    },

    /**
     * 判断节点是否为「组织节点」。
     * 组织有两种 type：'org'（普通组织）和 'cus'（客户/特殊组织），二者都可勾选、都参与
     * 禁用下级 / 搜索保留 / 剔除人员等组织逻辑。统一用此函数判断，避免散落硬编码漏掉 cus。
     */
    isOrgNode(node) {
      return !!node && (node.type === "org" || node.type === "cus");
    },

    /**
     * 树勾选事件入口，按 selectType 分发到对应处理函数。
     *
     * ===== 优化（方案 A - 大数据量点击卡顿修复）=====
     * 根因：旧实现把「所有」节点点击都走 runWithLoading + 全量 getCheckedNodes +
     *      syncTreeCheckedKeys(setCheckedKeys)。后两者都是整树 O(n) 遍历，
     *      11000 节点在 win10 云桌面上单次点击就卡到秒级。
     *
     * 分流策略：
     *   1. 选组织模式：保持原 runWithLoading + handleOrgCheck（org 节点数通常不大）。
     *   2. 选人员模式 - 点单个人员叶子：树内部已自动切换勾选态，只需对 selectedItems
     *      做增量增/删（O(1)），不调 getCheckedNodes / setCheckedKeys、不走 loading。
     *   3. 选人员模式 - 点组织节点（org/cus）：级联勾选大量子节点，仍走 runWithLoading
     *      全量重建路径，遮罩覆盖耗时操作。
     */
    handleCheck(node, checkedInfo) {
      // loading 期间忽略重复点击（与 handleSelectAll/handleClear 保持一致）
      if (this.loading) return;

      if (this.isOrgSelectMode) {
        // 选组织模式 / personOrg 模式：勾选目标都是组织，走 org 勾选逻辑，loading 包裹。
        // personOrg 下人员节点已禁用（点不到），此处仅会收到组织节点的勾选回调。
        this.runWithLoading(() => {
          this.handleOrgCheck(node, checkedInfo);
          this.emitChange();
        });
        return;
      }

      // ===== 选人员模式 =====
      if (node.type === "person") {
        // 点单个人员叶子：增量更新，O(1)，无整树遍历、无 loading
        const isChecked = checkedInfo.checkedKeys.includes(
          this.getUniqueKey(node)
        );
        if (isChecked) {
          this.addPersonToSelected(node);
        } else {
          this.removePersonFromSelected(this.getUniqueKey(node));
        }
        this.emitChange();
      } else {
        // 点组织节点（org/cus）：级联勾选触发大量变更。
        // 方案 1 优化后 handlePersonCheck 不再做全树 setCheckedKeys 回设，
        // 仅剩 getCheckedNodes 全树遍历（万级仍有几百毫秒），故按树规模决定是否上 loading 遮罩。
        if (this.shouldShowLoadingForTree()) {
          this.runWithLoading(() => {
            this.handlePersonCheck(node, checkedInfo);
            this.emitChange();
          });
        } else {
          this.handlePersonCheck(node, checkedInfo);
          this.emitChange();
        }
      }
    },

    /**
     * ===== 新增（方案 A）：点击单个人员叶子 - 增量加入已选 =====
     * 树内部已完成勾选态切换，这里只把该人员补进 selectedItems。
     *
     * - 幂等：已在 selectedItems 中（按 id）则跳过，避免重复
     * - 一次性赋值新数组触发响应式，右侧列表只 diff 一次
     * - 字段与 handlePersonCheck 的全量重建保持完全一致，保证 confirm 返回格式不变
     *
     * @param {Object} node 被勾选的人员节点
     */
    addPersonToSelected(node) {
      // 去重按唯一键 superIdAndUserId 判断，id/copId 重复的人员也能同时选中
      if (
        this.selectedItems.some(
          (item) => this.getUniqueKey(item) === this.getUniqueKey(node)
        )
      )
        return;
      const newItem = {
        id: node.id,
        copId: node.copId,
        name: node.name,
        type: "person",
        superId: node.superId,
        superIdAndUserId: node.superIdAndUserId,
        jobNo: node.jobNo,
        classManagerId: node.classManagerId,
        payStructure: node.payStructure,
        disabled: false,
      };
      this.selectedItems = [...this.selectedItems, newItem];
    },

    /**
     * ===== 新增（方案 A）：点击单个人员叶子 - 增量移出已选 =====
     * 按唯一键（superIdAndUserId）过滤移除。edit-disabled 模式下的锁定项（disabled=true）不允许被取消，
     * 故跳过对 disabled 项的删除（双保险：disabled 节点在树上本就不可点）。
     *
     * @param {string} uniqueKey 取消勾选的人员节点唯一键
     */
    removePersonFromSelected(uniqueKey) {
      const target = this.selectedItems.find(
        (item) => this.getUniqueKey(item) === uniqueKey
      );
      if (target && target.disabled) return;
      this.selectedItems = this.selectedItems.filter(
        (item) => this.getUniqueKey(item) !== uniqueKey
      );
    },

    /**
     * 选组织模式 - 勾选逻辑
     * 1. 取消勾选：从已选移除，恢复下级可选
     * 2. 勾选：移除已选的下级组织，加入当前组织，禁用所有下级
     *
     * 为什么必须用 findNodeById 拿原始节点？
     *   vue-easy-tree 回调传入的 node 是渲染时的快照，children 引用可能不完整
     *   操作 disabled 必须用 treeData 中的原始对象，才能让响应式生效
     */
    handleOrgCheck(node, checkedInfo) {
      const isChecked = checkedInfo.checkedKeys.includes(
        this.getUniqueKey(node)
      );
      const originalNode =
        this.findNodeById(this.treeData, this.getUniqueKey(node)) || node;
      if (!isChecked) {
        // 取消勾选：从已选移除，恢复下级可选
        this.selectedItems = this.selectedItems.filter(
          (item) => this.getUniqueKey(item) !== this.getUniqueKey(node)
        );
        this.enableDescendants(originalNode);
        return;
      }
      // ===== 优化项 5：合并两次树遍历 =====
      // 原实现：先 getAllDescendantOrgIds 拿 IDs（遍历 1 次），再 disableDescendants 设 disabled（遍历 1 次）
      // 现实现：collectAndDisableDescendantOrgs 一次遍历同时完成两件事，并返回 Set（O(1) 查询）
      // filter selectedItems 时用 Set.has 替代 Array.includes，O(m) → O(1)
      const descendantIdSet =
        this.collectAndDisableDescendantOrgs(originalNode);
      this.selectedItems = this.selectedItems.filter(
        (item) => !descendantIdSet.has(this.getUniqueKey(item))
      );
      descendantIdSet.forEach((uniqueKey) =>
        this.$refs.tree.setChecked(uniqueKey, false)
      );
      // 取出 node 中除 children 之外的字段，加入已选
      const { children, ...orgData } = node;
      this.selectedItems.push({ ...orgData, disabled: false });
    },

    /**
     * 选人员模式 - 勾选逻辑
     *
     * 为什么用 getCheckedNodes 全量重建，而不是基于 node 增量加减？
     *   勾选组织节点时，vue-easy-tree 内部会级联勾选其下所有人员（叶子节点），
     *   但 handleCheck 只回调一次（带的是被勾选的组织节点）。
     *   全量重建确保所有被级联勾选的人员都进 selectedItems，避免漏选。
     *
     * disabled 项保留：edit-disabled 模式下已选项不能被取消，需要单独保留
     *
     * @param {Object} node 触发勾选的节点
     * @param {Object} checkedInfo vue-easy-tree 勾选信息
     * @param {boolean} syncTreeNow （已废弃，保留签名兼容）原用于控制 setCheckedKeys 同步/延后；
     *   方案 1 优化后不再做全树回设，此参数不再生效。
     *
     * ===== 性能优化（方案 1 - 点组织级联万级数据从分钟级降到秒级）=====
     * 根因：旧实现末尾调 syncTreeCheckedKeys → vue-easy-tree.setCheckedKeys，
     *      其内部对「全树每个节点」都做一次 keys.indexOf（O(N×M)），
     *      11000 节点 × 10000 已选 ≈ 上亿次比较 + 整树 setChecked 响应式，故卡三四分钟。
     * 优化：
     *   - 无筛选（getCheckedNodes 结果即最终结果）：完全不回设树，直接重建 selectedItems，
     *     与 hrcloudfrond/SelectEmp 的做法一致（点完即取，不碰树）。
     *   - 有筛选（需剔除被筛掉/隐藏的级联人员）：只对「被剔除的少量节点」逐个
     *     setChecked(id,false)（O(剔除数)，远小于全树），不调 setCheckedKeys 全量回设。
     */
    handlePersonCheck(node, checkedInfo, syncTreeNow = false) {
      const checkedNodes = this.$refs.tree.getCheckedNodes();
      const personNodes = checkedNodes.filter((n) => n.type === "person");
      const disabledItems = this.selectedItems.filter((item) => item.disabled);
      const disabledIds = new Set(
        disabledItems.map((item) => this.getUniqueKey(item))
      );
      // 本次勾选前已在右侧的人员唯一键 —— 保留，不受当前筛选影响（避免误删之前已选）
      const prevSelectedIds = new Set(
        this.selectedItems.map((item) => this.getUniqueKey(item))
      );
      // 是否处于「有筛选」状态：有筛选才需要剔除被筛掉的级联人员；无筛选则 getCheckedNodes 即最终结果。
      // ===== 优化项 B（小改 - 消除重复计算）=====
      // 直接看筛选字段的原始值判断「有无筛选」，避免调 hasActiveFilter() 里的 parseKeywords；
      // 搜索词只需 trim 判空（无需 split/去重），其余项直接判真。
      // 有筛选时才调一次 getFilteredVisiblePersons()（其内部含唯一一次 parseKeywords + 全表过滤 + 部门筛选叠加），
      // 不再像旧实现那样先 hasActiveFilter 算一遍 parseKeywords、再 getFilteredVisiblePersons 又算一遍。
      // 需求一：orgNameKeyword（部门筛选）也必须纳入 —— 否则勾选可见祖先/命中部门时，
      //   级联会把被部门筛选隐藏的人员一并选中。selectedEmployeeType（人员性质）同理一并纳入。
      const hasFilter = !!(
        this.searchText.trim() ||
        this.orgNameKeyword.trim() ||
        this.filterClassManagerId ||
        this.filterPayStructure ||
        this.selectedPersonType ||
        this.selectedEmployeeType
      );
      // 仅在有筛选时才构建匹配集合（无筛选时全部命中，无需计算，省一次整表过滤）
      const matchedIdSet = hasFilter
        ? new Set(
            this.getFilteredVisiblePersons().map((p) => this.getUniqueKey(p))
          )
        : null;

      // 收集被筛选排除、需要从树勾选态移除的节点唯一键（仅有筛选时可能非空）
      const excludedIds = [];
      const newItems = [];
      personNodes.forEach((n) => {
        if (disabledIds.has(this.getUniqueKey(n))) return;
        // 无筛选：全部保留；有筛选：之前已选的保留，新级联进来的必须命中筛选条件
        const keep =
          !hasFilter ||
          prevSelectedIds.has(this.getUniqueKey(n)) ||
          matchedIdSet.has(this.getUniqueKey(n));
        if (keep) {
          newItems.push({
            id: n.id,
            copId: n.copId,
            name: n.name,
            type: "person",
            superId: n.superId,
            superIdAndUserId: n.superIdAndUserId,
            jobNo: n.jobNo,
            classManagerId: n.classManagerId,
            payStructure: n.payStructure,
            disabled: false,
          });
        } else {
          excludedIds.push(this.getUniqueKey(n));
        }
      });
      this.selectedItems = [...disabledItems, ...newItems];

      // ===== 关键提速：不再 setCheckedKeys 全量回设 =====
      // 无筛选：树勾选态已正确，零回设（秒级）。
      // 有筛选：只把被剔除的节点取消勾选（组织随之自动变半选）。
      // 方案 B：剔除数可能上千，批量处理避免逐个 setChecked 的 O(M²)
      if (excludedIds.length) {
        this.batchSetLeafChecked(excludedIds, false);
      }
    },

    /**
     * 一键全选当前筛选后可见的人员（上限 selectAllLimit 人，0 表示不限制）
     *
     * 完整流程：
     *   1. loading 期间忽略重复点击（防止双击造成状态混乱）
     *   2. 计算当前筛选条件下的可见人员列表（getFilteredVisiblePersons）
     *   3. selectAllLimit > 0 且超过上限时 Message.error 提示并 return，不修改任何状态
     *   4. ===== 方案 2 =====：是否走 loading 由「整树节点数」决定（shouldShowLoadingForTree），
     *      而非人数 —— 因为真正的耗时来自 setCheckedKeys 遍历整树：
     *      - 整树达阈值 → runWithLoading，且 doSelectAll(syncTreeNow=true) 同步执行 setCheckedKeys，
     *        loading 遮罩稳定覆盖整个卡顿过程
     *      - 否则同步执行（doSelectAll(false)），避免小数据量的 loading 闪烁
     *
     * 设计要点：上限/最小时长/树规模阈值都从 prop 读取
     *          （selectAllLimit/minLoadingDuration/treeSizeThreshold），调用方可按业务场景调整
     */
    handleSelectAll() {
      // loading 期间忽略重复点击
      if (this.loading) return;
      const visiblePersons = this.getFilteredVisiblePersons();
      // 上限校验先做，不进 loading 路径
      // selectAllLimit > 0 时才校验上限；0 表示不限制，跳过校验可全选当前筛选下的全部人员
      if (
        this.selectAllLimit > 0 &&
        visiblePersons.length > this.selectAllLimit
      ) {
        this.$message.error(
          `一键全选人数支持上限为${this.selectAllLimit}人，请重新选择`
        );
        return;
      }
      // ===== 修改（方案 2 - loading 判定按树规模 + 覆盖 setCheckedKeys）=====
      // 旧逻辑用「本次新增人数 < asyncThreshold」判断是否走 loading，但真正卡顿来自
      // setCheckedKeys 遍历整树，与新增人数无关 —— 故改用整树节点数判定。
      // 整树达阈值（如 3000 人）→ 走 runWithLoading，且 setCheckedKeys 同步在 fn 内执行，
      //   使 loading 真正覆盖整个耗时操作（解决「卡顿时反而没 loading」）。
      // 否则同步执行，避免小数据量的 loading 闪烁。
      if (this.shouldShowLoadingForTree()) {
        this.runWithLoading(() => this.doSelectAll(visiblePersons, true));
      } else {
        this.doSelectAll(visiblePersons, false);
      }
    },

    /**
     * ===== 新增（性能优化）=====
     * 全选核心逻辑：把 visiblePersons 加入 selectedItems 并同步树勾选
     * 抽出来便于同步 / 异步两条路径复用
     *
     * @param {Array} visiblePersons 当前筛选下可见的人员
     * @param {boolean} syncTreeNow 是否「当场同步」执行 setCheckedKeys（方案 2）：
     *   - true（loading 路径）：在本函数内同步调用，使 runWithLoading 的计时真正包含
     *     setCheckedKeys 的耗时，loading 遮罩稳定覆盖整个卡顿过程
     *   - false（快速路径）：延后到 $nextTick 静默执行，让右侧列表先渲染，小数据量下无感
     */
    doSelectAll(visiblePersons, syncTreeNow = false) {
      // 缓存 Set 到局部变量，避免循环中重复构造
      // 去重按唯一键 superIdAndUserId，id/copId 重复的人员也能被全选选中
      const existingIdSet = new Set(
        this.selectedItems.map((item) => this.getUniqueKey(item))
      );
      // ===== 修改（性能优化 方案 2）=====
      // 原实现：visiblePersons.forEach → 多次 push 进 this.selectedItems
      //         每次 push 都触发 Vue 的响应式通知 + 右侧列表 watcher 重跑，
      //         3012 节点 + 139 次 push 在低端设备上能堆出秒级卡顿。
      // 现在：先在局部变量里把新增项拼好，最后一次性赋值给 selectedItems，
      //       Vue 只 diff 一次、右侧列表只渲染一次。
      const additions = [];
      visiblePersons.forEach((person) => {
        if (!existingIdSet.has(this.getUniqueKey(person))) {
          additions.push({
            id: person.id,
            copId: person.copId,
            name: person.name,
            type: "person",
            superId: person.superId,
            superIdAndUserId: person.superIdAndUserId,
            jobNo: person.jobNo,
            classManagerId: person.classManagerId,
            payStructure: person.payStructure,
            disabled: false,
          });
          existingIdSet.add(this.getUniqueKey(person));
        }
      });
      this.selectedItems = [...this.selectedItems, ...additions];
      // ===== 修改（方案甲 - 治理逐个 setChecked 的 O(M²)）=====
      // 背景：逐个 tree.setChecked(id,true) 时，vue-easy-tree 每次都触发父节点 reInitChecked，
      //      其内部 getChildState 要遍历该父节点的全部兄弟节点。某大部门直属 M 个人员时，
      //      全选 M 次 → 每次遍历 M 个兄弟 → O(M²)，万级人员仍卡几秒~几十秒。
      // 优化：
      //   - 无筛选全选（要勾的就是「全部节点」）：用 tree.setCheckedAll(true) 一次性置全树
      //     checked=true（纯 O(N) 遍历，无 reInitChecked 回溯、无 getChildState），彻底消除 O(M²)。
      //     无筛选时不存在「被禁用但不该选」的人员，全勾安全；右侧 selectedItems 仍按 visiblePersons
      //     构建（不含组织/disabled 字段对外无影响），左右一致。
      //   - 有筛选全选：只勾命中的少量人员，逐个 setChecked 数量小，O(M²) 不会爆，保持原逻辑。
      // 需求一：orgNameKeyword（部门筛选）必须纳入 hasFilter —— 否则部门筛选生效时误判为「无筛选」，
      //   走 setCheckedAll(true) 会把被部门筛选隐藏的全树人员一并勾中。selectedEmployeeType 同理纳入。
      const hasFilter = !!(
        this.searchText.trim() ||
        this.orgNameKeyword.trim() ||
        this.filterClassManagerId ||
        this.filterPayStructure ||
        this.selectedPersonType ||
        this.selectedEmployeeType
      );
      const applyChecked = () => {
        if (hasFilter) {
          // 有筛选：仅勾本次新增的命中人员。
          // 方案 B：命中数可能上千（如按排班状态筛选），批量处理避免 O(M²)
          this.batchSetLeafChecked(
            additions.map((item) => this.getUniqueKey(item)),
            true
          );
        } else {
          // 无筛选：一次性全勾，O(N) 无回溯
          this.$refs.tree.setCheckedAll(true);
        }
      };
      if (syncTreeNow) {
        applyChecked();
      } else {
        this.$nextTick(applyChecked);
      }
      this.emitChange();
    },

    /**
     * 选人员模式搜索：解析关键词 → 校验上限 → 预计算部门筛选可见集合 → 触发 tree.filter → collapse 纠正
     * 关键词超过 50 时不调用 filter（避免大量误匹配），但保留用户输入文字便于其修正
     */
    runPersonSearch() {
      // searchText 统一 trim 归一，避免纯空格输入在各方法间口径不一致
      const searchText = this.searchText.trim();
      const keywords = this.parseKeywords(searchText);
      if (keywords.length > 50) {
        this.$message.warning("批量搜索上限为50人，请减少搜索条件");
        return;
      }
      // ===== 需求一：部门筛选预计算 =====
      // 先按 orgNameKeyword 算出可见集合 / 命中部门 / 待收起后代组织；
      // filterNode 内部直接读 _visibleKeySet 做 O(1) 查表。
      this.computeOrgFilterVisibleSet();
      this.$refs.tree.filter({
        text: searchText,
        classManagerId: this.filterClassManagerId,
        payStructure: this.filterPayStructure,
        personType: this.selectedPersonType, // 新增：人员类型筛选
        employeeType: this.selectedEmployeeType, // 新增：人员性质筛选
      });
      // ===== 需求一：filter 后收起命中部门的子部门（命中部门自身保持展开）=====
      // 仅「纯部门筛选」（无人员条件）时收起子部门以展示部门结构；
      // 叠加人员条件时用户在找人，需保持 filter 的展开直达匹配人员，不收起。
      const hasPersonCond = !!(
        searchText ||
        this.filterClassManagerId ||
        this.filterPayStructure ||
        this.selectedPersonType ||
        this.selectedEmployeeType
      );
      if (!hasPersonCond) this.collapseDescendantOrgs();
    },

    /** 选组织模式搜索：orgNameKeyword 与 searchText 二者取其一作部门关键词 */
    runOrgSearch() {
      // org 模式部门关键词：优先 orgNameKeyword（layout 配置了 orgName 框时），
      // 否则用原搜索框 searchText（现有「搜索组织名称」框，向后兼容）。
      this.computeOrgFilterVisibleSet();
      this.$refs.tree.filter(this.getOrgFilterKeyword());
      this.collapseDescendantOrgs();
    },

    /** 清除按钮点击（person/personOrg）：先取消待执行防抖，避免 clear 与 input 重复跑 filter */
    handlePersonSearchClear() {
      this.debouncedPersonSearch.cancel();
      this.runPersonSearch();
    },

    /** 清除按钮点击（org）：先取消待执行防抖，避免 clear 与 input 重复跑 filter */
    handleOrgSearchClear() {
      this.debouncedOrgSearch.cancel();
      this.runOrgSearch();
    },

    /** 当前生效的部门筛选关键词：person/personOrg 用 orgNameKeyword；org 用 orgNameKeyword 兜底 searchText */
    getOrgFilterKeyword() {
      if (this.selectType === "org") {
        return (this.orgNameKeyword || this.searchText || "").trim();
      }
      return (this.orgNameKeyword || "").trim();
    },

    /** 解析搜索关键词：支持中英文逗号分隔、去空、去重 */
    parseKeywords(text) {
      if (!text) return [];
      return text
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);
    },

    /**
     * ===== 需求一：预计算部门筛选可见集合 =====
     * 根据当前部门关键词，一次 DFS 遍历整树算出三份集合（均用唯一键）：
     *   - _visibleKeySet：祖先链（仅路径部门）∪ 命中部门整棵子树（含人员）→ filterNode O(1) 查表
     *   - _hitOrgKeySet：命中部门 + 命中子树内同名命中的子部门 → scoped slot 整名高亮
     *   - _descendantOrgKeysToCollapse：命中部门的后代组织（自身不含）→ filter 后收起子部门
     * 关键词为空时三份集合全部置 null，表示无部门筛选，filterNode 走原逻辑。
     *
     * 命中判断：组织节点且 name 模糊包含关键词。命中部门的整棵子树（含人员）全部可见；
     * 其所有祖先部门仅作路径加入可见集合（祖先的直属人员不会被加入，因为只对命中子树收集人员）。
     *
     * 性能：部门关键词未变化时直接跳过整树 DFS 重算（人员条件变化不影响部门可见集合）。
     * 每次（重）算后自增 orgFilterVersion，供高亮判断建立响应式依赖。
     */
    computeOrgFilterVisibleSet() {
      const keyword = this.getOrgFilterKeyword();
      // 部门关键词未变化 → 可见集合不变，跳过整树 DFS（人员条件变化走 filterNode 即可）
      if (keyword === this._lastOrgFilterKeyword) return;
      this._lastOrgFilterKeyword = keyword;
      this.orgFilterVersion++;
      if (!keyword) {
        this._visibleKeySet = null;
        this._hitOrgKeySet = null;
        this._descendantOrgKeysToCollapse = null;
        return;
      }
      const visible = new Set();
      const hitOrg = new Set();
      const toCollapse = new Set();
      // 把某节点整棵子树（含人员）全部键加入 visible；后代组织加入 toCollapse；
      // 子树内同名命中的子部门也加入 hitOrg（所有同名部门都高亮）。
      const collectSubtree = (node, isHitRoot) => {
        visible.add(this.getUniqueKey(node));
        if (!isHitRoot && this.isOrgNode(node)) {
          // 命中部门自身保持展开、不收起；其后代组织才需要收起
          toCollapse.add(this.getUniqueKey(node));
          // 后代组织若名字同样包含关键词，一并高亮
          if (node.name && node.name.indexOf(keyword) !== -1) {
            hitOrg.add(this.getUniqueKey(node));
          }
        }
        if (node.children) {
          for (const child of node.children) collectSubtree(child, false);
        }
      };
      // DFS 携带祖先路径栈；命中则把路径栈全部入 visible，并收集整棵子树
      const dfs = (node, ancestors) => {
        const hit =
          this.isOrgNode(node) && node.name && node.name.indexOf(keyword) !== -1;
        if (hit) {
          hitOrg.add(this.getUniqueKey(node));
          // 祖先链仅作路径加入（不含祖先直属人员）
          for (const anc of ancestors) visible.add(this.getUniqueKey(anc));
          // 命中部门整棵子树全部可见（子树内同名子部门由 collectSubtree 一并加入 hitOrg）
          collectSubtree(node, true);
          // 命中部门子树已整体处理完，无需再向下 dfs
          return;
        }
        if (node.children) {
          const nextAncestors = ancestors.concat(node);
          for (const child of node.children) dfs(child, nextAncestors);
        }
      };
      for (const root of this.treeData) dfs(root, []);
      this._visibleKeySet = visible;
      this._hitOrgKeySet = hitOrg;
      this._descendantOrgKeysToCollapse = toCollapse;
    },

    /**
     * ===== 需求一：filter 后收起命中部门的子部门 =====
     * vue-easy-tree 的 filter() 会强制展开所有可见非叶子节点（tree-store.js:65），
     * expandedKeys 无法阻止，故需在 filter 之后遍历 _descendantOrgKeysToCollapse 逐个 collapse()。
     * 命中部门自身与路径链祖先保持展开。无部门筛选时集合为 null，直接跳过。
     */
    collapseDescendantOrgs() {
      if (!this._descendantOrgKeysToCollapse || !this.$refs.tree) return;
      const tree = this.$refs.tree;
      this._descendantOrgKeysToCollapse.forEach((key) => {
        const node = tree.getNode(key);
        if (node) node.collapse();
      });
    },

    /** scoped slot 高亮判断：节点是否为命中部门（整名变色） */
    isHitOrg(data) {
      // 读一次响应式 orgFilterVersion 建立依赖：命中集合变化（版本号自增）时，
      // 模板的 :class 绑定会重新求值，避免因 _hitOrgKeySet 非响应式而高亮不更新。
      void this.orgFilterVersion;
      return !!(
        this._hitOrgKeySet && this._hitOrgKeySet.has(this.getUniqueKey(data))
      );
    },

    /**
     * 树节点过滤函数（vue-easy-tree filter-node-method）
     *
     * 分流（需求一 / 需求二合并）：
     *   A. 有部门筛选（_visibleKeySet 非 null）：节点是否可见先看是否在可见集合内；
     *      · 不在集合 → false（隐藏）
     *      · 在集合内：
     *          - org 节点：纯部门筛选（无人员条件）→ true（整棵子树含空子部门都显示）；
     *            叠加人员条件（方案Y）→ 仅命中部门自身 true，其余交父级联动，
     *            子树无匹配人员的子部门隐藏。
     *          - person 节点 → 再叠加人员维度条件（姓名/类型/排班/计薪/性质）
     *   B. 无部门筛选（_visibleKeySet 为 null）：走原人员多维匹配逻辑。
     *      org 节点统一返回 false（需求二）——自身不匹配人员条件，由 filter 父级联动决定显隐：
     *      子树有匹配人员则该组织自动保留、否则隐藏（person 不再置灰，与 personOrg/org 一致）。
     *
     * classManagerId 业务约定：有值=已排班（不论值是什么），null/空=未排班
     * 这里 filterClassManagerId='1' 时检查 !!data.classManagerId，'0' 时检查 !data.classManagerId
     */
    filterNode(value, data) {
      // org 纯选组织模式：有部门筛选集合时按集合查表，否则无筛选全展示
      if (this.selectType === "org") {
        if (this._visibleKeySet) {
          return this._visibleKeySet.has(this.getUniqueKey(data));
        }
        return true;
      }
      // person / personOrg 模式
      const { text, classManagerId, payStructure, personType, employeeType } =
        value || {};
      const hasPersonCond = !!(
        text ||
        classManagerId ||
        payStructure ||
        personType ||
        employeeType
      );
      // ===== 分流 A：存在部门筛选 =====
      if (this._visibleKeySet) {
        // 不在可见子树范围内 → 一律隐藏（即使人员姓名匹配）
        if (!this._visibleKeySet.has(this.getUniqueKey(data))) return false;
        // 组织节点在范围内
        if (this.isOrgNode(data)) {
          // 纯部门筛选（无人员条件）：整棵子树含空子部门都展示
          if (!hasPersonCond) return true;
          // 叠加人员条件（方案Y）：命中部门自身始终显示（搜索目标根）；
          // 其余路径链祖先 / 子部门返回 false 交父级联动——子树无匹配人员则隐藏，
          // 与需求二「隐藏空部门」一致。
          return !!(
            this._hitOrgKeySet &&
            this._hitOrgKeySet.has(this.getUniqueKey(data))
          );
        }
        // 人员节点：在范围内还需叠加人员维度条件（无人员条件则直接显示）
        return !hasPersonCond || this.matchPersonConditions(data, value);
      }
      // ===== 分流 B：无部门筛选，走原人员多维匹配 =====
      if (!hasPersonCond) return true;
      // 组织节点：需求二——自身不匹配，返回 false，交给父级联动隐藏空子树
      if (this.isOrgNode(data)) return false;
      return this.matchPersonConditions(data, value);
    },

    /**
     * 人员节点维度匹配（姓名/工号、排班、计薪、人员类型、人员性质），各条件取交集。
     * 从 filterNode 抽出复用，供「有/无部门筛选」两条分支共用。
     */
    matchPersonConditions(data, value) {
      const { text, classManagerId, payStructure, personType, employeeType } =
        value || {};
      const keywords = this.parseKeywords(text);
      const matchText =
        keywords.length === 0 ||
        keywords.some(
          (kw) =>
            data.name.includes(kw) || (data.jobNo && data.jobNo.includes(kw))
        );
      const matchClassManagerId =
        !classManagerId ||
        (classManagerId === "1" ? !!data.classManagerId : !data.classManagerId);
      const matchPayStructure =
        !payStructure || data.payStructure === payStructure;
      const matchPersonType = !personType || data.perType === personType;
      const matchEmployeeType =
        !employeeType || data.natureOfWork === employeeType;
      return (
        matchText &&
        matchClassManagerId &&
        matchPayStructure &&
        matchPersonType &&
        matchEmployeeType
      );
    },

    /**
     * 右侧单项删除
     * 选组织模式下：恢复其下级可选，再保证其他已选组织的下级仍禁用（避免误开放）
     */
    handleRemove(item) {
      const uniqueKey = this.getUniqueKey(item);
      this.selectedItems = this.selectedItems.filter(
        (i) => this.getUniqueKey(i) !== uniqueKey
      );
      this.$refs.tree.setChecked(uniqueKey, false);
      if (this.isOrgSelectMode) {
        const treeNode = this.findNodeById(this.treeData, uniqueKey);
        if (treeNode) this.enableDescendants(treeNode);
        // 重新对其他已选组织的下级禁用，避免互相覆盖
        this.selectedItems.forEach((selected) => {
          const selNode = this.findNodeById(
            this.treeData,
            this.getUniqueKey(selected)
          );
          if (selNode) this.disableDescendants(selNode);
        });
      }
      this.emitChange();
    },

    /**
     * 一键清空（保留 disabled 项），选组织模式下恢复所有节点可选
     * ===== 新增：支持右侧筛选后的智能清空 =====
     * - 有筛选关键词：只清空筛选结果
     * - 无筛选关键词：清空所有已选项
     * ===== 方案 2 =====
     * 是否走 loading 由「整树节点数」决定（shouldShowLoadingForTree），而非已选人数 ——
     * 清空的耗时来自 setCheckedKeys 遍历整树 + org 模式 enableAllNodes 递归，与已选人数无关
     * （筛选后已选很少也照样卡）。达阈值 → runWithLoading 且 doClear(true) 同步执行耗时操作。
     */
    handleClear() {
      // loading 期间忽略重复点击
      if (this.loading) return;

      // ===== 右侧存在任一筛选条件时，只清空筛选结果 =====
      if (this.hasRightFilter) {
        // 有筛选：只清空筛选后（filteredSelectedItems）的数据
        // 方案 B：用 Set 判断（原 Array.includes 为 O(M²)），树勾选批量取消
        const idsToRemove = this.filteredSelectedItems.map((item) =>
          this.getUniqueKey(item)
        );
        const removeIdSet = new Set(idsToRemove);
        this.selectedItems = this.selectedItems.filter(
          (item) => !removeIdSet.has(this.getUniqueKey(item))
        );
        // 取消树的勾选状态
        this.batchSetLeafChecked(idsToRemove, false);
        // 选组织模式：恢复被移除组织的下级可选
        if (this.selectType === "org") {
          idsToRemove.forEach((uniqueKey) => {
            const treeNode = this.findNodeById(this.treeData, uniqueKey);
            if (treeNode) this.enableDescendants(treeNode);
          });
          // 重新对其他已选组织的下级禁用
          this.selectedItems.forEach((selected) => {
            const selNode = this.findNodeById(
              this.treeData,
              this.getUniqueKey(selected)
            );
            if (selNode) this.disableDescendants(selNode);
          });
        }
        this.emitChange();
        return;
      }

      // ===== 原有逻辑：无筛选时清空全部 =====
      // ===== 修改（方案 2 - loading 判定按树规模 + 覆盖 setCheckedKeys）=====
      // 旧逻辑用「已选人数 < ASYNC_THRESHOLD」判断，但清空的耗时同样来自 setCheckedKeys
      // 遍历整树 + org 模式 enableAllNodes 递归，与已选人数无关（筛选后已选很少也照样卡）。
      // 改用整树节点数判定：达阈值 → 走 runWithLoading 且耗时操作同步在 fn 内执行。
      if (this.shouldShowLoadingForTree()) {
        this.runWithLoading(() => this.doClear(true));
      } else {
        this.doClear(false);
      }
    },

    /**
     * ===== 新增（性能优化）=====
     * 清空核心逻辑：保留 disabled 项，重置树勾选，org 模式恢复全部节点可选
     * 抽出来便于同步 / 异步两条路径复用
     *
     * ===== 性能优化（方案甲 - 清空提速，治理 O(M²)）=====
     * 上一版（方案 A）用「getCheckedNodes + 逐个 setChecked(false)」，已避开 setCheckedKeys
     * 的全树排序，但逐个 setChecked 仍会触发父节点 reInitChecked → getChildState 遍历兄弟，
     * 当已勾选数 M 很大（某大部门万人全选后清空）时退化为 O(M²)，仍卡。
     * 方案甲改为：用 tree.setCheckedAll(false) 一次性把全树 checked 置 false（纯 O(N) 遍历，
     * 无 reInitChecked 回溯、无 getChildState），再把少量 disabled 锁定项补勾回来
     * （edit-disabled 预填项不可取消，数量很少，逐个 setChecked 无 O(M²) 风险）。
     *
     * @param {boolean} syncTreeNow 是否当场同步执行树勾选重置 / enableAllNodes：
     *   - true（loading 路径）：同步执行，让 runWithLoading 计时包含整个耗时，遮罩稳定覆盖
     *   - false（快速路径）：延后 $nextTick，让右侧列表先清空渲染
     */
    doClear(syncTreeNow = false) {
      const disabledItems = this.selectedItems.filter((item) => item.disabled);
      this.selectedItems = disabledItems;
      // 真正重置树勾选 + org 恢复可选的逻辑，按 syncTreeNow 决定同步 / 延后
      const resetTree = () => {
        // 方案甲：一次性全清（O(N)，无回溯），彻底消除逐个 setChecked 的 O(M²)
        this.$refs.tree.setCheckedAll(false);
        // setCheckedAll 不区分 disabled，会把锁定项也清掉，故把锁定项补勾回来。
        // 方案 B：edit-disabled 大数据量预填时锁定项可达数千，批量处理避免 O(M²)
        this.batchSetLeafChecked(
          disabledItems.map((item) => this.getUniqueKey(item)),
          true
        );
        // org / personOrg：恢复组织可选（personOrg 下 enableAllNodes 会跳过人员，人员保持禁用）
        if (this.isOrgSelectMode) this.enableAllNodes(this.treeData);
      };
      if (syncTreeNow) {
        resetTree();
      } else {
        // 小数据量：延后到 $nextTick，先完成右侧列表清空渲染，树勾选静默重置
        this.$nextTick(resetTree);
      }
      this.emitChange();
    },

    /**
     * loading 遮罩 + 最小持续时间 helper（性能优化核心）
     *
     * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     * 完整时序图：
     * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     *   T0:    this.loading = true           // 标记 Vue 响应式 dirty
     *   T1:    this.$nextTick(...)           // 等 Vue 完成 patch，v-loading 指令把遮罩 DOM 插入容器
     *   T2:    setTimeout(..., 50)           // 切到下一个 task，让浏览器完整跑一次 rendering steps
     *                                        // （style/layout/paint/composite），遮罩真正画到屏幕上
     *   T3:    fn()                          // 此时遮罩已可见，开始执行同步耗时操作（用户能看到反馈）
     *   T4:    elapsed = T4 - T0
     *          if elapsed < minLoadingDuration:
     *            setTimeout(() => loading=false, remaining)
     *          else:
     *            loading = false 立即关闭
     * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
     *
     * 为什么不用 requestAnimationFrame？
     *   按 HTML5 标准，RAF 回调和该帧的 paint 在「同一帧」的连续步骤里：
     *     rendering steps: ... → step 11 (run RAF callbacks) → step 12 (paint)
     *   如果 fn() 在 RAF 里同步执行 300ms+，整帧的 paint 就被推迟，
     *   loading=true 这次状态变更根本来不及画到屏幕，紧接着 loading=false 又把它盖掉，
     *   最终用户看不到遮罩。
     *   实测控制台会看到 `[Violation] 'requestAnimationFrame' handler took 300ms` 警告。
     *   改用 setTimeout 让 fn 进入下一个 task 队列，两个 task 之间浏览器有完整的渲染窗口，遮罩就稳定出现了。
     *
     * 为什么需要 minLoadingDuration（最小持续时间）？
     *   1. 防止「耗时操作执行得很快」时遮罩闪一下就消失，让用户怀疑没点中
     *   2. 保证 loading 状态有一致的视觉反馈，提升体感平滑度
     *   默认 400ms 来自调用方 props.minLoadingDuration，可按场景微调
     *
     * @param {Function} fn 需要在 loading 遮罩下执行的同步耗时操作（如 doSelectAll / doClear）
     *   方案 2 起：fn 内会「同步」执行 setCheckedKeys（整树最慢操作），
     *   因此 elapsed 真正包含该耗时，loading 遮罩稳定覆盖整个卡顿过程，
     *   彻底解决「卡顿 3-5 秒但看不到 loading」的问题。
     */
    runWithLoading(fn) {
      this.loading = true;
      const start = Date.now();
      this.$nextTick(() => {
        // 给浏览器至少 50ms 的渲染窗口（≈3 帧），确保遮罩绘制完成后再开始耗时操作
        // 50ms 是经验值：太短可能某些浏览器/慢设备来不及绘制；太长用户感觉点击没响应
        setTimeout(() => {
          try {
            fn();
          } finally {
            // 计算实际耗时，不足 minLoadingDuration 就延迟关闭，保证用户能看到 loading
            const elapsed = Date.now() - start;
            const remaining = this.minLoadingDuration - elapsed;
            if (remaining > 0) {
              setTimeout(() => {
                this.loading = false;
              }, remaining);
            } else {
              this.loading = false;
            }
          }
        }, 50);
      });
    },

    /** 同步已选项 ID 到树勾选状态（参数为 node-key 体系的唯一键） */
    syncTreeCheckedKeys() {
      const keys = this.selectedItems.map((item) => this.getUniqueKey(item));
      this.$refs.tree.setCheckedKeys(keys);
    },

    /**
     * ===== 新增（方案 2）=====
     * 获取整树节点总数，用于判断全选/清空是否需要走 loading。
     * 复用 loadData 时构建的 _nodeMap（O(1) 读 size），未就绪时兜底取 0。
     * setCheckedKeys 的耗时与整树节点数正相关，故以此为 loading 判定依据。
     */
    getTreeNodeCount() {
      return this._nodeMap ? this._nodeMap.size : 0;
    },

    /**
     * ===== 新增（方案 2）=====
     * 是否应为「涉及 setCheckedKeys 的批量操作」显示 loading。
     * 判定依据是整树节点数（而非人数）：treeSizeThreshold > 0 且整树节点数 >= 阈值。
     */
    shouldShowLoadingForTree() {
      return (
        this.treeSizeThreshold > 0 &&
        this.getTreeNodeCount() >= this.treeSizeThreshold
      );
    },

    /** 获取当前筛选条件下可见的人员（用于一键全选） */
    getFilteredVisiblePersons() {
      // ===== 修改（性能优化 方案 1）=====
      // 优先用 loadData 缓存的 _allPersons，避免每次点全选都递归 treeData 拍平。
      // 用 Array.isArray 显式判断而非 `||`：空数组（org 模式或边界场景）也视为有效缓存，
      // 只有 null/undefined（未初始化）才走 flattenPersons 兜底，避免空数组触发无谓的重算。
      const allPersons = Array.isArray(this._allPersons)
        ? this._allPersons
        : this.flattenPersons(this.treeData);
      const keywords = this.parseKeywords(this.searchText);
      return allPersons.filter((p) => {
        // ===== 需求一：部门筛选叠加 =====
        // 存在部门筛选时，只保留落在命中部门可见子树内的人员（与左侧树显隐一致），
        // 避免「全选」选到被部门筛选隐藏的人员。
        if (
          this._visibleKeySet &&
          !this._visibleKeySet.has(this.getUniqueKey(p))
        )
          return false;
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
        // 新增：人员性质筛选逻辑（natureOfWork 缺失时，选中任一性质都不匹配）
        const matchEmployeeType =
          !this.selectedEmployeeType ||
          p.natureOfWork === this.selectedEmployeeType;
        return (
          matchText &&
          matchClassManagerId &&
          matchPayStructure &&
          matchPersonType &&
          matchEmployeeType
        );
      });
    },

    /**
     * 提取所有人员节点（拍平树）
     *
     * ===== 优化项 4：递归 → 迭代 =====
     * 原实现用 forEach + 递归调用，深嵌套时函数调用栈开销大、V8 优化效果差。
     * 现实现用 while + stack 改为迭代：
     *   - 不依赖调用栈，无栈溢出风险（极深的树也安全）
     *   - V8 JIT 对扁平循环优化更好
     *   - 3012 节点场景实测节省 10-20% 时间
     *
     * 算法：用 stack 模拟 DFS，从根节点开始 pop 一个处理一个，子节点追加到栈尾
     * 注意：为兼容原 API（带 result 参数），保留第二个参数允许外部传入累加数组
     *
     * @param {Array} nodes 树根数据
     * @param {Array} result 累加目标数组（可选，默认新建）
     * @returns {Array} 所有 type=='person' 的节点（保留原引用）
     */
    flattenPersons(nodes, result = []) {
      if (!nodes || !nodes.length) return result;
      // 用浅拷贝避免修改入参数组
      const stack = nodes.slice();
      while (stack.length) {
        const node = stack.pop();
        if (node.type === "person") result.push(node);
        // 子节点压栈（顺序对结果集合无影响，因为最终都会被遍历）
        if (node.children && node.children.length) {
          for (const child of node.children) stack.push(child);
        }
      }
      return result;
    },

    /** 获取所有下级组织 ID（不含人员，含 org/cus） */
    getAllDescendantOrgIds(node, result = []) {
      if (!node.children) return result;
      node.children.forEach((child) => {
        if (this.isOrgNode(child)) {
          result.push(child.id);
          this.getAllDescendantOrgIds(child, result);
        }
      });
      return result;
    },

    /**
     * ===== 新增（优化项 5）：合并 "收集下级 ID" 和 "禁用下级" 两次遍历 =====
     * 用一次树遍历同时完成两件事：
     *   1. 把所有 type='org' 的下级 ID 收集到 Set（供调用方做 filter / setChecked）
     *   2. 把这些下级节点的 disabled 字段置 true（禁用复选框）
     *
     * 返回 Set 而非 Array：调用方需要做大量 has() 查询（filter selectedItems），
     * Set.has 是 O(1)，Array.includes 是 O(m)，大数据量下差异明显
     *
     * @param {Object} node 当前勾选的 org 节点（含 children 引用）
     * @returns {Set<string>} 所有下级 org 的 ID 集合
     */
    collectAndDisableDescendantOrgs(node) {
      const ids = new Set();
      const walk = (n) => {
        if (!n.children) return;
        for (const child of n.children) {
          if (this.isOrgNode(child)) {
            ids.add(this.getUniqueKey(child));
            this.$set(child, "disabled", true);
            walk(child);
          }
        }
      };
      walk(node);
      return ids;
    },

    /** 禁用所有下级组织节点（org/cus，仅设 disabled，不收集 ID；handleRemove 等场景仍在用） */
    disableDescendants(node) {
      if (!node.children) return;
      node.children.forEach((child) => {
        if (this.isOrgNode(child)) {
          this.$set(child, "disabled", true);
          this.disableDescendants(child);
        }
      });
    },

    /** 恢复指定节点的下级组织（org/cus）可选状态 */
    enableDescendants(node) {
      if (!node.children) return;
      node.children.forEach((child) => {
        if (this.isOrgNode(child)) {
          this.$set(child, "disabled", false);
          this.enableDescendants(child);
        }
      });
    },

    /** 恢复整树所有节点可选（保留 edit-disabled 模式锁定的项） */
    enableAllNodes(nodes) {
      if (!nodes) return;
      nodes.forEach((node) => {
        // personOrg 模式人员节点须始终禁用，不在此恢复；org 模式无人员节点，此守卫无副作用
        if (
          node.type !== "person" &&
          node.disabled &&
          !this.disabledIdSet.has(this.getUniqueKey(node))
        ) {
          this.$set(node, "disabled", false);
        }
        if (node.children) this.enableAllNodes(node.children);
      });
    },

    /** 根据 ID 在树中查找原始节点（含 children 引用） */
    /**
     * ===== 新增（优化项 3）=====
     * 递归遍历整棵树，把每个节点的 id → 节点引用存进 _nodeMap
     * 只在 loadData 时调用一次，后续 findNodeById 直接 Map.get 命中
     *
     * 注意：Map 只持有节点引用，不复制节点内容，所以 disabled 字段的就地修改仍能正常工作
     */
    buildNodeMap(nodes) {
      if (!nodes) return;
      for (const node of nodes) {
        this._nodeMap.set(this.getUniqueKey(node), node);
        if (node.children) this.buildNodeMap(node.children);
      }
    },

    /**
     * 根据唯一键（superIdAndUserId）在树中查找原始节点（含 children 引用）
     *
     * ===== 优化项 3：O(n) 递归 → O(1) Map 查找 =====
     * loadData 时已构建 _nodeMap，绝大多数场景直接 Map.get 命中。
     * 仅在 _nodeMap 未就绪（极端边界）时回退到原递归实现，保证行为完全兼容。
     *
     * @param {Array} nodes 树根数据（兜底递归用）
     * @param {string} uniqueKey 目标节点唯一键
     * @returns {Object|null} 找到的节点引用，未找到返回 null
     */
    findNodeById(nodes, uniqueKey) {
      // 优先走 Map 查找（O(1) 命中）
      if (this._nodeMap && this._nodeMap.has(uniqueKey)) {
        return this._nodeMap.get(uniqueKey);
      }
      // 兜底：原 O(n) 递归遍历（_nodeMap 未就绪或被外部清掉时）
      return this._findNodeByIdRecursive(nodes, uniqueKey);
    },

    /**
     * ===== 新增（优化项 3 - 兜底）：原递归实现作为 Map 未就绪时的 fallback =====
     * 内部递归调用自己（而非 findNodeById），避免每层都重复一次 Map 查找。
     */
    _findNodeByIdRecursive(nodes, uniqueKey) {
      if (!nodes) return null;
      for (const node of nodes) {
        if (this.getUniqueKey(node) === uniqueKey) return node;
        if (node.children) {
          const found = this._findNodeByIdRecursive(node.children, uniqueKey);
          if (found) return found;
        }
      }
      return null;
    },

    /**
     * ===== 新增（优化项 2 - 虚拟滚动）=====
     * 测量右侧已选列表容器的可视尺寸，写入 viewportHeight / containerWidth。
     * clientHeight/clientWidth 不含滚动条、含 padding，正好作为虚拟滚动的视口基准。
     *
     * 调用时机：
     *   1. mounted 后（嵌入式模式容器已就绪）
     *   2. initPanel 末尾 $nextTick（Dialog 打开时容器才有真实尺寸）
     *   3. useVirtualScroll 由 false→true 时（首次切到虚拟滚动 DOM 结构）
     *   4. window resize 时（容器宽高变化需重算每行卡片数）
     */
    measureViewport() {
      const el = this.$refs.selectedList;
      if (!el) return;
      this.viewportHeight = el.clientHeight;
      this.containerWidth = el.clientWidth;
    },

    /**
     * ===== 新增（优化项 2 - 虚拟滚动）=====
     * 已选列表滚动事件：更新 scrollTop，驱动 visibleRowStart/End 重算切片。
     * 仅虚拟滚动模式下有实际意义（普通模式列表无需切片，scrollTop 不参与计算）。
     */
    onScroll(e) {
      this.scrollTop = e.target.scrollTop;
    },

    /** 抛出 change 事件给父组件（父组件据此清除 validateError、转发给外部调用方） */
    emitChange() {
      this.$emit("change", this.selectedItems);
    },
  },
};
</script>

<style lang="less" scoped>
.select-tree-panel {
  display: flex;
  height: 420px;
}
.panel-left {
  flex: 1;
  border: 1px solid #e5e8ed;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.panel-middle {
  width: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 18px;
}
.panel-right {
  flex: 1;
  border: 1px solid #e5e8ed;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.panel-header {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 12px;
  background: #f7f9fb;
  font-size: 13px;
  color: #444956;
  .panel-title {
    font-weight: 500;
  }
  .panel-count {
    margin-left: 8px;
    color: #999;
    em {
      color: #e9132b;
      font-style: normal;
    }
  }
  .btn-clear {
    margin-left: auto;
    color: #e9132b;
  }
  .btn-select-all {
    margin-left: auto;
    color: #e9132b;
  }
}
.filter-area {
  padding: 8px 10px;
  // 三列等分容器：搜索框 / 排班状态 / 计薪方式 共占一行
  // 计薪方式由 showPayStructure 控制显隐，隐藏后剩余两项自动等分宽度
  .filter-row {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .filter-cell {
    flex: 1;
    // 防止 el-input/el-select 自身默认 min-width 撑破等分
    min-width: 0;
  }
}
// ===== 右侧筛选区样式：姓名工号 / 排班 / 计薪 三列等分（与左侧 filter-area 一致） =====
.right-filter-area {
  padding: 8px 10px;
  border-bottom: 1px solid #ebeef5;
  // 三列等分容器；计薪方式由 showPayStructure 控制显隐，隐藏后剩余两项自动等分宽度
  .filter-row {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .filter-cell {
    flex: 1;
    // 防止 el-input/el-select 自身默认 min-width 撑破等分
    min-width: 0;
  }
}
.tree-wrap {
  flex: 1;
  overflow-y: auto;
  padding: 0 4px;
  // ===== 需求一：命中部门整名高亮 =====
  // 节点 label 由 scoped slot 在 vue-easy-tree 子组件内渲染，用 ::v-deep 穿透 scoped 作用域。
  // 自定义 label 取代了库默认 .el-tree-node__label，需自行补齐超长省略，避免长部门名撑破行。
  // label 处于 .el-tree-node__content 这个 flex 容器内，作为 flex item 需 min-width:0 才能收缩触发省略号。
  ::v-deep .st-node-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
  }
  ::v-deep .st-hl {
    color: #e9132b;
    font-weight: 600;
  }
}
.selected-list {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 8px;
  // 虚拟滚动模式：容器退化为普通块级滚动容器，
  // 由内部 placeholder 撑高、slice 层负责卡片 flex 排版
  &.is-virtual {
    display: block;
    position: relative;
  }
}
// 占位层：用真实总高撑出滚动条（height 由 totalHeight 计算），
// relative 让内部 absolute 的 slice 以它为定位基准
.virtual-placeholder {
  position: relative;
  width: 100%;
}
// 切片层：只渲染可见行的卡片，translateY 把它定位到正确的滚动位置。
// 自身用 flex + wrap + gap 复刻普通模式的卡片排版，行高与 totalHeight 的 40px 保持一致
.virtual-slice {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 8px;
}
.selected-item {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 8px 0 4px;
  background: #f4f6f8;
  border-radius: 6px;
  font-size: 13px;
  .avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: rgba(98, 54, 255, 0.3);
    color: #fff;
    font-size: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 6px;
  }
  .item-name {
    margin-right: 6px;
  }
  .el-icon-close {
    cursor: pointer;
    color: #e9132b;
    font-size: 14px;
  }
}
</style>
