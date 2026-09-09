# SelectTreePanel 组件修改迁移说明

> 用途：将 `gongyin` 开发项目中 SelectTreePanel 组件的两次修改迁移到正式项目。
> 涉及文件（2 个）：
> - `src/components/SelectTreePanel/index.vue` —— 需求 1：新增 `errorText` 自定义文案 prop
> - `src/components/SelectTreePanel/PanelBody.vue` —— 需求 2：唯一标识从 `id` 切换为 `superIdAndUserId` + 清理临时埋点
>
> 若正式项目的 PanelBody.vue 与 gongyin 版本有差异（方法名/代码不同），请按"搜索目标 → 替换"逐处对照处理；找不到对应代码的位置请跳过并在联调时注意。

---

## 第一部分：index.vue —— 新增 errorText prop（需求 1）

**改动 1-1：props 增加 `errorText`**

搜索目标（props 末尾）：

```js
    // 是否显示右侧「已选人员」筛选框（透传给 PanelBody）。默认 false 不展示。
    rightFilter: { type: Boolean, default: false }
```

替换为：

```js
    // 是否显示右侧「已选人员」筛选框（透传给 PanelBody）。默认 false 不展示。
    rightFilter: { type: Boolean, default: false },
    // 自定义左下角校验错误文案。有值时优先展示；为空时按 selectType 自动生成默认文案
    errorText: { type: String, default: '' }
```

**改动 1-2：`validateErrorText` computed 优先使用自定义文案**

搜索目标：

```js
    validateErrorText() {
      return this.selectType === 'org'
        ? '所选机构存在已设置排班人员, 点击'
        : '所选人员范围存在已设置排班人员, 点击'
    }
```

替换为：

```js
    validateErrorText() {
      // 优先使用外部传入的自定义文案，为空时按 selectType 自动生成
      if (this.errorText) return this.errorText
      return this.selectType === 'org'
        ? '所选机构存在已设置排班人员, 点击'
        : '所选人员范围存在已设置排班人员, 点击'
    }
```

> 说明：普通真值判断即可满足"空字符串 / null / undefined → 展示默认文案"的需求，无需 trim。

---

## 第二部分：PanelBody.vue —— 唯一标识切换为 superIdAndUserId（需求 2）

### 背景

后端数据存在两个问题：`copId` 会重复（导致同 copId 的两个人无法同时选中）、`id` 可能缺失。
后端保证 `superIdAndUserId` 唯一且必返回（type 为 org / person / cus 都会返回）。
本次改造将组件内**所有唯一性判断**（树 node-key、Set 去重、_nodeMap 查找、setChecked 定位）统一切换到 `superIdAndUserId`。
对外输出（confirm 返回的 `selectedItems`）**保留原 `id` 字段**，API 格式不变。

### 改动 2-1：模板 node-key 切换

搜索目标：

```html
          node-key="id"
```

替换为：

```html
          node-key="superIdAndUserId"
```

### 改动 2-2：右侧已选列表两处 `:key` 切换

两处搜索目标（virtual scroll 与普通模式各一处）：

```html
              :key="item.id"
```

替换为：

```html
              :key="item.superIdAndUserId"
```

（若有多处 `:key="item.id"`，只改属于右侧已选列表的这两处。）

### 改动 2-3：mounted/watch 中 disabledIdSet 构建

搜索目标：

```js
      this.disabledIdSet = disabled
        ? new Set(this.initialData.map((item) => item.id))
        : new Set();
```

替换为：

```js
      this.disabledIdSet = disabled
        ? new Set(this.initialData.map((item) => this.getUniqueKey(item)))
        : new Set();
```

### 改动 2-4：loadData 中新增唯一键归一化调用

搜索目标（`stripPersons` 之后、`Object.freeze(data)` 之前）：

```js
        if (this.selectType === "org") {
          // 就地剔除人员节点，使 treeData 与渲染节点引用一致
          data = this.stripPersons(data);
        }
```

替换为：

```js
        if (this.selectType === "org") {
          // 就地剔除人员节点，使 treeData 与渲染节点引用一致
          data = this.stripPersons(data);
        }
        // ===== 新增（唯一键归一化）=====
        // 后端数据 copId 会重复、id 可能缺失，组件内部统一以 superIdAndUserId 作为唯一标识。
        // 在 Object.freeze 之前遍历补全：缺失 superIdAndUserId 的节点用 id 兜底，
        // 保证全树节点必有唯一键（node-key / Set 去重 / _nodeMap 查找都依赖它）。
        this.normalizeUniqueKey(data);
```

