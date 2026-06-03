<template>
  <!--
    通用穿梭框内容主体（左右两栏 + 中间分隔）
    - 同时承载 Dialog 模式和嵌入式模式的 panel 内容
    - 父组件 index.vue 通过 ref 调用 initPanel/getSelected/reset
    - selectedItems 变化通过 @change 抛给父组件
  -->
  <div class="select-tree-panel" v-loading="loading">
    <!-- ===== 左侧：筛选 + 树 ===== -->
    <div class="panel-left">
      <div class="panel-header">
        <span class="panel-title">{{ leftTitle }}</span>
        <span v-if="selectType === 'person'" class="panel-count">
          共 <em>{{ totalPersonCount }}</em> 名人员
        </span>
        <el-button
          v-if="selectType === 'person'"
          type="text"
          size="small"
          class="btn-select-all"
          @click="handleSelectAll"
          >全选</el-button
        >
      </div>

      <!--
        选人员模式：搜索 + 两个筛选下拉
        布局：三项在同一行用 flex 等分（flex:1）；
             计薪方式由 showPayStructure 控制显隐，隐藏后剩余两项自动等分整行宽度。
      -->
      <div v-if="selectType === 'person'" class="filter-area">
        <div class="filter-row">
          <el-input
            v-model="searchText"
            prefix-icon="el-icon-search"
            placeholder="请输入人员名称,工号搜索"
            clearable
            size="small"
            class="filter-cell filter-input"
            @input="debouncedPersonSearch"
            @clear="runPersonSearch"
          />
          <el-select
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
          <el-select
            v-if="showPayStructure"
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
          @clear="runOrgSearch"
        />
      </div>

      <div class="tree-wrap">
        <vue-easy-tree
          ref="tree"
          :data="treeData"
          show-checkbox
          node-key="id"
          :check-strictly="selectType === 'org'"
          :default-expanded-keys="expandedKeys"
          :props="treeProps"
          :filter-node-method="filterNode"
          :virtual-scroll="true"
          height="280px"
          @check="handleCheck"
        />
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
          已选 <em>{{ selectedItems.length }}</em>
          {{ selectType === "person" ? "个人员" : "个组织" }}
        </span>
        <el-button
          type="text"
          size="small"
          class="btn-clear"
          @click="handleClear"
        >
          <i class="el-icon-delete" /> 清空
        </el-button>
      </div>
      <div class="selected-list">
        <template v-for="item in selectedItems">
          <div :key="item.id" class="selected-item">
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
// 一键全选人数上限（业务约定）
const SELECT_ALL_LIMIT = 1000;
// ===== 新增：loading 最小持续时间（毫秒）=====
// 即使耗时操作执行得很快，也至少显示这么久的遮罩，确保用户能看到反馈
// 避免「闪一下就消失」或「根本来不及绘制」的问题
const MIN_LOADING_DURATION = 400;

