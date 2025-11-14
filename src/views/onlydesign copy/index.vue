<template>
  <div class="payroll-permission-page">
    <div class="page-header">
      <div class="header-content">
        <div class="page-title">
          <div class="role-tag">财务专员</div>
          <span class="title-text">发薪账户权限设置</span>
        </div>
        <div class="permission-switch">
          <span class="switch-label"
            >请根据实际情况选择是否要开启权限控制。关闭后重新开启将会按照上次配置立即生效</span
          ><el-switch
            v-model="permissionEnabled"
            @change="handlePermissionToggle"
            active-color="#ff4757"
            inactive-color="#ddd"
          ></el-switch
          ><span class="switch-status">{{
            permissionEnabled ? "已开启" : "已关闭"
          }}</span>
        </div>
      </div>
    </div>
    <div class="main-content">
      <div class="permission-section">
        <div class="section-header">
          <div class="red-bar"></div>
          <h3 class="section-title">发薪账户编辑权限</h3>
        </div>
        <div class="section-content">
          <div class="info-tip">
            <i class="info-icon">i</i
            ><span class="tip-text"
              >控制"发薪账户设置"功能中,可以"查看、编辑"发薪账户的权限</span
            >
          </div>
          <div class="permission-options">
            <div class="option-group">
              <div class="inline-options">
                <div
                  class="radio-option"
                  :class="{
                    selected:
                      editPermission.type === 'current_role' &&
                      permissionEnabled,
                    disabled: !permissionEnabled,
                  }"
                  @click="handleEditOptionClick('current_role')"
                >
                  <span class="option-text">当前角色创建</span
                  ><i
                    v-if="
                      editPermission.type === 'current_role' &&
                      permissionEnabled
                    "
                    class="el-icon-arrow-down option-arrow"
                  ></i>
                </div>
                <div
                  class="radio-option"
                  :class="{
                    selected:
                      editPermission.type === 'specified_accounts' &&
                      permissionEnabled,
                    disabled: !permissionEnabled,
                  }"
                  @click="handleEditOptionClick('specified_accounts')"
                >
                  <span class="option-text">指定发薪账户</span>
                </div>
                <div v-if="permissionEnabled" class="account-selector-inline">
                  <span class="selector-label"
                    ><span class="required-asterisk">*</span>选择发薪账户</span
                  ><el-select
                    v-model="editPermission.selectedAccounts"
                    multiple="multiple"
                    filterable
                    clearable
                    :disabled="editPermission.type === 'current_role'"
                    placeholder="请选择发薪账户"
                    @change="handleEditAccountChange"
                    class="account-select"
                    ><el-option
                      v-for="account in availableAccounts"
                      :key="account.id"
                      :label="account.name"
                      :value="account.id"
                    ></el-option
                  ></el-select>
                </div>
              </div>
              <div
                v-if="editPermission.selectedAccounts.length > 50"
                class="limit-warning"
              >
                已超出指定数量上限
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="permission-section">
        <div class="section-header">
          <div class="red-bar"></div>
          <h3 class="section-title">发薪账户使用权限</h3>
        </div>
        <div class="section-content">
          <div class="info-tip">
            <i class="info-icon">i</i
            ><span class="tip-text"
              >控制"薪酬发放—创建发薪批次"、"报盘文件设置"功能中,可以"查看账户、使用账户发薪、配置发薪账户存储路径"的权限</span
            >
          </div>
          <div class="permission-options">
            <div class="option-group">
              <div class="inline-options">
                <div
                  class="radio-option"
                  :class="{
                    selected:
                      usePermission.type === 'current_role' &&
                      permissionEnabled,
                    disabled: !permissionEnabled,
                  }"
                  @click="handleUseOptionClick('current_role')"
                >
                  <span class="option-text">当前角色创建</span
                  ><i
                    v-if="
                      usePermission.type === 'current_role' && permissionEnabled
                    "
                    class="el-icon-arrow-down option-arrow"
                  ></i>
                </div>
                <div
                  class="radio-option"
                  :class="{
                    selected:
                      usePermission.type === 'specified_accounts' &&
                      permissionEnabled,
                    disabled: !permissionEnabled,
                  }"
                  @click="handleUseOptionClick('specified_accounts')"
                >
                  <span class="option-text">指定发薪账户</span>
                </div>
                <div v-if="permissionEnabled" class="account-selector-inline">
                  <span class="selector-label"
                    ><span class="required-asterisk">*</span>选择发薪账户</span
                  ><el-select
                    v-model="usePermission.selectedAccounts"
                    multiple="multiple"
                    filterable
                    clearable
                    :disabled="usePermission.type === 'current_role'"
                    placeholder="请选择发薪账户"
                    @change="handleUseAccountChange"
                    class="account-select"
                    ><el-option
                      v-for="account in availableAccounts"
                      :key="account.id"
                      :label="account.name"
                      :value="account.id"
                    ></el-option
                  ></el-select>
                </div>
              </div>
              <div
                v-if="usePermission.selectedAccounts.length > 50"
                class="limit-warning"
              >
                已超出指定数量上限
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="help-section">
        <div class="help-content">
          <i class="help-icon">i</i
          ><span class="help-text"
            >使用帮助：如企业有分权限管理账户的需求,可根据实际情况选择"当前角色创建"或"指定发薪账户"选项</span
          >
        </div>
      </div>
      <div v-if="permissionEnabled" class="floating-buttons">
        <div @click="handleReset" class="reset-btn">重置</div>
        <div @click="handleSave" class="save-btn">保存并生效</div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "PayrollPermission",
  data() {
    return {
      permissionEnabled: false,
      editPermission: { type: "", selectedAccounts: [] },
      usePermission: { type: "", selectedAccounts: [] },
      availableAccounts: [
        { id: 1, name: "工商银行-工资账户" },
        { id: 2, name: "建设银行-奖金账户" },
        { id: 3, name: "农业银行-补贴账户" },
        { id: 4, name: "中国银行-临时账户" },
        { id: 5, name: "招商银行-备用账户" },
        { id: 6, name: "交通银行-福利账户" },
        { id: 7, name: "民生银行-绩效账户" },
        { id: 8, name: "兴业银行-年终奖账户" },
      ],
      historyConfig: { editPermission: null, usePermission: null },
    };
  },
  methods: {
    handlePermissionToggle(value) {
      if (value) {
        if (this.historyConfig.editPermission) {
          this.editPermission = { ...this.historyConfig.editPermission };
        } else {
          this.editPermission = { type: "", selectedAccounts: [] };
        }
        if (this.historyConfig.usePermission) {
          this.usePermission = { ...this.historyConfig.usePermission };
        } else {
          this.usePermission = { type: "", selectedAccounts: [] };
        }
      } else {
        this.historyConfig.editPermission = { ...this.editPermission };
        this.historyConfig.usePermission = { ...this.usePermission };
      }
    },
    handleEditOptionClick(type) {
      if (!this.permissionEnabled) return;
      this.editPermission.type = type;
      if (type === "current_role") {
        this.editPermission.selectedAccounts = [];
      }
    },
    handleUseOptionClick(type) {
      if (!this.permissionEnabled) return;
      this.usePermission.type = type;
      if (type === "current_role") {
        this.usePermission.selectedAccounts = [];
      }
    },
    handleEditAccountChange(accounts) {
      if (accounts.length > 50) {
        this.$message.warning("最多只能选择50个账户");
        this.editPermission.selectedAccounts = accounts.slice(0, 50);
      }
    },
    handleUseAccountChange(accounts) {
      if (accounts.length > 50) {
        this.$message.warning("最多只能选择50个账户");
        this.usePermission.selectedAccounts = accounts.slice(0, 50);
      }
    },
    handleReset() {
      this.$confirm(
        "请确认是否为【财务专员】角色重置账户权限，重置后将清空历史配置，需重新分配权限。",
        "确认重置",
        { confirmButtonText: "确认", cancelButtonText: "取消", type: "warning" }
      )
        .then(() => {
          this.editPermission = { type: "", selectedAccounts: [] };
          this.usePermission = { type: "", selectedAccounts: [] };
          this.historyConfig = { editPermission: null, usePermission: null };
          this.$message.success("重置成功");
        })
        .catch(() => {});
    },
    handleSave() {
      if (!this.editPermission.type) {
        this.$message.error("请配置【发薪账户编辑权限】");
        return;
      }
      if (
        this.editPermission.type === "specified_accounts" &&
        this.editPermission.selectedAccounts.length === 0
      ) {
        this.$message.error("请配置【发薪账户编辑权限】");
        return;
      }
      if (!this.usePermission.type) {
        this.$message.error("请配置【发薪账户使用权限】");
        return;
      }
      if (
        this.usePermission.type === "specified_accounts" &&
        this.usePermission.selectedAccounts.length === 0
      ) {
        this.$message.error("请配置【发薪账户使用权限】");
        return;
      }
      if (!this.editPermission.type && !this.usePermission.type) {
        this.$message.error("请配置【发薪账户编辑权限】、【发薪账户使用权限】");
        return;
      }
      this.historyConfig.editPermission = { ...this.editPermission };
      this.historyConfig.usePermission = { ...this.usePermission };
      const saveData = {
        permissionEnabled: this.permissionEnabled,
        editPermission: this.editPermission,
        usePermission: this.usePermission,
        timestamp: new Date().toISOString(),
      };
      console.log("发薪账户权限配置数据:", saveData);
      this.$message.success("保存成功！账户权限配置已生效。");
    },
  },
};
</script>
<style lang="scss" scoped>
@import "./index.scss";
</style>