### 改动 2-5：新增 normalizeUniqueKey + getUniqueKey 两个方法

在 methods 中（如 `stripPersons` 方法定义之前）新增：

```js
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
      if (!nodes) return;
      for (const node of nodes) {
        if (!node.superIdAndUserId) node.superIdAndUserId = node.id;
        if (node.children) this.normalizeUniqueKey(node.children);
      }
    },

    /**
     * 获取节点/已选项的唯一键：优先 superIdAndUserId，缺失时用 id 兜底。
     * 树内节点经 normalizeUniqueKey 归一化后必有 superIdAndUserId，
     * 此处兜底仅服务于旧数据格式的 initialData（编辑模式预填/锁定）。
     */
    getUniqueKey(item) {
      return item.superIdAndUserId || item.id;
    },
```

### 改动 2-6：getDefaultExpandedKeys 配套唯一键

搜索目标：

```js
      // 只返回根节点 ID，子组织默认收起
      if (data && data[0]) return [data[0].id];
```

替换为：

```js
      // 只返回根节点 ID，子组织默认收起
      // 注意：node-key 已改为 superIdAndUserId，expandedKeys 必须配套使用唯一键，否则默认展开失效
      if (data && data[0]) return [this.getUniqueKey(data[0])];
```

### 改动 2-7：initPreselectedItems 预填勾选

搜索目标：

```js
        storeData.forEach((item) => this.$refs.tree.setChecked(item.id, true));
```

替换为：

```js
        storeData.forEach((item) =>
          this.$refs.tree.setChecked(this.getUniqueKey(item), true)
        );
```

### 改动 2-8：markDisabledNodes 锁定判断

搜索目标：

```js
        if (idSet.has(node.id)) this.$set(node, "disabled", true);
```

替换为：

```js
        if (idSet.has(this.getUniqueKey(node))) {
          this.$set(node, "disabled", true);
        }
```

### 改动 2-9：handleCheck 人员叶子分发

搜索目标：

```js
      if (node.type === "person") {
        // 点单个人员叶子：增量更新，O(1)，无整树遍历、无 loading
        const isChecked = checkedInfo.checkedKeys.includes(node.id);
        if (isChecked) {
          this.addPersonToSelected(node);
        } else {
          this.removePersonFromSelected(node.id);
        }
        this.emitChange();
```

替换为：

```js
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
```

### 改动 2-10：addPersonToSelected 去重

搜索目标：

```js
    addPersonToSelected(node) {
      if (this.selectedItems.some((item) => item.id === node.id)) return;
```

替换为：

```js
    addPersonToSelected(node) {
      // 去重按唯一键 superIdAndUserId 判断，id/copId 重复的人员也能同时选中
      if (
        this.selectedItems.some(
          (item) => this.getUniqueKey(item) === this.getUniqueKey(node)
        )
      )
        return;
```

### 改动 2-11：removePersonFromSelected 按唯一键移除（含 JSDoc）

搜索目标：

```js
    /**
     * ===== 新增（方案 A）：点击单个人员叶子 - 增量移出已选 =====
     * 按 id 过滤移除。edit-disabled 模式下的锁定项（disabled=true）不允许被取消，
     * 故跳过对 disabled 项的删除（双保险：disabled 节点在树上本就不可点）。
     *
     * @param {string} id 取消勾选的人员节点 id
     */
    removePersonFromSelected(id) {
      const target = this.selectedItems.find((item) => item.id === id);
      if (target && target.disabled) return;
      this.selectedItems = this.selectedItems.filter((item) => item.id !== id);
    },
```

替换为：

```js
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
```

### 改动 2-12：handleOrgCheck 勾选/取消勾选

搜索目标：

```js
    handleOrgCheck(node, checkedInfo) {
      const isChecked = checkedInfo.checkedKeys.includes(node.id);
      const originalNode = this.findNodeById(this.treeData, node.id) || node;
      if (!isChecked) {
        // 取消勾选：从已选移除，恢复下级可选
        this.selectedItems = this.selectedItems.filter(
          (item) => item.id !== node.id
        );
        this.enableDescendants(originalNode);
        return;
      }
```

