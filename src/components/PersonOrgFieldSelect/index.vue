<template>
  <!--
    PersonOrgFieldSelect 人员/部门/字段三选组件
    职责：
    1. 三 Tab：直接选择人员 / 按部门选择人员 / 按字段选择人员
    2. Tab1/Tab2 内嵌 SelectTreePanel（use-dialog=false），v-show 保持 DOM 切换不重请求
    3. Tab3 字段行：左选字段名 + 右多选字段值，动态增删行
    4. 底部统计：已选 X个部门 X个人员 X个字段
    5. confirm 输出 { persons, orgs, fields }
  -->
  <el-dialog
    :visible="visible"
    :title="title"
    width="80%"
    :close-on-click-modal="false"
    append-to-body
    @close="handleCancel"
  >
    <!-- 顶部说明条 -->
    <div class="tip-bar">
      <i class="el-icon-warning tip-icon" />
      <span class="tip-text">
        <b>选择说明：</b>
        <b>直接选择人员</b>时，仅按当前员工进行算薪，不受部门规则影响；
        <b>按部门选择人员</b>时，默认包含所选部门的全部员工；
        <b>按字段选择人员</b>时，该类型新增员工，自动将员工纳入薪酬组。
      </span>
    </div>

    <!-- 三 Tab 栏 -->
    <div class="type-tabs">
      <div
        class="type-tab"
        :class="{ 'is-active': activeTab === 'person' }"
        @click="switchTab('person')"
      >
        直接选择人员
      </div>
      <div
        class="type-tab"
        :class="{ 'is-active': activeTab === 'org' }"
        @click="switchTab('org')"
      >
        按部门选择人员
      </div>
      <div
        v-if="step3Status"
        class="type-tab"
        :class="{ 'is-active': activeTab === 'field' }"
        @click="switchTab('field')"
      >
        按字段选择人员
      </div>
    </div>

    <!-- Tab 内容区 -->
    <div class="tab-content">
      <!-- Tab1：直接选择人员 -->
      <div v-show="activeTab === 'person'" class="panel-wrap">
        <SelectTreePanel
          :key="'person-' + openKey"
          ref="panelPerson"
          :use-dialog="false"
          select-type="person"
          edit-mode="edit"
          :initial-data="personSelected"
          :filter-layout="personFilterLayout"
          :fetch-api="fetchApi"
          :max-count="maxCount"
          @change="handlePersonChange"
        />
      </div>

      <!-- Tab2：按部门选择人员 -->
      <div v-show="activeTab === 'org'" class="panel-wrap">
        <SelectTreePanel
          :key="'org-' + openKey"
          ref="panelOrg"
          :use-dialog="false"
          select-type="personOrg"
          edit-mode="edit"
          :initial-data="orgSelected"
          :filter-layout="orgFilterLayout"
          :fetch-api="fetchApi"
          :max-count="maxCount"
          @change="handleOrgChange"
        />
      </div>

      <!-- Tab3：按字段选择人员 -->
      <div
        v-if="step3Status"
        v-show="activeTab === 'field'"
        class="field-tab-content"
        v-loading="fieldLoading"
      >
        <!-- 字段行列表 -->
        <div
          v-for="(row, index) in fieldRows"
          :key="row._rowKey"
          class="field-row"
        >
          <!-- 左侧：选字段名 -->
          <el-select
            v-model="row.fieldId"
            placeholder="请选择字段"
            class="field-name-select"
            @change="handleFieldTypeChange(index, $event)"
          >
            <el-option
              v-for="col in fieldColumnList"
              :key="col.id"
              :label="col.label"
              :value="col.id"
              :disabled="isFieldDisabled(col.id, index)"
            />
          </el-select>

          <!-- 右侧：选字段值（多选，全量 tag） -->
          <el-select
            v-model="row.selectedIds"
            multiple
            placeholder="请选择选项"
            class="field-value-select"
            :disabled="!row.fieldId"
          >
            <el-option
              v-for="item in row.children"
              :key="item.codeItemId"
              :label="item.codeItemName"
              :value="String(item.codeItemId)"
            />
          </el-select>

          <!-- 删除按钮 -->
          <el-button
            type="text"
            icon="el-icon-delete"
            class="delete-btn"
            @click="removeFieldRow(index)"
          />
        </div>

        <!-- 添加字段按钮 -->
        <!-- 空态：宽100%、高48px、居中 -->
        <div
          v-if="fieldRows.length === 0"
          class="add-field-bar add-field-bar--empty"
        >
          <el-tooltip
            :content="'最多可添加' + maxFieldCount + '个字段'"
            :disabled="fieldRows.length < maxFieldCount"
            placement="top"
          >
            <span
              class="add-btn"
              :class="{ 'is-disabled': fieldRows.length >= maxFieldCount }"
              @click="addFieldRow"
            >
              <i class="el-icon-circle-plus-outline" />
              添加字段（{{ fieldRows.length }}/{{ maxFieldCount }}）
            </span>
          </el-tooltip>
        </div>
        <!-- 有字段行时：左对齐 + 统计文案 -->
        <div v-else class="add-field-bar">
          <el-tooltip
            :content="'最多可添加' + maxFieldCount + '个字段'"
            :disabled="fieldRows.length < maxFieldCount"
            placement="top"
          >
            <span
              class="add-btn"
              :class="{ 'is-disabled': fieldRows.length >= maxFieldCount }"
              @click="addFieldRow"
            >
              <i class="el-icon-circle-plus-outline" />
              添加字段（{{ fieldRows.length }}/{{ maxFieldCount }}）
            </span>
          </el-tooltip>
          <span class="add-field-stat">
            已选<em class="stat-num">{{ validFieldCount }}</em
            >个字段
          </span>
        </div>
      </div>
    </div>
    <div class="stat-bar">
      <!-- 左侧统计 -->
      <p class="stat-text">
        <span class="stat-label"> 人员总计: </span>
        已选
        <em class="stat-num">{{ personSelected.length }}</em
        >个人&nbsp;&nbsp; <em class="stat-num">{{ orgSelected.length }}</em
        >个部门&nbsp;&nbsp; <em class="stat-num">{{ validFieldCount }}</em
        >个字段
      </p>
    </div>
    <!-- 底部 footer -->
    <div slot="footer" class="dialog-footer">
      <!-- 右侧按钮 -->
      <div class="btn-group">
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="danger" class="confirm-btn" @click="handleConfirm"
          >确认</el-button
        >
      </div>
    </div>
  </el-dialog>
