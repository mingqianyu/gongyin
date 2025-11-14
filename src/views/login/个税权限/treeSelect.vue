<template>
  <el-dialog
    :visible.sync="dialogVisible"
    title="设置个税权限"
    width="90%"
    :before-close="handleClose"
    class="permission-dialog"
  >
    <!-- 权限类型选择 -->
    <div class="permission-type-section">
      <el-radio-group
        v-model="permissionType"
        @change="handlePermissionTypeChange"
        style="display: flex; gap: 20px"
      >
        <el-radio label="all">全部扣缴义务人-税局-部门权限</el-radio>
        <el-radio label="specific">指定扣缴义务人-税局-部门权限</el-radio>
      </el-radio-group>
    </div>

    <!-- 树形选择器 -->
    <div v-if="permissionType === 'specific'" class="tree-section">
      <el-tree
        :data="treeData"
        show-checkbox
        default-expand-all
        node-key="id"
        ref="tree"
        :props="defaultProps"
        :check-strictly="false"
        @check-change="handleCheckChange"
      >
      </el-tree>

      <!-- 调试功能按钮 -->
      <div class="debug-buttons">
        <el-button @click="getHalfCheckedKeys" type="success" size="small">
          获取半选数据
        </el-button>
        <el-button @click="getHalfCheckedNodes" type="warning" size="small">
          获取半选及全选node
        </el-button>
        <el-button @click="getTreeJson" type="info" size="small">
          获取整个tree JSON
        </el-button>
        <el-button @click="saveTreeData" type="primary" size="small">
          保存
        </el-button>
        <el-button @click="restoreTreeSelection" type="success" size="small">
          复现选中
        </el-button>
      </div>
    </div>

    <!-- 底部按钮 -->
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script>
export default {
  name: "PermissionConfigDialog",
  props: {
    currentPermissionType: {
      type: String,
      default: "all",
    },
  },
  emits: ["save"],
  data() {
    return {
      dialogVisible: false,
      permissionType: "all",

      // 字段配置 - 方便后续修改字段名称
      fieldConfig: {
        // 选中状态字段名（可修改为 allCheck、selected 等）
        selectCheck: "selectCheck",
        // 半选状态字段名（可修改为 notAllCheck、partial 等）
        halfCheck: "halfCheck",
        // 示例：如果后端需要改为 allCheck、notAllCheck，只需修改为：
        // selectCheck: 'allCheck',
        // halfCheck: 'notAllCheck'
      },

      treeData: [
        {
          id: 1,
          label: "小船科技公司",
          halfCheck: false,
          selectCheck: false,
          children: [
            {
              id: 11,
              label: "xx市xxxx分局-1124",
              halfCheck: false,
              selectCheck: false,
              children: [
                {
                  id: 111,
                  label: "销售一部",
                  halfCheck: true,
                  selectCheck: false,
                },
                {
                  id: 112,
                  label: "销售二部",
                  halfCheck: false,
                  selectCheck: false,
                },
              ],
            },
            {
              id: 12,
              label: "xx市第二分局-224",
              halfCheck: false,
              selectCheck: false,
              children: [
                {
                  id: 121,
                  label: "财务部",
                  halfCheck: false,
                  selectCheck: false,
                },
                {
                  id: 122,
                  label: "人事部",
                  halfCheck: false,
                  selectCheck: false,
                },
              ],
            },
          ],
        },
        {
          id: 2,
          label: "子公司2",
          halfCheck: false,
          selectCheck: false,
          children: [
            {
              id: 21,
              label: "xx市第二分局-224",
              halfCheck: false,
              selectCheck: false,
              children: [
                {
                  id: 211,
                  label: "技术部",
                  halfCheck: false,
                  selectCheck: true,
                },
                {
                  id: 212,
                  label: "市场部",
                  halfCheck: false,
                  selectCheck: true,
                },
              ],
            },
          ],
        },
      ],
      defaultProps: {
        children: "children",
        label: "label",
      },
    };
  },
  mounted() {
    // 组件挂载时初始化所有节点的唯一 id
    this.initUniqueIds(this.treeData);
  },
  methods: {
    // 初始化弹窗
    init() {
      this.permissionType = this.currentPermissionType;
      this.dialogVisible = true;
    },

    // 初始化所有节点的唯一 id（递归遍历）
    initUniqueIds(nodes, parentPath = "") {
      nodes.forEach((node) => {
        // 生成独一无二的 id（使用路径字符串）
        const uniqueId = parentPath ? `${parentPath}-${node.id}` : `${node.id}`;
        node.uniqueId = uniqueId;

        // 如果有子节点，递归处理
        if (node.children && node.children.length > 0) {
          this.initUniqueIds(node.children, uniqueId);
        }
      });
    },

    // 权限类型改变
    handlePermissionTypeChange(value) {
      this.permissionType = value;
      if (value === "all") {
        this.$refs.tree && this.$refs.tree.setCheckedKeys([]);
      }
    },

    // 树节点选择改变
    handleCheckChange(data, checked, indeterminate) {
      // 这里可以添加额外的选择逻辑
    },

    // 关闭弹窗
    handleClose() {
      this.dialogVisible = false;
    },

    // 取消
    handleCancel() {
      this.dialogVisible = false;
    },

    // 保存
    handleSave() {
      let selectedData = {
        type: this.permissionType,
        description:
          this.permissionType === "all"
            ? "全部扣缴义务人权限"
            : "指定扣缴义务人权限",
      };

      if (this.permissionType === "specific") {
        selectedData.checkedKeys = this.$refs.tree.getCheckedKeys();
        selectedData.halfCheckedKeys = this.$refs.tree.getHalfCheckedKeys();
        selectedData.checkedNodes = this.$refs.tree.getCheckedNodes();
        selectedData.halfCheckedNodes = this.$refs.tree.getHalfCheckedNodes();
      }

      this.$emit("save", selectedData);
      this.dialogVisible = false;
      this.$message.success("权限配置保存成功");
    },

    // 调试功能方法
    getHalfCheckedKeys() {
      // 获取所有半选的key
      const halfCheckedKeys = this.$refs.tree.getHalfCheckedKeys();
      console.log("半选的数据keys:", halfCheckedKeys);
      this.$message.success(`半选数据keys: ${halfCheckedKeys.join(", ")}`);
    },

    getHalfCheckedNodes() {
      // 获取所有半选及全选的node
      const halfCheckedKeys = this.$refs.tree.getHalfCheckedKeys();
      const checkedKeys = this.$refs.tree.getCheckedKeys();
      const allKeys = [...halfCheckedKeys, ...checkedKeys];

      // 根据keys获取对应的nodes
      const allNodes = this.getNodesByKeys(allKeys);
      console.log("半选及全选的nodes:", allNodes);
      this.$message.success(`半选及全选nodes数量: ${allNodes.length}`);
    },

    getTreeJson() {
      // 获取整个tree的JSON数据
      const treeJson = JSON.stringify(this.treeData, null, 2);
      console.log("整个tree的JSON:", treeJson);
      this.$message.success("已输出整个tree的JSON到控制台");
    },

    // 保存方法：更新treeData中每个节点的选中状态
    saveTreeData() {
      // 获取当前选中的keys和半选的keys
      const checkedKeys = this.$refs.tree.getCheckedKeys();
      const halfCheckedKeys = this.$refs.tree.getHalfCheckedKeys();

      // 深拷贝data，避免直接修改原始数据
      const updatedData = JSON.parse(JSON.stringify(this.treeData));

      // 递归更新每个节点的选中状态（传入空字符串作为初始路径）
      this.updateNodeStatus(updatedData, checkedKeys, halfCheckedKeys, "");

      // 打印更新后的完整treeData
      console.log(
        "保存后的完整treeData:",
        JSON.stringify(updatedData, null, 2)
      );
      this.$message.success("已保存并输出完整treeData到控制台");
    },

    // 递归更新节点状态的辅助方法
    updateNodeStatus(nodes, checkedKeys, halfCheckedKeys, parentPath = "") {
      nodes.forEach((node) => {
        // 生成独一无二的 id（使用路径字符串）
        const uniqueId = parentPath ? `${parentPath}-${node.id}` : `${node.id}`;
        node.uniqueId = uniqueId;

        // 使用配置的字段名更新当前节点的选中状态
        node[this.fieldConfig.selectCheck] = checkedKeys.includes(node.id);
        node[this.fieldConfig.halfCheck] = halfCheckedKeys.includes(node.id);

        // 如果有子节点，递归处理
        if (node.children && node.children.length > 0) {
          this.updateNodeStatus(
            node.children,
            checkedKeys,
            halfCheckedKeys,
            uniqueId
          );
        }
      });
    },

    // 复现选中状态：根据treeData中的配置字段恢复选中状态
    restoreTreeSelection() {
      const checkedKeys = [];
      const checkedUniqueIds = [];

      // 递归收集所有选中节点的keys和uniqueIds
      this.collectCheckedKeys(this.treeData, checkedKeys, checkedUniqueIds);

      // 设置树的选中状态
      this.$refs.tree.setCheckedKeys(checkedKeys);

      console.log("复现选中状态 - 选中的keys:", checkedKeys);
      console.log("复现选中状态 - 选中的uniqueIds:", checkedUniqueIds);
      console.log("当前treeData选中状态:", this.getTreeSelectionStatus());
      this.$message.success(`已复现选中状态，选中${checkedKeys.length}个节点`);
    },

    // 获取treeData中所有节点的选中状态
    getTreeSelectionStatus() {
      const status = [];
      this.collectNodeStatus(this.treeData, status);
      return status;
    },

    // 递归收集节点状态信息
    collectNodeStatus(nodes, status) {
      nodes.forEach((node) => {
        status.push({
          id: node.id,
          uniqueId: node.uniqueId || null,
          label: node.label,
          selectCheck: node[this.fieldConfig.selectCheck],
          halfCheck: node[this.fieldConfig.halfCheck],
        });

        if (node.children && node.children.length > 0) {
          this.collectNodeStatus(node.children, status);
        }
      });
    },

    // 递归收集选中节点的keys
    collectCheckedKeys(nodes, checkedKeys, checkedUniqueIds = []) {
      nodes.forEach((node) => {
        // 使用配置的字段名检查节点是否被选中
        if (node[this.fieldConfig.selectCheck]) {
          checkedKeys.push(node.id);
          // 如果节点有 uniqueId，也收集起来
          if (node.uniqueId) {
            checkedUniqueIds.push(node.uniqueId);
          }
        }

        // 如果有子节点，递归处理
        if (node.children && node.children.length > 0) {
          this.collectCheckedKeys(node.children, checkedKeys, checkedUniqueIds);
        }
      });

      return checkedUniqueIds;
    },

    // 递归收集选中和半选节点的keys
    collectSelectionKeys(nodes, checkedKeys, halfCheckedKeys) {
      nodes.forEach((node) => {
        // 使用配置的字段名检查节点是否被选中
        if (node[this.fieldConfig.selectCheck]) {
          checkedKeys.push(node.id);
        }
        // 使用配置的字段名检查节点是否是半选状态
        if (node[this.fieldConfig.halfCheck]) {
          halfCheckedKeys.push(node.id);
        }

        // 如果有子节点，递归处理
        if (node.children && node.children.length > 0) {
          this.collectSelectionKeys(
            node.children,
            checkedKeys,
            halfCheckedKeys
          );
        }
      });
    },

    // 辅助方法：根据keys获取对应的nodes
    getNodesByKeys(keys) {
      const nodes = [];
      const findNodes = (data, targetKeys) => {
        data.forEach((item) => {
          if (targetKeys.includes(item.id)) {
            nodes.push(item);
          }
          if (item.children && item.children.length > 0) {
            findNodes(item.children, targetKeys);
          }
        });
      };
      findNodes(this.treeData, keys);
      return nodes;
    },
  },
};
</script>

<style lang="scss" scoped>
@import "./styles.scss";
</style>