替换为：

```js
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
```

以及（同方法内，下级组织剔除段）：

搜索目标：

```js
      this.selectedItems = this.selectedItems.filter(
        (item) => !descendantIdSet.has(item.id)
      );
      descendantIdSet.forEach((id) => this.$refs.tree.setChecked(id, false));
```

替换为：

```js
      this.selectedItems = this.selectedItems.filter(
        (item) => !descendantIdSet.has(this.getUniqueKey(item))
      );
      descendantIdSet.forEach((uniqueKey) =>
        this.$refs.tree.setChecked(uniqueKey, false)
      );
```

### 改动 2-13：handlePersonCheck 全量重建（唯一键 + 清理埋点）

整段替换。旧代码（含临时埋点，若正式项目没有埋点则只改唯一性部分）：

```js
    handlePersonCheck(node, checkedInfo, syncTreeNow = false) {
      // ===== 临时埋点（性能实测，验证后删除）=====
      const __t0 = performance.now();
      const checkedNodes = this.$refs.tree.getCheckedNodes();
      // 埋点①：getCheckedNodes 整树遍历耗时（疑似点组织残留瓶颈 A）
      const __tGetChecked = performance.now() - __t0;
      const personNodes = checkedNodes.filter((n) => n.type === "person");
      const disabledItems = this.selectedItems.filter((item) => item.disabled);
      const disabledIds = new Set(disabledItems.map((item) => item.id));
      // 本次勾选前已在右侧的人员 id —— 保留，不受当前筛选影响（避免误删之前已选）
      const prevSelectedIds = new Set(
        this.selectedItems.map((item) => item.id)
      );
```

替换为：

```js
    handlePersonCheck(node, checkedInfo, syncTreeNow = false) {
      const checkedNodes = this.$refs.tree.getCheckedNodes();
      const personNodes = checkedNodes.filter((n) => n.type === "person");
      const disabledItems = this.selectedItems.filter((item) => item.disabled);
      const disabledIds = new Set(disabledItems.map((item) => this.getUniqueKey(item)));
      // 本次勾选前已在右侧的人员唯一键 —— 保留，不受当前筛选影响（避免误删之前已选）
      const prevSelectedIds = new Set(
        this.selectedItems.map((item) => this.getUniqueKey(item))
      );
```

继续（匹配集合构建）：

```js
      const matchedIdSet = hasFilter
        ? new Set(this.getFilteredVisiblePersons().map((p) => p.id))
        : null;

      // 收集被筛选排除、需要从树勾选态移除的节点 id（仅有筛选时可能非空）
      const excludedIds = [];
      const newItems = [];
      personNodes.forEach((n) => {
        if (disabledIds.has(n.id)) return;
        // 无筛选：全部保留；有筛选：之前已选的保留，新级联进来的必须命中筛选条件
        const keep =
          !hasFilter || prevSelectedIds.has(n.id) || matchedIdSet.has(n.id);
```

替换为：

```js
      const matchedIdSet = hasFilter
        ? new Set(this.getFilteredVisiblePersons().map((p) => this.getUniqueKey(p)))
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
```

以及末尾剔除段 —— **注意：forEach 回调变量名无需修改**（`id` 只是局部变量名，写成 `uniqueKey` 功能完全等价）。
真正决定 `setChecked` 收到什么值的是上方 `excludedIds.push(...)` 那一行（见块 B 的修改）。

若正式项目存在临时埋点（`__tBeforeExclude` + console.log 块），删除埋点后应保留：

```js
      if (excludedIds.length) {
        excludedIds.forEach((id) => this.$refs.tree.setChecked(id, false));
      }
    },
```

> 关键点：只要块 B 已把 `excludedIds.push(n.id)` 改为 `excludedIds.push(this.getUniqueKey(n))`，
> 这里的 setChecked 收到的就是唯一键（superIdAndUserId），配合 node-key 已切换，能正确命中。
> 若只改了本段变量名、没改 push 那行，setChecked 收到的仍是 id，勾选清除会失效——**push 那行才是必改项**。

### 改动 2-14：doSelectAll 全选（唯一键 + 清理埋点）

搜索目标（方法开头）：

