<template>
  <div class="permission-management-page">
    <!-- 权限范围展示区域 -->
    <div class="permission-header">
      <div class="permission-info">
        <span class="permission-label">权限范围</span>
        <span class="permission-status">
          {{
            permissionType === "all"
              ? "此角色拥有全部扣缴义务人权限"
              : "此角色拥有指定扣缴义务人权限"
          }}
        </span>
        <div>
          <span class="permission-description">
            个税权限以扣缴义务人为基础，决定了用户在个税各个模块可见的数据权限范围
          </span>
          <el-button
            type="primary"
            class="config-btn"
            @click="handleConfigClick"
          >
            权限配置
          </el-button>
        </div>
      </div>
    </div>

    <!-- 扣缴义务人列表 -->
    <div class="agent-list-section">
      <div class="section-header">
        <div class="red-bar"></div>
        <h3 class="section-title">扣缴义务人列表</h3>
      </div>

      <div class="table-container">
        <el-table
          :data="agentList"
          style="width: 100%"
          :header-cell-style="{ background: '#f5f7fa', color: '#606266' }"
          stripe
        >
          <el-table-column prop="agentName" label="扣缴义务人" width="200" />
          <el-table-column
            prop="taxAuthority"
            label="税务机关名称"
            width="250"
          />
          <el-table-column
            prop="registrationNumber"
            label="登记序号"
            width="150"
          />
          <el-table-column prop="departmentName" label="部门名称" />
        </el-table>

        <!-- 分页组件 -->
        <div class="pagination-container">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50, 100]"
            :total="total"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
          />
        </div>
      </div>
    </div>

    <!-- 权限配置弹窗 -->
    <treeSelect
      ref="permissionDialog"
      :current-permission-type="permissionType"
      @save="handlePermissionSave"
    />
  </div>
</template>

<script>
import treeSelect from "./treeSelect.vue";

export default {
  name: "PermissionManagement",
  components: { treeSelect },
  data() {
    return {
      permissionType: "all",
      currentPage: 1,
      pageSize: 20,
      total: 0,
      agentList: [
        {
          agentName: "小船科技公司",
          taxAuthority: "xx市xxxx分局",
          registrationNumber: "1124",
          departmentName: "销售一部",
        },
      ],
    };
  },
  mounted() {
    this.loadAgentList();
  },
  methods: {
    loadAgentList() {
      this.total = this.agentList.length;
    },
    handleConfigClick() {
      this.$refs.permissionDialog.init();
    },
    handlePermissionSave(permissionData) {
      this.permissionType = permissionData.type;
      this.loadAgentList();
    },
    handleSizeChange(val) {
      this.pageSize = val;
      this.currentPage = 1;
      this.loadAgentList();
    },
    handleCurrentChange(val) {
      this.currentPage = val;
      this.loadAgentList();
    },
  },
};
</script>

<style lang="scss" scoped>
@import "./styles.scss";
</style>