</template>

<script>
import SelectTreePanel from "@/components/SelectTreePanel/index.vue";

export default {
  name: "PersonOrgFieldSelect",
  components: { SelectTreePanel },
  props: {
    // 弹窗显隐，支持 .sync
    visible: { type: Boolean, default: false },
    // 弹窗标题
    title: { type: String, default: "选择人员/部门" },
    // 编辑预填数据：扁平数组，每个元素通过 type 区分
    // type='person' → Tab1，type='org' → Tab2，type='fieldColumn' → Tab3
    initialData: {
      type: Array,
      default: () => [],
    },
    // person/org 树接口，透传给 SelectTreePanel
    fetchApi: { type: Function, default: null },
    // 字段列表接口，返回 { data: { codeList: [] } }
    fetchFieldApi: { type: Function, default: null },
    // 最大人数，透传给 SelectTreePanel
    maxCount: { type: Number, default: 0 },
    // 最大字段行数，可配置
    maxFieldCount: { type: Number, default: 2 },
    // 是否展示「按字段选择人员」Tab（Step3）
    step3Status: { type: Boolean, default: true },
    personFilterLayout: {
      type: String,
      default: "orgName, name, personType, classManagerId, payStructure",
    },
    // Tab2 左侧筛选项布局
    orgFilterLayout: {
      type: String,
      default: "orgName, name, personType, employeeType",
    },
  },
  data() {
    return {
      activeTab: "person", // 当前激活 tab
      openKey: 0, // 每次打开弹窗自增，驱动 Tab1/Tab2 panel 重建
      personSelected: [], // Tab1 已选人员缓存
      orgSelected: [], // Tab2 已选部门缓存
      fieldColumnList: [], // 接口返回的 codeList，拉取一次后缓存
      fieldLoading: false, // Tab3 加载态
      fieldRows: [], // 字段行数组
    };
  },
  computed: {
    // 已选字段数：仅统计左侧已选字段名的行
    validFieldCount() {
      return this.fieldRows.filter((r) => r.fieldId).length;
    },
  },
  watch: {
    visible(val) {
      if (val) {
        this.openKey++;
        this.activeTab = "person";
        // initialData 为扁平数组，按 type 拆分还原各 Tab 状态
        const arr = Array.isArray(this.initialData) ? this.initialData : [];
        this.personSelected = arr.filter((i) => i.type === "person");
        this.orgSelected = arr.filter((i) => i.type === "org");
        // 兼容两种字段名：type（组件保存格式）和 userType（编辑接口返回格式）
        const isFieldItem = (i) =>
          i.type === "fieldColumn" ||
          i.userType === "fieldColumn";
        this.fieldRows = this.initFieldRowsFromData(arr.filter(isFieldItem));
        // 编辑回显：后端只返回 selectIds 无 children 时，提前拉字段接口补全
        // fieldColumnList 有缓存时也需要补全（第二次打开编辑弹窗的情况）
        if (this.fieldRows.length > 0 && !this.fieldLoading) {
          if (this.fieldColumnList.length === 0) {
            // 未加载过，拉接口（fetchFields 内部会补全 children）
            this.fetchFields();
          } else {
            // 已有缓存，直接用缓存补全空 children 行
            this.fieldRows = this.fieldRows.map((row) => {
              if (row.children.length > 0) return row;
              const col = this.fieldColumnList.find((c) => c.id === row.fieldId);
              return col ? { ...row, children: col.children || [] } : row;
            });
          }
        }
        // fieldColumnList 保留（下次打开不重复请求）
      }
    },
  },
  methods: {
    /**
     * 从编辑接口数据还原字段行
     * 兼容两种字段名：
     *   组件/保存格式：id, label, selectIds, children
     *   编辑接口格式：userId, userName, selectIds（无 children）
     */
    initFieldRowsFromData(fields) {
      return fields.map((f) => ({
        _rowKey: Date.now() + Math.random(),
        fieldId: f.id || f.userId || "",
        fieldLabel: f.label || f.userName || "",
        children: f.children || [],
        selectedIds: f.selectIds
          ? f.selectIds.split(",").filter(Boolean).map(String)
          : [],
      }));
    },

    /**
     * 切换 Tab
     * 离开 Tab1/Tab2 时先缓存当前面板选择
     * 切入 Tab3 时若 fieldColumnList 未加载则请求接口
     */
    switchTab(tab) {
      if (tab === this.activeTab) return;
      // 缓存离开 tab 的选择
      if (this.activeTab === "person" && this.$refs.panelPerson) {
        this.personSelected = this.$refs.panelPerson.getSelected();
      } else if (this.activeTab === "org" && this.$refs.panelOrg) {
        this.orgSelected = this.$refs.panelOrg.getSelected();
      }
      this.activeTab = tab;
      // 进入 Tab3 且 fieldColumnList 未加载时拉取（防并发）
      if (
        tab === "field" &&
        this.fieldColumnList.length === 0 &&
        !this.fieldLoading
      ) {
        this.fetchFields();
      }
    },

    /** 请求字段列表接口 */
    async fetchFields() {
      if (!this.fetchFieldApi) return;
      this.fieldLoading = true;
      try {
        const res = await this.fetchFieldApi();
        const list = (res && res.data && res.data.codeList) || [];
        this.fieldColumnList = list;
        // 编辑回显时后端可能只返回 selectIds 未返回 children，
        // 接口加载完后用 fieldColumnList 补全空 children 的行
        this.fieldRows = this.fieldRows.map((row) => {
          if (row.children.length > 0) return row;
          const col = list.find((c) => c.id === row.fieldId);
          return col ? { ...row, children: col.children || [] } : row;
        });
      } catch (e) {
        console.error("获取字段列表失败:", e);
      } finally {
        this.fieldLoading = false;
      }
    },

    /** Tab1 面板 change 事件 */
    handlePersonChange(items) {
      this.personSelected = items || [];
    },

    /** Tab2 面板 change 事件 */
    handleOrgChange(items) {
      this.orgSelected = items || [];
    },

    /** 添加字段行 */
    addFieldRow() {
      if (this.fieldRows.length >= this.maxFieldCount) return;
      this.fieldRows.push({
        _rowKey: Date.now() + Math.random(),
        fieldId: "",
        fieldLabel: "",
        children: [],
        selectedIds: [],
      });
    },

    /** 删除字段行 */
    removeFieldRow(index) {
      this.fieldRows.splice(index, 1);
    },

    /**
     * 左侧字段名切换
     * 从 fieldColumnList 找对应项赋值 children，同时清空已选值
     */
    handleFieldTypeChange(index, fieldId) {
      const col = this.fieldColumnList.find((c) => c.id === fieldId);
      this.$set(this.fieldRows, index, {
        ...this.fieldRows[index],
        fieldId,
        fieldLabel: col ? col.label : "",
        children: col ? col.children || [] : [],
        selectedIds: [],
      });
    },

    /**
     * 判断 fieldColumnList 中某项是否在其他行已被选中（用于 disabled）
     */
    isFieldDisabled(colId, currentIndex) {
      return this.fieldRows.some(
        (row, i) => i !== currentIndex && row.fieldId === colId
      );
    },

    /** 确定：缓存当前 tab 选择后合并输出 */
    handleConfirm() {
      // 校验：已选字段名但未选子项时提示并阻断保存
      const invalidRow = this.fieldRows.find(
        (r) => r.fieldId && r.selectedIds.length === 0
      );
      if (invalidRow) {
        const col = this.fieldColumnList.find((c) => c.id === invalidRow.fieldId);
        const name = invalidRow.fieldLabel || (col ? col.label : "该字段");
        this.$message.warning(`字段「${name}」请至少选择一个选项`);
        return;
      }
      // 缓存当前激活 tab 的选择
      if (this.activeTab === "person" && this.$refs.panelPerson) {
        this.personSelected = this.$refs.panelPerson.getSelected();
      } else if (this.activeTab === "org" && this.$refs.panelOrg) {
        this.orgSelected = this.$refs.panelOrg.getSelected();
      }
      // 组装 fields：仅导出左侧已选字段名的行
      // children 过滤为仅已选中的子项，避免把全量 children 带出
      const fields = this.fieldRows
        .filter((r) => r.fieldId)
        .map((r) => {
          // fieldLabel 优先用行内缓存，兜底从 fieldColumnList 查（后端只返回 userName 时的保险）
          const col = this.fieldColumnList.find((c) => c.id === r.fieldId);
          return {
            id: r.fieldId,
            label: r.fieldLabel || (col ? col.label : ""),
            type: "fieldColumn",
            selectIds: r.selectedIds.join(","),
            children: r.children.filter((c) =>
              r.selectedIds.includes(String(c.codeItemId))
            ),
          };
        });
      this.$emit("confirm", [
        ...this.personSelected,
        ...this.orgSelected,
        ...fields,
      ]);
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
/* 顶部说明条 */
.tip-bar {
  display: flex;
  align-items: flex-start;
  padding: 8px 12px;
  background: #fff8e6;
  border: 1px solid #ffe58f;
  border-radius: 4px;
  margin-bottom: 0;
  font-size: 13px;
  color: #595959;
  line-height: 1.6;

  .tip-icon {
    color: #faad14;
    font-size: 15px;
    margin-right: 6px;
    margin-top: 2px;
    flex-shrink: 0;
  }
  .tip-text {
    b {
      font-weight: 600;
      color: #333;
    }
  }
}

/* 三 Tab 栏 */
.type-tabs {
  display: flex;
  // border-bottom: 1px solid #ebeef5;
  margin-bottom: 30px;
  margin-top: 12px;
}
.type-tab {
  flex: 1;
  text-align: center;
  line-height: 40px;
  cursor: pointer;
  font-size: 14px;
  color: #606266;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  transition: color 0.2s;
  &:hover {
    color: #e9132b;
  }
  &.is-active {
    color: #e9132b;
    border-bottom-color: #e9132b;
    font-weight: 500;
  }
}

/* Tab 内容区 */
.tab-content {
  min-height: 280px;
}
.panel-wrap {
  min-height: 280px;
}

/* Tab3 字段选择区 */
.field-tab-content {
  min-height: 280px;
  padding: 24px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
}
.field-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 10px;

  .field-name-select {
    width: 200px;
    flex-shrink: 0;
  }
  .field-value-select {
    flex: 1;
    // 多选全量展示 tag，高度自适应
    /deep/ .el-select__tags {
      flex-wrap: wrap;
      height: auto;
    }
    /deep/ .el-input__inner {
      height: auto;
      min-height: 32px;
    }
  }
  .delete-btn {
    color: #e9132b;
    font-size: 18px;
    padding: 6px 4px;
    flex-shrink: 0;
    &:hover {
      opacity: 0.75;
    }
  }
}

/* 添加字段按钮行 */
.add-field-bar {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 16px;
  margin-top: 4px;
  // 空态：宽100%、高48px、水平垂直居中
  &--empty {
    width: 100%;
    height: 48px;
    justify-content: center;
    margin-top: 0;
  }
}
.add-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #e9132b;
  cursor: pointer;
  user-select: none;
  &:hover {
    opacity: 0.8;
  }
  &.is-disabled {
    color: #c0c4cc;
    cursor: not-allowed;
    &:hover {
      opacity: 1;
    }
  }
  i {
    font-size: 16px;
  }
}
.add-field-stat {
  font-size: 13px;
  color: #606266;
}
.add-field-bar--empty {
  border: 1px dashed #ebeef5;
  border-radius: 8px;
  color: #333;
}
/* 底部 footer */
.dialog-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: -30px;
  .stat-text {
    flex: 1;
    font-size: 13px;
    color: #606266;
    display: flex;
    align-items: center;
  }
  .btn-group {
    display: flex;
    gap: 20px;
  }
}

/* 统计数字红色高亮 */
.stat-num {
  font-style: normal;
  font-weight: 600;
  color: #e9132b;
  margin: 0 1px;
}

/* 确认按钮胶囊形 */
/deep/ .confirm-btn {
  border-radius: 20px;
  padding-left: 24px;
  padding-right: 24px;
}
.stat-label {
  font-weight: bold;
  margin-right: 4px;
}
.stat-bar {
  margin-top: 24px;
}
</style>