```js
    doSelectAll(visiblePersons, syncTreeNow = false) {
      // ===== 临时埋点（性能实测，验证后删除）=====
      const __t0 = performance.now();
      // 缓存 Set 到局部变量，避免循环中重复构造
      const existingIdSet = new Set(this.selectedItems.map((item) => item.id));
```

替换为：

```js
    doSelectAll(visiblePersons, syncTreeNow = false) {
      // 缓存 Set 到局部变量，避免循环中重复构造
      // 去重按唯一键 superIdAndUserId，id/copId 重复的人员也能被全选选中
      const existingIdSet = new Set(
        this.selectedItems.map((item) => this.getUniqueKey(item))
      );
```

继续（additions 循环）：

```js
      visiblePersons.forEach((person) => {
        if (!existingIdSet.has(person.id)) {
```

替换为：

```js
      visiblePersons.forEach((person) => {
        if (!existingIdSet.has(this.getUniqueKey(person))) {
```

继续（循环内）：

```js
          existingIdSet.add(person.id);
```

替换为：

```js
          existingIdSet.add(this.getUniqueKey(person));
```

继续（applyChecked 内，清理埋点）：

```js
      const applyChecked = () => {
        // ===== 临时埋点（性能实测，验证后删除）=====
        const __tTree = performance.now();
        if (hasFilter) {
          // 有筛选：仅勾本次新增的命中人员（数量小）
          additions.forEach((item) =>
            this.$refs.tree.setChecked(item.id, true)
          );
        } else {
          // 无筛选：一次性全勾，O(N) 无回溯
          this.$refs.tree.setCheckedAll(true);
        }
        // eslint-disable-next-line no-console
        console.log(
          `[SelectTreePanel] 全选 树勾选耗时(${
            hasFilter ? "有筛选-逐个setChecked" : "无筛选-setCheckedAll"
          }, 新增${additions.length}人): ${(
            performance.now() - __tTree
          ).toFixed(1)}ms`
        );
      };
      // ===== 临时埋点：selectedItems 重建段耗时 =====
      // eslint-disable-next-line no-console
      console.log(
        `[SelectTreePanel] 全选 selectedItems重建段耗时(可见${visiblePersons.length}人): ${(
          performance.now() - __t0
        ).toFixed(1)}ms`
      );
```

替换为：

```js
      const applyChecked = () => {
        if (hasFilter) {
          // 有筛选：仅勾本次新增的命中人员（数量小）
          additions.forEach((item) =>
            this.$refs.tree.setChecked(this.getUniqueKey(item), true)
          );
        } else {
          // 无筛选：一次性全勾，O(N) 无回溯
          this.$refs.tree.setCheckedAll(true);
        }
      };
```

### 改动 2-15：handleRemove 移除已选

搜索目标：

```js
    handleRemove(item) {
      this.selectedItems = this.selectedItems.filter((i) => i.id !== item.id);
      this.$refs.tree.setChecked(item.id, false);
      if (this.selectType === "org") {
        const treeNode = this.findNodeById(this.treeData, item.id);
        if (treeNode) this.enableDescendants(treeNode);
        // 重新对其他已选组织的下级禁用，避免互相覆盖
        this.selectedItems.forEach((selected) => {
          const selNode = this.findNodeById(this.treeData, selected.id);
```

替换为：

```js
    handleRemove(item) {
      const uniqueKey = this.getUniqueKey(item);
      this.selectedItems = this.selectedItems.filter(
        (i) => this.getUniqueKey(i) !== uniqueKey
      );
      this.$refs.tree.setChecked(uniqueKey, false);
      if (this.selectType === "org") {
        const treeNode = this.findNodeById(this.treeData, uniqueKey);
        if (treeNode) this.enableDescendants(treeNode);
        // 重新对其他已选组织的下级禁用，避免互相覆盖
        this.selectedItems.forEach((selected) => {
          const selNode = this.findNodeById(
            this.treeData,
            this.getUniqueKey(selected)
          );
```

### 改动 2-16：handleClear 清空筛选结果

搜索目标：

