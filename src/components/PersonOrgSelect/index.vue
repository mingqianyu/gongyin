<template>
  <!--
    PersonOrgSelect 人员/部门混选业务组件
    职责：
    1. 弹窗内顶部提供「选择类型」单选：选择人员 / 选择部门
    2. 下方内嵌 SelectTreePanel（use-dialog=false），根据类型切换 person / org 模式
    3. 分别缓存两种模式的已选（personSelected / orgSelected），切换时互不丢失
    4. 点击「确定」合并部门 + 人员数组一次性 emit confirm
    5. 编辑模式：传入合并数组，按 type 拆分为人员/部门两组分别复现

    实现要点：
    - SelectTreePanel 用 :key="selectType + '-' + openKey" 重建：
      · 切换类型时 selectType 变化 → 重建，完成模式切换 + 预填；
      · 每次打开弹窗时 openKey 自增 → 重建，强制重新 mounted → 重新调用 fetch-api。
    - 切换类型 / 确定前，先从面板 getSelected() 取回当前模式选择，写回对应缓存。
  -->
  <el-dialog
    :visible="visible"
    :title="title"
    :width="dialogWidth"
    :close-on-click-modal="false"
    :destroy-on-close="true"
    append-to-body
    width="90%"
    @close="handleCancel"
  >
    <el-form label-width="88px">
      <!-- 第一项：选择类型（左右分栏 Tab：选中项红字 + 底部红线） -->
      <div class="type-tabs">
        <div
          class="type-tab"
          :class="{ 'is-active': selectType === 'person' }"
          @click="handleTypeChange('person')"
        >
          人员
        </div>
        <div
          class="type-tab"
          :class="{ 'is-active': selectType === 'personOrg' }"
          @click="handleTypeChange('personOrg')"
        >
          部门
        </div>
      </div>

      <!-- 内嵌选择面板：selectType 切换或 openKey 自增时整体重建 -->
      <el-form-item label-width="0">
        <SelectTreePanel
          ref="panel"
          :key="selectType + '-' + openKey"
          :use-dialog="false"
          :select-type="selectType"
          edit-mode="edit"
          :initial-data="currentInitialData"
          :filter-layout="panelFilterLayout"
          :fetch-api="fetchApi"
          :max-count="maxCount"
          @change="handlePanelChange"
        />
      </el-form-item>
    </el-form>

    <div slot="footer">
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="primary" @click="handleConfirm">确定</el-button>
    </div>
  </el-dialog>
</template>

<script>
import SelectTreePanel from "@/components/SelectTreePanel/index.vue";

export default {
  name: "PersonOrgSelect",
  components: { SelectTreePanel },
  props: {
    // 弹窗显隐（支持 .sync）
    visible: { type: Boolean, default: false },
    // 弹窗标题
    title: { type: String, default: "选择人员/部门" },
    // 弹窗宽度
    dialogWidth: { type: String, default: "860px" },
    // 编辑预填数据：部门 + 人员合并数组（格式同 confirm 返回值，按 item.type 区分）
    initialData: { type: Array, default: () => [] },
    // 数据源函数，透传给 SelectTreePanel；为空时其内部使用默认接口
    fetchApi: { type: Function, default: null },
    // 最大可选数量，0 不限制（透传给 SelectTreePanel）
    maxCount: { type: Number, default: 0 },
    // 人员模式左侧筛选项布局（为空时用内置默认）
    personFilterLayout: { type: String, default: '' },
    // 部门模式左侧筛选项布局（为空时用内置默认）
    orgFilterLayout: { type: String, default: '' },
  },
  data() {
    return {
      // 当前选择类型：'person' 选人员（默认） | 'personOrg' 选部门(展示禁用人员+按人员筛选)
      selectType: "person",
      // 递增 key：每次打开弹窗自增，拼进面板 key 强制重建以重新调用 fetch-api
      openKey: 0,
      // 已选部门缓存（type 为 'org'）
      orgSelected: [],
      // 已选人员缓存
      personSelected: [],
    };
  },
  computed: {
    // 当前模式对应的预填数据，供内嵌面板复现已勾选项
    currentInitialData() {
      return this.selectType === "person"
        ? this.personSelected
        : this.orgSelected;
    },
    // 左侧筛选项布局：优先使用外部传入的 prop，未传时使用内置默认
    panelFilterLayout() {
      if (this.selectType === 'personOrg') {
        return this.orgFilterLayout || 'orgName, name, personType, employeeType'
      }
      return this.personFilterLayout || 'orgName, name, personType, classManagerId, payStructure'
    },
  },
  watch: {
    visible(val) {
      // 打开弹窗时按 initialData 初始化两组缓存，并自增 openKey 强制面板重建（重新拉取数据）
      if (val) {
        this.initFromData();
        this.openKey++;
      }
    },
  },
  methods: {
    /**
     * 根据传入的合并数组拆分为部门 / 人员两组，默认展示「人员」
     */
    initFromData() {
      const data = Array.isArray(this.initialData) ? this.initialData : [];
      this.orgSelected = data.filter((item) => item.type === "org");
      this.personSelected = data.filter((item) => item.type === "person");
      this.selectType = "person";
    },

    /**
     * 缓存当前模式的选择（切换类型 / 确定前调用），避免切换丢失
     */
    cacheCurrentSelection() {
      const current = this.$refs.panel ? this.$refs.panel.getSelected() : [];
      if (this.selectType === "person") {
        this.personSelected = current;
      } else {
        this.orgSelected = current;
      }
    },

    /**
     * 切换选择类型：先缓存离开模式的选择，再切换（触发面板重建 + 预填）
     */
    handleTypeChange(newType) {
      if (newType === this.selectType) return;
      this.cacheCurrentSelection();
      this.selectType = newType;
    },

    /** 面板内选择实时变化，转发 change（合并两组当前状态） */
    handlePanelChange(items) {
      const current = items || [];
      const other =
        this.selectType === "person" ? this.orgSelected : this.personSelected;
      this.$emit("change", [...current, ...other]);
    },

    /** 确定：缓存当前模式选择后合并部门 + 人员一次性返回 */
    handleConfirm() {
      this.cacheCurrentSelection();
      const merged = [...this.orgSelected, ...this.personSelected];
      this.$emit("confirm", merged);
      this.$emit("update:visible", false);
    },

    handleCancel() {
      this.$emit("cancel");
      this.$emit("update:visible", false);
    },
  },
};
</script>

<style lang="less" scoped>
/* 选择类型：左右分栏 Tab，选中项红字 + 底部红线 */
.type-tabs {
  display: flex;
  border-bottom: 1px solid #ebeef5;
  margin-bottom: 16px;
}
.type-tab {
  flex: 1;
  text-align: center;
  line-height: 40px;
  cursor: pointer;
  font-size: 15px;
  color: #606266;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px; /* 让 2px 红线压住底部 1px 灰线 */
  transition: color 0.2s;
}
.type-tab.is-active {
  color: #e9132b;
  border-bottom-color: #e9132b;
  font-weight: 500;
}
</style>