export default {
  name: "PanelBody",
  components: { VueEasyTree },
  props: {
    // 选择模式：'person' 选人员 | 'org' 选组织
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
  },
  data() {
    return {
      loading: false, // 数据加载中
      treeData: [], // 当前用于渲染的树数据
      // org 模式：已 stripPersons 处理，节点引用与渲染一致（修复历史的 disabled 不同步 bug）
      selectedItems: [], // 已选项（数组元素含 disabled 字段）
      searchText: "", // 搜索关键词（input v-model）
      filterClassManagerId: "", // 排班状态筛选：'1'=已排班，'0'=未排班，''=全部
      filterPayStructure: "", // 计薪方式筛选：'60010001'=时薪，'60010002'=月薪
      expandedKeys: [], // 默认展开的节点 ID
      disabledIdSet: new Set(), // 禁用项 ID 集合（仅 edit-disabled 模式有值）
      totalPersonCount: 0, // 人员总数（loadData 后计算一次缓存）
    };
  },
  computed: {
    leftTitle() {
      return this.selectType === "person" ? "待选择人员列表" : "待选择组织列表";
    },
    rightTitle() {
      return this.selectType === "person" ? "已选择人员列表" : "已选择组织列表";
    },
    treeProps() {
      return { children: "children", label: "name", disabled: "disabled" };
    },
  },
  created() {
    // 创建防抖搜索（300ms）。
    // 必须在 created 阶段绑定（this 已可用），而不是放到 data —— 否则每个实例共享同一引用。
    this.debouncedPersonSearch = debounce(this.runPersonSearch, 300);
    this.debouncedOrgSearch = debounce(this.runOrgSearch, 300);
  },
  beforeDestroy() {
    // 防抖函数需要 cancel，避免组件销毁后仍触发 filter
    if (this.debouncedPersonSearch) this.debouncedPersonSearch.cancel();
    if (this.debouncedOrgSearch) this.debouncedOrgSearch.cancel();
  },
  methods: {
    /**
     * 初始化面板（弹窗每次打开 / 嵌入式挂载时由父组件调用）
     * 重置所有交互状态，并触发数据加载
     */
    initPanel() {
      this.selectedItems = [];
      this.searchText = "";
      this.filterClassManagerId = "";
      this.filterPayStructure = "";
      const disabled = this.editMode === "edit-disabled";
      this.disabledIdSet = disabled
        ? new Set(this.initialData.map((item) => item.id))
        : new Set();
      this.loadData();
    },

    /** 对外暴露：获取当前已选项（父组件 handleConfirm 时调用） */
    getSelected() {
      return this.selectedItems;
    },

    /**
     * 对外暴露：清空面板所有交互状态（已选项 / 搜索关键词 / 筛选下拉 / 树勾选）
     * 用于 Dialog 关闭时调用，确保下次打开是干净状态
     */
    reset() {
      this.selectedItems = [];
      this.searchText = "";
      this.filterClassManagerId = "";
      this.filterPayStructure = "";
      if (this.$refs.tree) this.$refs.tree.setCheckedKeys([]);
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
        if (this.selectType === "org") {
          // 就地剔除人员节点，使 treeData 与渲染节点引用一致
          data = this.stripPersons(data);
        }
        this.treeData = data;
        this.expandedKeys = this.getDefaultExpandedKeys(this.treeData);
        // ===== 新增（性能优化 方案 1）=====
        // 把全部人员节点缓存到非响应式属性 _allPersons，避免后续每次全选 / 计数都重新递归 treeData。
        // 用 _ 前缀的普通属性挂在实例上，不进 Vue 响应式追踪，节省大数组的 defineProperty 开销。
        // person 模式才需要；org 模式 treeData 已被 stripPersons 去掉人员节点，缓存空数组即可。
        this._allPersons =
          this.selectType === "person" ? this.flattenPersons(this.treeData) : [];
        this.totalPersonCount = this._allPersons.length;
        if (this.initialData.length > 0 && this.editMode !== "add") {
          this.initPreselectedItems();
        }
      } finally {
        this.loading = false;
      }
    },

    /**
     * org 模式专用：递归剔除 person 节点，只保留 org 节点
     * 注意：会修改传入的节点对象（children 被替换），但只在 loadData 中调用一次，且原数据已是 fetcher 返回的新对象，不会污染上游
     */
    stripPersons(nodes) {
      if (!nodes) return [];
      return nodes
        .filter((n) => n.type === "org")
        .map((n) => {
          if (n.children) n.children = this.stripPersons(n.children);
          return n;
        });
    },

    /** 默认展开根节点和第一级子组织 */
    getDefaultExpandedKeys(data) {
      const keys = [];
      if (data[0]) {
        keys.push(data[0].id);
        if (data[0].children) {
          data[0].children.forEach((child) => {
            if (child.type === "org") keys.push(child.id);
          });
        }
      }
      return keys;
    },

    /**
     * 初始化预填项（编辑模式）
     * - edit 模式：预填到右侧，可自由删除
     * - edit-disabled 模式：预填且左侧节点禁用，右侧不可删除
     *
     * 必须 $nextTick：tree 渲染未完成时 setCheckedKeys 会无效（vue-easy-tree 内部节点 map 还没建好）
     */
    initPreselectedItems() {
      const disabled = this.editMode === "edit-disabled";
      const storeData = this.initialData.map((item) => ({ ...item, disabled }));
      this.selectedItems = storeData;
      this.$nextTick(() => {
        const ids = storeData.map((item) => item.id);
        this.$refs.tree.setCheckedKeys(ids);
        if (disabled) {
          this.markDisabledNodes(this.treeData, this.disabledIdSet);
        }
      });
      this.emitChange();
    },

    /**
     * 递归标记 idSet 中的节点为 disabled
     * 用 $set 是因为节点原始对象可能没有 disabled 字段，Vue 2 不会自动追踪新属性
     */
    markDisabledNodes(nodes, idSet) {
      nodes.forEach((node) => {
        if (idSet.has(node.id)) this.$set(node, "disabled", true);
        if (node.children) this.markDisabledNodes(node.children, idSet);
      });
    },

    /** 树勾选事件入口，按 selectType 分发到对应处理函数 */
    handleCheck(node, checkedInfo) {
      if (this.selectType === "org") {
        this.handleOrgCheck(node, checkedInfo);
      } else {
        this.handlePersonCheck(node, checkedInfo);
      }
      this.emitChange();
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
      const isChecked = checkedInfo.checkedKeys.includes(node.id);
      const originalNode = this.findNodeById(this.treeData, node.id) || node;
      if (!isChecked) {
        this.selectedItems = this.selectedItems.filter(
          (item) => item.id !== node.id
        );
        this.enableDescendants(originalNode);
        return;
      }
      const descendantIds = this.getAllDescendantOrgIds(originalNode);
      this.selectedItems = this.selectedItems.filter(
        (item) => !descendantIds.includes(item.id)
      );
      descendantIds.forEach((id) => this.$refs.tree.setChecked(id, false));
      const { children, ...orgData } = node;
      this.selectedItems.push({ ...orgData, disabled: false });
      this.disableDescendants(originalNode);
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
     */
    handlePersonCheck(node, checkedInfo) {
      const checkedNodes = this.$refs.tree.getCheckedNodes();
      const personNodes = checkedNodes.filter((n) => n.type === "person");
      const disabledItems = this.selectedItems.filter((item) => item.disabled);
      const disabledIds = new Set(disabledItems.map((item) => item.id));
      const newItems = personNodes
        .filter((n) => !disabledIds.has(n.id))
        .map((n) => ({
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
        }));
      this.selectedItems = [...disabledItems, ...newItems];
    },

    /**
     * 一键全选当前筛选后可见的人员（上限 SELECT_ALL_LIMIT 人）
     * ===== 新增（性能优化）=====
     * 数据量 >= ASYNC_THRESHOLD 时改用 requestAnimationFrame 异步执行，
     * 让浏览器先渲染 loading 遮罩再做耗时操作，避免界面卡顿无反馈
     */
    handleSelectAll() {
      // loading 期间忽略重复点击
      if (this.loading) return;
      const visiblePersons = this.getFilteredVisiblePersons();
      // 上限校验先做，不进 loading 路径
      if (visiblePersons.length > SELECT_ALL_LIMIT) {
        this.$message.error(
          `一键全选人数支持上限为${SELECT_ALL_LIMIT}人，请重新选择`
        );
        return;
      }
      // ===== 新增：小数据量同步执行，避免 loading 闪烁 =====
      if (visiblePersons.length < ASYNC_THRESHOLD) {
        this.doSelectAll(visiblePersons);
        return;
      }
      // ===== 新增：大数据量走 runWithLoading，确保遮罩可见 + 最小显示 MIN_LOADING_DURATION =====
      this.runWithLoading(() => this.doSelectAll(visiblePersons));
    },

    /**
     * ===== 新增（性能优化）=====
     * 全选核心逻辑：把 visiblePersons 加入 selectedItems 并同步树勾选
     * 抽出来便于同步 / 异步两条路径复用
     */
    doSelectAll(visiblePersons) {
      // 缓存 Set 到局部变量，避免循环中重复构造
      const existingIdSet = new Set(this.selectedItems.map((item) => item.id));
      // ===== 修改（性能优化 方案 2）=====
      // 原实现：visiblePersons.forEach → 多次 push 进 this.selectedItems
      //         每次 push 都触发 Vue 的响应式通知 + 右侧列表 watcher 重跑，
      //         3012 节点 + 139 次 push 在低端设备上能堆出秒级卡顿。
      // 现在：先在局部变量里把新增项拼好，最后一次性赋值给 selectedItems，
      //       Vue 只 diff 一次、右侧列表只渲染一次。
      const additions = [];
      visiblePersons.forEach((person) => {
        if (!existingIdSet.has(person.id)) {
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
          existingIdSet.add(person.id);
        }
      });
      this.selectedItems = [...this.selectedItems, ...additions];
      // ===== 修改（性能优化 方案 3）=====
      // setCheckedKeys 在 3012 节点上是最慢的同步操作（O(n) 遍历整棵树更新勾选状态），
      // 延迟到 $nextTick 执行：先让右侧列表 + loading 遮罩完成当前帧渲染，
      // 树勾选在下一 tick 静默更新，用户感知"瞬间完成"。
      this.$nextTick(() => this.syncTreeCheckedKeys());
      this.emitChange();
    },

    /**
     * 选人员模式搜索：解析关键词 → 校验上限 → 触发 tree.filter
     * 关键词超过 50 时不调用 filter（避免大量误匹配），但保留用户输入文字便于其修正
     */
    runPersonSearch() {
      const keywords = this.parseKeywords(this.searchText);
      if (keywords.length > 50) {
        this.$message.warning("批量搜索上限为50人，请减少搜索条件");
        return;
      }
      this.$refs.tree.filter({
        text: this.searchText,
        classManagerId: this.filterClassManagerId,
        payStructure: this.filterPayStructure,
      });
    },

    /** 选组织模式搜索 */
    runOrgSearch() {
      this.$refs.tree.filter(this.searchText);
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
     * 树节点过滤函数（vue-easy-tree filter-node-method）
     * 选组织模式：仅按名称过滤
     * 选人员模式：组织节点保留，人员节点按 关键词/排班/计薪 综合匹配
     *
     * classManagerId 业务约定：有值=已排班（不论值是什么），null/空=未排班
     * 这里 filterClassManagerId='1' 时检查 !!data.classManagerId，'0' 时检查 !data.classManagerId
     */
    filterNode(value, data) {
      if (this.selectType === "org") {
        if (!value) return true;
        return data.type === "org" && data.name.indexOf(value) !== -1;
      }
      const { text, classManagerId, payStructure } = value || {};
      if (!text && !classManagerId && !payStructure) return true;
      // 组织节点始终保留（作为人员节点的容器）
      if (data.type === "org") return true;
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
      return matchText && matchClassManagerId && matchPayStructure;
    },

    /**
     * 右侧单项删除
     * 选组织模式下：恢复其下级可选，再保证其他已选组织的下级仍禁用（避免误开放）
     */
    handleRemove(item) {
      this.selectedItems = this.selectedItems.filter((i) => i.id !== item.id);
      this.$refs.tree.setChecked(item.id, false);
      if (this.selectType === "org") {
        const treeNode = this.findNodeById(this.treeData, item.id);
        if (treeNode) this.enableDescendants(treeNode);
        // 重新对其他已选组织的下级禁用，避免互相覆盖
        this.selectedItems.forEach((selected) => {
          const selNode = this.findNodeById(this.treeData, selected.id);
          if (selNode) this.disableDescendants(selNode);
        });
      }
      this.emitChange();
    },

    /**
     * 一键清空（保留 disabled 项），选组织模式下恢复所有节点可选
     * ===== 新增（性能优化）=====
     * 已选项 >= ASYNC_THRESHOLD 时改用 requestAnimationFrame 异步执行，
     * 先渲染 loading 遮罩再做耗时操作（setCheckedKeys + enableAllNodes 递归较慢）
     */
    handleClear() {
      // loading 期间忽略重复点击
      if (this.loading) return;
      // ===== 新增：小数据量同步执行，避免 loading 闪烁 =====
      if (this.selectedItems.length < ASYNC_THRESHOLD) {
        this.doClear();
        return;
      }
      // ===== 新增：大数据量走 runWithLoading，确保遮罩可见 + 最小显示 MIN_LOADING_DURATION =====
      this.runWithLoading(() => this.doClear());
    },

    /**
     * ===== 新增（性能优化）=====
     * 清空核心逻辑：保留 disabled 项，重置树勾选，org 模式恢复全部节点可选
     * 抽出来便于同步 / 异步两条路径复用
     */
    doClear() {
      const disabledItems = this.selectedItems.filter((item) => item.disabled);
      this.selectedItems = disabledItems;
      const keys = disabledItems.map((item) => item.id);
      // ===== 修改（性能优化 方案 3）=====
      // setCheckedKeys 在大数据量下是同步耗时点，延迟到 $nextTick：
      // 先完成右侧列表清空 + loading 遮罩渲染，树勾选在下一 tick 静默重置。
      // enableAllNodes（org 模式）涉及大量 $set，同样放到 nextTick 让本帧先渲染。
      this.$nextTick(() => {
        this.$refs.tree.setCheckedKeys(keys);
        if (this.selectType === "org") this.enableAllNodes(this.treeData);
      });
      this.emitChange();
    },

    /**
     * ===== 新增（性能优化）=====
     * loading 遮罩 + 最小持续时间 helper
     *
     * 关键修复：原方案用 requestAnimationFrame，但 RAF 回调与该帧的 paint 在同一帧的连续步骤中，
     *           fn() 在 RAF 里同步执行 300ms 会阻塞该帧的 paint，导致 loading 遮罩从未被实际绘制。
     *           改用 setTimeout，回调进入下一个 task 队列，两个 task 之间浏览器会完成完整的渲染流程
     *           （style → layout → paint → composite），遮罩才能真正画到屏幕上。
     *
     * 时序：
     * 1. this.loading = true            // 标记 Vue 响应式 dirty
     * 2. this.$nextTick                 // 等 Vue patch 完成，v-loading 指令插入遮罩 DOM
     * 3. setTimeout(fn, 50)             // 切到下一个 task，期间浏览器完整渲染一次（遮罩可见）
     * 4. fn()                           // 执行耗时操作（此时遮罩已在屏幕上）
     * 5. 不足 MIN_LOADING_DURATION 就延迟关闭
     *
     * @param {Function} fn 需要在 loading 遮罩下执行的同步耗时操作
     */
    runWithLoading(fn) {
      this.loading = true;
      const start = Date.now();
      this.$nextTick(() => {
        // 给浏览器至少 50ms 的渲染窗口，确保遮罩绘制完成后再开始耗时操作
        setTimeout(() => {
          try {
            fn();
          } finally {
            const elapsed = Date.now() - start;
            const remaining = MIN_LOADING_DURATION - elapsed;
            if (remaining > 0) {
              setTimeout(() => {
                this.loading = false;
              }, remaining);
            } else {
              this.loading = false;
            }
          }
        }, 500);
      });
    },

    /** 同步已选项 ID 到树勾选状态 */
    syncTreeCheckedKeys() {
      const ids = this.selectedItems.map((item) => item.id);
      this.$refs.tree.setCheckedKeys(ids);
    },

    /** 获取当前筛选条件下可见的人员（用于一键全选） */
    getFilteredVisiblePersons() {
      // ===== 修改（性能优化 方案 1）=====
      // 优先用 loadData 缓存的 _allPersons，避免每次点全选都递归 treeData 拍平
      // 兜底分支保留：极少数极端场景（缓存未就绪/被外部清掉）走原递归，行为完全兼容
      const allPersons = this._allPersons || this.flattenPersons(this.treeData);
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
        return matchText && matchClassManagerId && matchPayStructure;
      });
    },

    /** 递归提取所有人员节点 */
    flattenPersons(nodes, result = []) {
      if (!nodes) return result;
      nodes.forEach((node) => {
        if (node.type === "person") result.push(node);
        if (node.children) this.flattenPersons(node.children, result);
      });
      return result;
    },

    /** 获取所有下级组织 ID（不含人员） */
    getAllDescendantOrgIds(node, result = []) {
      if (!node.children) return result;
      node.children.forEach((child) => {
        if (child.type === "org") {
          result.push(child.id);
          this.getAllDescendantOrgIds(child, result);
        }
      });
      return result;
    },

    /** 禁用所有下级组织节点 */
    disableDescendants(node) {
      if (!node.children) return;
      node.children.forEach((child) => {
        if (child.type === "org") {
          this.$set(child, "disabled", true);
          this.disableDescendants(child);
        }
      });
    },

    /** 恢复指定节点的下级组织可选状态 */
    enableDescendants(node) {
      if (!node.children) return;
      node.children.forEach((child) => {
        if (child.type === "org") {
          this.$set(child, "disabled", false);
          this.enableDescendants(child);
        }
      });
    },

    /** 恢复整树所有节点可选（保留 edit-disabled 模式锁定的项） */
    enableAllNodes(nodes) {
      if (!nodes) return;
      nodes.forEach((node) => {
        if (node.disabled && !this.disabledIdSet.has(node.id)) {
          this.$set(node, "disabled", false);
        }
        if (node.children) this.enableAllNodes(node.children);
      });
    },

    /** 根据 ID 在树中查找原始节点（含 children 引用） */
    findNodeById(nodes, id) {
      if (!nodes) return null;
      for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
          const found = this.findNodeById(node.children, id);
          if (found) return found;
        }
      }
      return null;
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
.tree-wrap {
  flex: 1;
  overflow-y: auto;
  padding: 0 4px;
}
.selected-list {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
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