```js
      if (this.hasRightFilter) {
        // 有筛选：只清空筛选后（filteredSelectedItems）的数据
        const idsToRemove = this.filteredSelectedItems.map((item) => item.id);
        this.selectedItems = this.selectedItems.filter(
          (item) => !idsToRemove.includes(item.id)
        );
        // 取消树的勾选状态
        idsToRemove.forEach((id) => {
          this.$refs.tree.setChecked(id, false);
        });
        // 选组织模式：恢复被移除组织的下级可选
        if (this.selectType === "org") {
          idsToRemove.forEach((id) => {
            const treeNode = this.findNodeById(this.treeData, id);
            if (treeNode) this.enableDescendants(treeNode);
          });
          // 重新对其他已选组织的下级禁用
          this.selectedItems.forEach((selected) => {
            const selNode = this.findNodeById(this.treeData, selected.id);
```

替换为：

```js
      if (this.hasRightFilter) {
        // 有筛选：只清空筛选后（filteredSelectedItems）的数据
        const idsToRemove = this.filteredSelectedItems.map((item) =>
          this.getUniqueKey(item)
        );
        this.selectedItems = this.selectedItems.filter(
          (item) => !idsToRemove.includes(this.getUniqueKey(item))
        );
        // 取消树的勾选状态
        idsToRemove.forEach((uniqueKey) => {
          this.$refs.tree.setChecked(uniqueKey, false);
        });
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
```

### 改动 2-17：doClear 清空（唯一键 + 清理埋点）

搜索目标：

```js
      const resetTree = () => {
        // ===== 临时埋点（性能实测，验证后删除）=====
        const __tTree = performance.now();
        // 方案甲：一次性全清（O(N)，无回溯），彻底消除逐个 setChecked 的 O(M²)
        this.$refs.tree.setCheckedAll(false);
        // setCheckedAll 不区分 disabled，会把锁定项也清掉，故把锁定项补勾回来（数量极少）
        disabledItems.forEach((item) =>
          this.$refs.tree.setChecked(item.id, true)
        );
        if (this.selectType === "org") this.enableAllNodes(this.treeData);
        // eslint-disable-next-line no-console
        console.log(
          `[SelectTreePanel] 清空 树重置耗时(setCheckedAll, 保留锁定${
            disabledItems.length
          }人, ${this.selectType}): ${(performance.now() - __tTree).toFixed(
            1
          )}ms`
        );
      };
```

替换为：

```js
      const resetTree = () => {
        // 方案甲：一次性全清（O(N)，无回溯），彻底消除逐个 setChecked 的 O(M²)
        this.$refs.tree.setCheckedAll(false);
        // setCheckedAll 不区分 disabled，会把锁定项也清掉，故把锁定项补勾回来（数量极少）
        disabledItems.forEach((item) =>
          this.$refs.tree.setChecked(this.getUniqueKey(item), true)
        );
        if (this.selectType === "org") this.enableAllNodes(this.treeData);
      };
```

### 改动 2-18：syncTreeCheckedKeys

搜索目标：

```js
    /** 同步已选项 ID 到树勾选状态 */
    syncTreeCheckedKeys() {
      const ids = this.selectedItems.map((item) => item.id);
      this.$refs.tree.setCheckedKeys(ids);
    },
```

替换为：

```js
    /** 同步已选项 ID 到树勾选状态（参数为 node-key 体系的唯一键） */
    syncTreeCheckedKeys() {
      const keys = this.selectedItems.map((item) => this.getUniqueKey(item));
      this.$refs.tree.setCheckedKeys(keys);
    },
```

### 改动 2-19：updateOrgDisabledByFilter 匹配集合

搜索目标：

```js
      const matched = this.getFilteredVisiblePersons();
      const matchedIdSet = new Set(matched.map((p) => p.id));
```

替换为：

```js
      const matched = this.getFilteredVisiblePersons();
      const matchedIdSet = new Set(matched.map((p) => this.getUniqueKey(p)));
```

### 改动 2-20：computeOrgMatchAndDisable

搜索目标：

```js
      if (node.type === "person") {
        return matchedIdSet.has(node.id);
      }
```

替换为：

```js
      if (node.type === "person") {
        return matchedIdSet.has(this.getUniqueKey(node));
      }
```

继续（org 禁用判断）：

```js
      if (!this.disabledIdSet.has(node.id) && node.disabled !== shouldDisable) {
```

替换为：

```js
      if (
        !this.disabledIdSet.has(this.getUniqueKey(node)) &&
        node.disabled !== shouldDisable
      ) {
```

### 改动 2-21：collectAndDisableDescendantOrgs

搜索目标：

```js
          if (this.isOrgNode(child)) {
            ids.add(child.id);
```

替换为：

```js
          if (this.isOrgNode(child)) {
            ids.add(this.getUniqueKey(child));
```

### 改动 2-22：enableAllNodes

搜索目标：

```js
      nodes.forEach((node) => {
        if (node.disabled && !this.disabledIdSet.has(node.id)) {
```

替换为：

```js
      nodes.forEach((node) => {
        if (node.disabled && !this.disabledIdSet.has(this.getUniqueKey(node))) {
```

### 改动 2-23：buildNodeMap

搜索目标：

```js
      for (const node of nodes) {
        this._nodeMap.set(node.id, node);
```

替换为：

```js
      for (const node of nodes) {
        this._nodeMap.set(this.getUniqueKey(node), node);
```

### 改动 2-24：findNodeById / _findNodeByIdRecursive（含 JSDoc）

搜索目标：

```js
    /**
     * 根据 ID 在树中查找原始节点（含 children 引用）
     *
     * ===== 优化项 3：O(n) 递归 → O(1) Map 查找 =====
     * loadData 时已构建 _nodeMap，绝大多数场景直接 Map.get 命中。
     * 仅在 _nodeMap 未就绪（极端边界）时回退到原递归实现，保证行为完全兼容。
     *
     * @param {Array} nodes 树根数据（兜底递归用）
     * @param {string} id 目标节点 ID
     * @returns {Object|null} 找到的节点引用，未找到返回 null
     */
    findNodeById(nodes, id) {
      // 优先走 Map 查找（O(1) 命中）
      if (this._nodeMap && this._nodeMap.has(id)) {
        return this._nodeMap.get(id);
      }
      // 兜底：原 O(n) 递归遍历（_nodeMap 未就绪或被外部清掉时）
      return this._findNodeByIdRecursive(nodes, id);
    },
```

替换为：

```js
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
```

继续（递归兜底实现）：

搜索目标：

```js
    _findNodeByIdRecursive(nodes, id) {
      if (!nodes) return null;
      for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
          const found = this._findNodeByIdRecursive(node.children, id);
```

替换为：

```js
    _findNodeByIdRecursive(nodes, uniqueKey) {
      if (!nodes) return null;
      for (const node of nodes) {
        if (this.getUniqueKey(node) === uniqueKey) return node;
        if (node.children) {
          const found = this._findNodeByIdRecursive(node.children, uniqueKey);
```

---

## 第三部分：迁移后自检清单

1. **node-key 一致**：`node-key="superIdAndUserId"` 与 `default-expanded-keys`、`checkedKeys`、`setChecked`、`setCheckedKeys` 使用同一 key 体系（已全部切换为 `getUniqueKey`）。
2. **对外输出不变**：`selectedItems` 仍保留 `id` 字段（addPersonToSelected / handlePersonCheck / doSelectAll 新增对象均带 `id: node.id` / `id: person.id`），confirm 返回格式与原来一致。
3. **编辑模式**：`initialData`（预填/锁定）经过 `getUniqueKey` 兼容——若正式项目 initialData 里有 `superIdAndUserId`（新数据）直接命中；旧数据缺该字段时兜底用 `id`。
4. **无残留埋点**：全文搜索 `performance.now`、`__t0`、`__tTree`、`临时埋点`、`__now` 应无结果（`assignPersonTypes` 里的"已为 N 名人员分配 perType（模拟数据）"日志是功能日志，可保留）。
5. **构建验证**：迁移后执行 `npm run build`（或 vue-cli-service build）确认编译通过；再用"同 copId 两人能否同时选中"、"id 缺失节点能否勾选"两个场景做冒烟测试。

## 附：gongyin 本次修改的文件清单

| 文件 | 改动 | 状态 |
|------|------|------|
| `src/components/SelectTreePanel/index.vue` | 需求 1：errorText prop（改动 1-1 / 1-2） | 已提交（commit 869af38） |
| `src/components/SelectTreePanel/PanelBody.vue` | 需求 2：唯一键改造 + 埋点清理（改动 2-1 ~ 2-24） | 工作区未提交 |

> 若正式项目与 gongyin 的 PanelBody.vue 行号/上下文有差异，以上"搜索目标 → 替换"的方式可按关键词定位；核心改动必须齐全的是：2-1（node-key）、2-4/2-5（归一化）、2-9~2-14（勾选/取消/全选/清空主链路）。
