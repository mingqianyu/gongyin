<template>
  <!--
    SelectTreePanel 组件 Demo / 使用说明页
    数据来源：src/components/SelectTreePanel/mockData.js（5 个部门 + 20 名员工）
    页面结构（供后续他人参考）：
      第一步 组件介绍
      第二步 组件参数介绍（Props / Events / Methods / 数据格式）
      第三步 使用方法（引入 / fetchApi / 字段映射 / 最小示例）
      第四步 组件使用示例（7 个完整可运行示例）
  -->
  <div class="demo-page">
    <!-- ===== 页头 ===== -->
    <div class="page-header">
      <div class="brand">
        <div class="brand-mark">STP</div>
        <div class="brand-info">
          <h1>SelectTreePanel 组件 Demo</h1>
          <p class="desc">通用穿梭框组件，支持「选人员」「选组织」两种模式，基于 vue-easy-tree 虚拟滚动，可承载 5000+ 节点。</p>
          <p class="desc">数据来源：本文件顶部内嵌的 <code>MOCK_TREE_DATA</code>（5 部门 / 20 人）　|　路由：<code>/select-tree-demo</code></p>
        </div>
      </div>
    </div>

    <!-- ===== 步骤导航（sticky） ===== -->
    <nav class="step-nav">
      <a
        v-for="(step, idx) in stepNav"
        :key="step.id"
        :href="'#' + step.id"
        class="step-nav-item"
      >
        <span class="step-no">{{ idx + 1 }}</span>
        <span class="step-label">{{ step.label }}</span>
      </a>
    </nav>

    <!-- ===================================================== -->
    <!-- 第一步：组件介绍                                       -->
    <!-- ===================================================== -->
    <section id="step-1" class="section">
      <h2 class="section-title"><span class="step-tag">第一步</span>组件介绍</h2>

      <h3 class="sub-title">1.1 功能定位</h3>
      <p class="para">
        <strong>SelectTreePanel</strong> 是一个通用的「左右两栏穿梭框」组件，左侧为可勾选的树形结构（组织 + 人员），右侧为已选项列表。组件内部封装了筛选、批量搜索、一键全选、上下级联动禁用、编辑模式预填等完整业务逻辑，调用方只需提供数据源（fetchApi）即可。
      </p>

      <h3 class="sub-title">1.2 主要特性</h3>
      <ul class="feature-list">
        <li><strong>双模式</strong>：<code>selectType="person"</code> 选人员 / <code>selectType="org"</code> 选组织，UI 与交互自动切换</li>
        <li><strong>虚拟滚动</strong>：基于 vue-easy-tree，5000+ 节点流畅渲染</li>
        <li><strong>批量搜索</strong>：工号 / 姓名混合检索，中英文逗号分隔，上限 50 个关键词</li>
        <li><strong>多维筛选</strong>：排班状态、计薪方式，配合搜索框综合过滤</li>
        <li><strong>搜索防抖</strong>：输入触发 lodash debounce 300ms，避免高频 filter</li>
        <li><strong>一键全选</strong>：仅选当前筛选后可见人员，上限 1000 人</li>
        <li><strong>编辑模式</strong>：<code>edit</code> 可改 / <code>edit-disabled</code> 锁定预填项</li>
        <li><strong>保存前校验</strong>：异步 validateApi，失败时显示红色提示 + 「下载」入口</li>
        <li><strong>下载入口可注入</strong>：<code>downloadApi</code> prop 接收函数引用，点击下载时由父组件接管逻辑，同时兼容 <code>@download</code> 事件</li>
        <li><strong>右侧虚拟滚动</strong>：已选列表超过 <code>virtualScrollThreshold</code>（默认 100）时自动启用虚拟滚动，仅 person 模式生效</li>
        <li><strong>两种渲染壳</strong>：<code>useDialog=true</code> 弹窗 / <code>useDialog=false</code> 嵌入式</li>
        <li><strong>筛选项可裁剪</strong>：<code>showPayStructure=false</code> 时隐藏计薪方式，剩余项自动等分</li>
        <li><strong>左侧筛选布局可配</strong>：<code>filterLayout</code> 字符串按顺序控制左侧筛选框显示与排列（对标 element-ui 的 <code>layout</code>）</li>
        <li><strong>人员类型筛选</strong>：内置「人员类型」下拉，按人员 <code>perType</code> 字段过滤（可通过 filterLayout 开关）</li>
        <li><strong>右侧已选筛选</strong>：<code>rightFilter=true</code> 开启右侧「姓名工号 / 排班 / 计薪方式」三条件筛选；有筛选时「清空」只清符合筛选条件的人员，全部条件为空时才清空全部</li>
      </ul>

      <h3 class="sub-title">1.3 典型使用场景</h3>
      <ul class="feature-list">
        <li>排班 / 考勤管理中选择参与员工</li>
        <li>权限分配时选择生效组织（自动覆盖下级）</li>
        <li>批量发薪、批量通知等需要多选人员的业务</li>
        <li>组织架构筛选 + 批量操作场景</li>
      </ul>

      <h3 class="sub-title">1.4 技术依赖</h3>
      <ul class="feature-list">
        <li><code>element-ui</code> ^2.15（Dialog / Input / Select / Button / Message）</li>
        <li><code>@wchbrad/vue-easy-tree</code> ^1.x（虚拟滚动树）</li>
        <li><code>lodash/debounce</code>（搜索防抖）</li>
      </ul>

      <h3 class="sub-title">1.5 文件结构</h3>
      <pre class="code-block">src/components/SelectTreePanel/
├── index.vue          # 主入口：Dialog 外壳 + footer + 校验流程
├── PanelBody.vue      # 左右两栏 UI + 全部业务逻辑
├── api.js             # 默认数据源（mock5000.json 或真实接口）
├── mockData.js        # 演示数据（5 部门 / 20 人）
├── mock5000.json      # 大数据量 mock（性能测试）
├── README.md          # 使用文档
└── DESIGN.md          # 设计方案</pre>
    </section>

    <!-- ===================================================== -->
    <!-- 第二步：组件参数介绍                                   -->
    <!-- ===================================================== -->
    <section id="step-2" class="section">
      <h2 class="section-title"><span class="step-tag">第二步</span>组件参数介绍</h2>

      <h3 class="sub-title">2.1 Props 参数</h3>
      <el-table
        :data="propsTable"
        border
        size="small"
        style="width:100%"
      >
        <el-table-column prop="name" label="参数名" width="160" />
        <el-table-column prop="type" label="类型" width="100" />
        <el-table-column prop="default" label="默认值" width="120" />
        <el-table-column prop="desc" label="说明" />
      </el-table>

      <h3 class="sub-title">2.2 Events 事件</h3>
      <el-table
        :data="eventsTable"
        border
        size="small"
        style="width:100%"
      >
        <el-table-column prop="name" label="事件名" width="180" />
        <el-table-column prop="params" label="参数" width="260" />
        <el-table-column prop="desc" label="触发时机" />
      </el-table>

      <h3 class="sub-title">2.3 Methods（通过 ref 调用）</h3>
      <el-table
        :data="methodsTable"
        border
        size="small"
        style="width:100%"
      >
        <el-table-column prop="name" label="方法名" width="180" />
        <el-table-column prop="params" label="参数" width="160" />
        <el-table-column prop="desc" label="说明" />
      </el-table>

      <h3 class="sub-title">2.4 树节点数据格式（fetchApi 返回值）</h3>
      <pre class="code-block">{{ treeNodeFormat }}</pre>

      <h3 class="sub-title">2.5 confirm 事件返回数据</h3>
      <pre class="code-block">{{ confirmReturnFormat }}</pre>
    </section>

    <!-- ===================================================== -->
    <!-- 第三步：使用方法                                       -->
    <!-- ===================================================== -->
    <section id="step-3" class="section">
      <h2 class="section-title"><span class="step-tag">第三步</span>使用方法</h2>

      <h3 class="sub-title">3.1 引入组件</h3>
      <pre class="code-block">import SelectTreePanel from '@/components/SelectTreePanel/index.vue'

export default {
  components: { SelectTreePanel }
}</pre>

      <h3 class="sub-title">3.2 准备数据源（fetchApi）</h3>
      <p class="para"><code>fetchApi</code> 是必传的函数，签名 <code>(params) =&gt; Promise&lt;TreeNode[]&gt;</code>。组件在初始化时调用一次以加载树数据。</p>
      <pre class="code-block">methods: {
  fetchPersonTree() {
    // 真实接口示例
    return api.getEmpTree().then(res =&gt; res.data.data || [])
  }
}</pre>

      <h3 class="sub-title">3.3 完整最小示例</h3>
      <pre class="code-block">&lt;template&gt;
  &lt;div&gt;
    &lt;el-button @click="showDialog = true"&gt;选择人员&lt;/el-button&gt;
    &lt;SelectTreePanel
      :visible.sync="showDialog"
      select-type="person"
      :fetch-api="fetchPersonTree"
      @confirm="handleConfirm"
    /&gt;
  &lt;/div&gt;
&lt;/template&gt;

&lt;script&gt;
import SelectTreePanel from '@/components/SelectTreePanel/index.vue'
export default {
  components: { SelectTreePanel },
  data() {
    return { showDialog: false }
  },
  methods: {
    fetchPersonTree() {
      return api.getEmpTree().then(res =&gt; res.data.data || [])
    },
    handleConfirm(items) {
      console.log('选中数据:', items)
    }
  }
}
&lt;/script&gt;</pre>

      <h3 class="sub-title">3.4 性能建议</h3>
      <ul class="feature-list">
        <li>大数据量场景不要用 <code>v-model</code> 双向绑定已选数组，会触发父组件对大数组的响应式追踪</li>
        <li>嵌入式模式下，把 change 接收到的数组放在普通属性（如 <code>this._currentSelection</code>），轻量值才放 reactive data</li>
        <li>fetchApi 返回的数据已经会被组件深拷贝处理（org 模式下 stripPersons），无需自己再拷贝</li>
      </ul>
    </section>

    <!-- ===================================================== -->
    <!-- 第四步：组件使用示例                                   -->
    <!-- ===================================================== -->
    <section id="step-4" class="section">
      <h2 class="section-title"><span class="step-tag">第四步</span>组件使用示例</h2>

      <!-- 示例 1：基础选人员 -->
      <div class="example">
        <h3 class="sub-title">示例 1：基础用法 - 选人员</h3>
        <p class="hint">默认 add 模式，弹窗内可勾选人员，保存后通过 @confirm 拿到结果数组。</p>
        <el-button
          type="primary"
          size="small"
          @click="demo1.visible = true"
        >打开「选择人员」</el-button>
        <pre class="code-block">{{ demo1.code }}</pre>
        <ResultArea
          :result="demo1.result"
          title="示例 1 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo1.visible"
          select-type="person"
          :fetch-api="fetchPersonTree"
          @confirm="items => demo1.result = items"
        />
      </div>

      <!-- 示例 2：基础选组织 -->
      <div class="example">
        <h3 class="sub-title">示例 2：基础用法 - 选组织</h3>
        <p class="hint">勾选某组织 = 该组织 + 所有下级组织生效，下级会自动禁用避免重复勾选。</p>
        <el-button
          type="success"
          size="small"
          @click="demo2.visible = true"
        >打开「选择组织」</el-button>
        <pre class="code-block">{{ demo2.code }}</pre>
        <ResultArea
          :result="demo2.result"
          title="示例 2 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo2.visible"
          select-type="org"
          title="选择生效组织"
          :fetch-api="fetchOrgTree"
          @confirm="items => demo2.result = items"
        />
      </div>

      <!-- 示例 3：编辑模式（可修改） -->
      <div class="example">
        <h3 class="sub-title">示例 3：编辑模式 - 可修改 (edit)</h3>
        <p class="hint">预填 2 名员工到右侧，用户可继续添加或删除，不锁定。</p>
        <el-button
          type="warning"
          size="small"
          @click="demo3.visible = true"
        >打开「编辑模式」</el-button>
        <pre class="code-block">{{ demo3.code }}</pre>
        <ResultArea
          :result="demo3.result"
          title="示例 3 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo3.visible"
          select-type="person"
          edit-mode="edit"
          :initial-data="demo3.initialData"
          :fetch-api="fetchPersonTree"
          @confirm="items => demo3.result = items"
        />
      </div>

      <!-- 示例 4：编辑模式（禁用） -->
      <div class="example">
        <h3 class="sub-title">示例 4：编辑模式 - 禁用 (edit-disabled)</h3>
        <p class="hint">预填项锁定，用户不能取消勾选 / 不能删除，只能新增其他人员。</p>
        <el-button
          type="warning"
          size="small"
          @click="demo4.visible = true"
        >打开「禁用模式」</el-button>
        <pre class="code-block">{{ demo4.code }}</pre>
        <ResultArea
          :result="demo4.result"
          title="示例 4 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo4.visible"
          select-type="person"
          edit-mode="edit-disabled"
          :initial-data="demo4.initialData"
          :fetch-api="fetchPersonTree"
          @confirm="items => demo4.result = items"
        />
      </div>

      <!-- 示例 5：保存前校验 -->
      <div class="example">
        <h3 class="sub-title">示例 5：保存前校验 (validateApi + downloadApi)</h3>
        <p class="hint">本例校验逻辑：选中人数必须 ≥ 2 人，否则左下角红色提示。点击「下载」通过 <code>:download-api</code> prop 传入函数引用（推荐方式，与 <code>@download</code> 事件二选一）。</p>
        <el-button
          type="danger"
          size="small"
          @click="demo5.visible = true"
        >打开「带校验」</el-button>
        <pre class="code-block">{{ demo5.code }}</pre>
        <ResultArea
          :result="demo5.result"
          title="示例 5 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo5.visible"
          select-type="person"
          :fetch-api="fetchPersonTree"
          :validate-api="validateAtLeastTwo"
          :download-api="handleDownload"
          @confirm="items => demo5.result = items"
        />
      </div>

      <!-- 示例 6：隐藏「计薪方式」筛选 -->
      <div class="example">
        <h3 class="sub-title">示例 6：隐藏「计薪方式」筛选 (showPayStructure)</h3>
        <p class="hint">传 <code>:show-pay-structure="false"</code> 时计薪方式下拉不渲染，「搜索 + 排班状态」自动等分整行。</p>
        <el-button
          type="info"
          size="small"
          @click="demo6.visible = true"
        >打开「无计薪方式」</el-button>
        <pre class="code-block">{{ demo6.code }}</pre>
        <ResultArea
          :result="demo6.result"
          title="示例 6 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo6.visible"
          select-type="person"
          :show-pay-structure="false"
          :fetch-api="fetchPersonTree"
          @confirm="items => demo6.result = items"
        />
      </div>

      <!-- 示例 7：嵌入式模式 -->
      <div class="example">
        <h3 class="sub-title">示例 7：嵌入式模式 (useDialog=false)</h3>
        <p class="hint">不使用 Dialog 包裹，组件直接嵌入页面。挂载后自动加载数据，change 事件实时拿到选中项。</p>
        <pre class="code-block">{{ demo7.code }}</pre>
        <div class="embed-wrap">
          <SelectTreePanel
            :use-dialog="false"
            select-type="person"
            :fetch-api="fetchPersonTree"
            @change="items => demo7.result = items"
          />
        </div>
        <p class="hint">嵌入式模式实时选中：<strong>{{ demo7.result.length }}</strong> 人</p>
      </div>

      <!-- 示例 8：自定义左侧筛选布局 filterLayout -->
      <div class="example">
        <h3 class="sub-title">示例 8：自定义左侧筛选布局 (filterLayout)</h3>
        <p class="hint">
          <code>filterLayout</code> 用逗号分隔的字符串按顺序控制左侧筛选框（对标 element-ui 的 <code>layout</code>）。
          本例传 <code>filter-layout="name, personType"</code>，左侧只显示「搜索框 + 人员类型」两项，且人员类型排在搜索框右侧。
        </p>
        <el-button
          type="primary"
          size="small"
          @click="demo8.visible = true"
        >打开「自定义筛选布局」</el-button>
        <pre class="code-block">{{ demo8.code }}</pre>
        <ResultArea
          :result="demo8.result"
          title="示例 8 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo8.visible"
          select-type="person"
          filter-layout="name, personType"
          :fetch-api="fetchPersonTree"
          @confirm="items => demo8.result = items"
        />
      </div>

      <!-- 示例 9：开启右侧已选筛选 rightFilter -->
      <div class="example">
        <h3 class="sub-title">示例 9：开启右侧已选筛选 (rightFilter)</h3>
        <p class="hint">
          <code>rightFilter</code> 默认 <code>false</code> 不展示右侧筛选框。传 <code>:right-filter="true"</code> 后，
          右侧已选列表顶部出现三个筛选条件：<strong>姓名/工号</strong>（中英文逗号分隔，最多 50 个）、<strong>排班状态</strong>、<strong>计薪方式</strong>（计薪与左侧一致受 <code>showPayStructure</code> 控制）。
          三条件叠加过滤已选人员；此时点击「清空」只清除<strong>符合筛选条件</strong>的人员，只有所有筛选条件都为空时才清空全部。
          建议先勾选多名人员，再在右侧组合筛选体验。
        </p>
        <el-button
          type="success"
          size="small"
          @click="demo9.visible = true"
        >打开「右侧可筛选」</el-button>
        <pre class="code-block">{{ demo9.code }}</pre>
        <ResultArea
          :result="demo9.result"
          title="示例 9 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo9.visible"
          select-type="person"
          :right-filter="true"
          :fetch-api="fetchPersonTree"
          @confirm="items => demo9.result = items"
        />
      </div>

      <!-- 示例 10：以 id 作为唯一标识 useIdAsKey -->
      <div class="example">
        <h3 class="sub-title">示例 10：以 id 作为唯一标识 (useIdAsKey)</h3>
        <p class="hint">
          默认 <code>false</code> 时组件以 <code>superIdAndUserId</code> 作为唯一标识；
          传 <code>:use-id-as-key="true"</code> 后改为以 <code>id</code> 作为唯一标识。
          适用于<strong>后端未存储 superIdAndUserId</strong>、编辑时只回传 <code>{ id, copId, name, type }</code> 的场景——
          此时预填数据与树节点的键体系一致，已选人员/部门才能正确复现。
          前提：<code>id</code> 在整棵树内（人员 + 部门）唯一。
        </p>
        <el-button
          type="success"
          size="small"
          @click="demo10.visible = true"
        >打开「id 作为唯一标识」</el-button>
        <pre class="code-block">{{ demo10.code }}</pre>
        <ResultArea
          :result="demo10.result"
          title="示例 10 选中结果"
        />
        <SelectTreePanel
          :visible.sync="demo10.visible"
          select-type="person"
          edit-mode="edit"
          :use-id-as-key="true"
          :initial-data="demo10.initialData"
          :fetch-api="fetchPersonTree"
          @confirm="items => demo10.result = items"
        />
      </div>
    </section>
  </div>
</template>

<script>
import SelectTreePanel from '@/components/SelectTreePanel/index.vue'

/**
 * 内嵌的演示数据（与 src/components/SelectTreePanel/mockData.js 同步）
 * - 5 个部门 + 20 名员工
 * - 字段已对齐组件内部约定：jobNo / classManagerId / payStructure
 * - 内嵌而非 import，方便本 demo 单文件可读、可拷贝到其他项目快速试用
 */
const MOCK_TREE_DATA = [
  {
    copId: 'root_001', name: '总公司', id: 'root_001', superId: '', superIdAndUserId: 'root_001', type: 'org', orgFullName: '总公司', disabled: null, con: '',
    children: [
      {
        copId: 'dept_tech', name: '技术研发部', id: 'dept_tech', superId: 'root_001', superIdAndUserId: 'root_001dept_tech', type: 'org', orgFullName: '总公司>技术研发部', disabled: null, con: '',
        children: [
          { copId: 'p_001', name: '张三', id: 'p_001', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001', type: 'person', jobNo: 'EMP1001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_002', name: '李四', id: 'p_002', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_002', type: 'person', jobNo: 'EMP1002', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_003', name: '王五', id: 'p_003', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_003', type: 'person', jobNo: 'EMP1003', classManagerId: '', payStructure: '60010001' },
          { copId: 'p_004', name: '赵六', id: 'p_004', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_004', type: 'person', jobNo: 'EMP1004', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_005', name: '孙七', id: 'p_005', superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_005', type: 'person', jobNo: 'EMP1005', classManagerId: '1', payStructure: '60010001' }
        ]
      },
      {
        copId: 'dept_product', name: '产品设计部', id: 'dept_product', superId: 'root_001', superIdAndUserId: 'root_001dept_product', type: 'org', orgFullName: '总公司>产品设计部', disabled: null, con: '',
        children: [
          { copId: 'p_006', name: '周八', id: 'p_006', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_006', type: 'person', jobNo: 'EMP2001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_007', name: '吴九', id: 'p_007', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_007', type: 'person', jobNo: 'EMP2002', classManagerId: '', payStructure: '60010001' },
          { copId: 'p_008', name: '郑十', id: 'p_008', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_008', type: 'person', jobNo: 'EMP2003', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_009', name: '陈一一', id: 'p_009', superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_009', type: 'person', jobNo: 'EMP2004', classManagerId: '1', payStructure: '60010001' }
        ]
      },
      {
        copId: 'dept_market', name: '市场营销部', id: 'dept_market', superId: 'root_001', superIdAndUserId: 'root_001dept_market', type: 'org', orgFullName: '总公司>市场营销部', disabled: null, con: '',
        children: [
          { copId: 'p_010', name: '林二二', id: 'p_010', superId: 'dept_market', superIdAndUserId: 'root_001dept_marketp_010', type: 'person', jobNo: 'EMP3001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_011', name: '黄三三', id: 'p_011', superId: 'dept_market', superIdAndUserId: 'root_001dept_marketp_011', type: 'person', jobNo: 'EMP3002', classManagerId: '', payStructure: '60010001' },
          { copId: 'p_012', name: '刘四四', id: 'p_012', superId: 'dept_market', superIdAndUserId: 'root_001dept_marketp_012', type: 'person', jobNo: 'EMP3003', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_013', name: '杨五五', id: 'p_013', superId: 'dept_market', superIdAndUserId: 'root_001dept_marketp_013', type: 'person', jobNo: 'EMP3004', classManagerId: '1', payStructure: '60010001' }
        ]
      },
      {
        copId: 'dept_hr', name: '人力资源部', id: 'dept_hr', superId: 'root_001', superIdAndUserId: 'root_001dept_hr', type: 'org', orgFullName: '总公司>人力资源部', disabled: null, con: '',
        children: [
          { copId: 'p_014', name: '朱六六', id: 'p_014', superId: 'dept_hr', superIdAndUserId: 'root_001dept_hrp_014', type: 'person', jobNo: 'EMP4001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_015', name: '秦七七', id: 'p_015', superId: 'dept_hr', superIdAndUserId: 'root_001dept_hrp_015', type: 'person', jobNo: 'EMP4002', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_016', name: '许八八', id: 'p_016', superId: 'dept_hr', superIdAndUserId: 'root_001dept_hrp_016', type: 'person', jobNo: 'EMP4003', classManagerId: '', payStructure: '60010001' }
        ]
      },
      {
        copId: 'dept_finance', name: '财务部', id: 'dept_finance', superId: 'root_001', superIdAndUserId: 'root_001dept_finance', type: 'org', orgFullName: '总公司>财务部', disabled: null, con: '',
        children: [
          { copId: 'p_017', name: '何九九', id: 'p_017', superId: 'dept_finance', superIdAndUserId: 'root_001dept_financep_017', type: 'person', jobNo: 'EMP5001', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_018', name: '吕零零', id: 'p_018', superId: 'dept_finance', superIdAndUserId: 'root_001dept_financep_018', type: 'person', jobNo: 'EMP5002', classManagerId: '1', payStructure: '60010002' },
          { copId: 'p_019', name: '施一一', id: 'p_019', superId: 'dept_finance', superIdAndUserId: 'root_001dept_financep_019', type: 'person', jobNo: 'EMP5003', classManagerId: '', payStructure: '60010001' },
          { copId: 'p_020', name: '张二二', id: 'p_020', superId: 'dept_finance', superIdAndUserId: 'root_001dept_financep_020', type: 'person', jobNo: 'EMP5004', classManagerId: '1', payStructure: '60010002' }
        ]
      }
    ]
  }
]

/**
 * 本地子组件：选中结果展示表格
 * 提取出来避免 7 个示例重复写 el-table
 */
const ResultArea = {
  name: 'ResultArea',
  props: {
    result: { type: Array, default: () => [] },
    title: { type: String, default: '选中结果' }
  },
  template: `
    <div v-if="result.length > 0" class="result-area">
      <h4>{{ title }}（共 {{ result.length }} 项）</h4>
      <el-table :data="result" border size="mini" style="width:100%">
        <el-table-column prop="id" label="ID" width="120" />
        <el-table-column prop="name" label="名称" width="100" />
        <el-table-column prop="type" label="类型" width="70" />
        <el-table-column prop="jobNo" label="工号" width="100" />
        <el-table-column prop="classManagerId" label="排班" width="70" />
        <el-table-column prop="payStructure" label="计薪" width="100" />
        <el-table-column prop="orgFullName" label="组织全名" />
      </el-table>
    </div>
  `
}

export default {
  name: 'SelectTreeDemo',
  components: { SelectTreePanel, ResultArea },
  data() {
    return {
      // ===== 步骤导航锚点 =====
      stepNav: [
        { id: 'step-1', label: '组件介绍' },
        { id: 'step-2', label: '组件参数介绍' },
        { id: 'step-3', label: '使用方法' },
        { id: 'step-4', label: '组件使用示例' }
      ],

      // ===== 文档表格数据 =====
      propsTable: [
        { name: 'visible', type: 'Boolean', default: 'false', desc: '弹窗显隐，支持 .sync 修饰符' },
        { name: 'selectType', type: 'String', default: "'person'", desc: "'person' 选人员 | 'org' 选组织" },
        { name: 'useDialog', type: 'Boolean', default: 'true', desc: 'false 为嵌入式模式（不带 Dialog）' },
        { name: 'editMode', type: 'String', default: "'add'", desc: "'add' 新增 / 'edit' 可修改 / 'edit-disabled' 禁用" },
        { name: 'initialData', type: 'Array', default: '[]', desc: '预填数据，格式同 confirm 事件返回值' },
        { name: 'dialogWidth', type: 'String', default: "'860px'", desc: '弹窗宽度' },
        { name: 'title', type: 'String', default: "''", desc: '弹窗标题，为空时根据 selectType 自动设置' },
        { name: 'fetchApi', type: 'Function', default: 'null', desc: '数据源 (params) => Promise<TreeNode[]>，为空时用默认接口' },
        { name: 'validateApi', type: 'Function', default: 'null', desc: '保存前校验 (items) => Promise<boolean>，false 阻断' },
        { name: 'downloadApi', type: 'Function', default: 'null', desc: '下载处理 (items) => void，传函数引用；与 @download 二选一' },
        { name: 'maxCount', type: 'Number', default: '0', desc: '最大可选数量，0 不限制' },
        { name: 'showPayStructure', type: 'Boolean', default: 'true', desc: '是否显示「计薪方式」筛选项，false 时另两项等分整行' },
        { name: 'filterLayout', type: 'String', default: "'name, personType, classManagerId, payStructure'", desc: "左侧筛选布局，逗号分隔按顺序渲染；可选 key：name(搜索)/personType(人员类型)/classManagerId(排班)/payStructure(计薪)" },
        { name: 'rightFilter', type: 'Boolean', default: 'false', desc: '是否显示右侧「已选人员」筛选框，默认不展示；开启后可按姓名/工号、排班状态、计薪方式三条件筛选已选人员，并支持只清空符合筛选条件的人员' },
        { name: 'useIdAsKey', type: 'Boolean', default: 'false', desc: "唯一标识字段：false 用 superIdAndUserId（默认）| true 用 id。后端未存储 superIdAndUserId、编辑只回传 { id, copId, name, type } 时需传 true，否则已选项无法复现；前提是 id 在整棵树内唯一" },
        { name: 'virtualScrollThreshold', type: 'Number', default: '100', desc: '已选列表虚拟滚动阈值，person 模式且 >= 此值时启用' },
        { name: 'asyncThreshold', type: 'Number', default: '50', desc: '全选/清空异步阈值，>= 此值时走 loading 遮罩异步路径' },
        { name: 'selectAllLimit', type: 'Number', default: '1000', desc: '一键全选人数上限，超过提示不执行' },
        { name: 'minLoadingDuration', type: 'Number', default: '400', desc: 'loading 遮罩最短持续时间(ms)' }
      ],
      eventsTable: [
        { name: 'update:visible', params: '(Boolean)', desc: '弹窗关闭时（配合 .sync）' },
        { name: 'confirm', params: '(items: Array)', desc: '点击保存且校验通过时' },
        { name: 'cancel', params: '—', desc: '点击取消时' },
        { name: 'change', params: '(items: Array)', desc: '选中项变化（实时）' },
        { name: 'download', params: '(items: Array)', desc: '校验失败时点击「下载」按钮' }
      ],
      methodsTable: [
        { name: 'getSelected()', params: '—', desc: '获取当前已选项数组' },
        { name: 'reset()', params: '—', desc: '清空所有选中状态' }
      ],
      // ===== 数据格式示例（字符串）=====
      treeNodeFormat: `{
  id: 'dept_tech',                 // 节点唯一 ID
  copId: 'dept_tech',              // 业务 ID
  name: '技术研发部',                // 显示名称
  type: 'org',                     // 'org' 组织 | 'person' 人员
  superId: 'root_001',             // 父级 ID
  orgFullName: '总公司>技术研发部',   // 组织全路径（仅组织节点）
  children: [...],                 // 子节点（递归）

  // ==== 人员节点扩展字段 ====
  jobNo: 'EMP1001',                // 工号
  classManagerId: '1',             // 排班：有值=已排班 | 空=未排班
  payStructure: '60010001',        // 计薪：'60010001'=时薪 | '60010002'=月薪
  perType: '50010002'              // 人员类型：对应人员类型下拉的 CODEITEMID（无则不参与类型筛选）
}`,
      confirmReturnFormat: `// 选人员模式
[
  {
    id: 'p_001', copId: 'p_001', name: '张三', type: 'person',
    superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001',
    jobNo: 'EMP1001', classManagerId: '1', payStructure: '60010001',
    disabled: false
  }
]

// 选组织模式（不含 children）
[
  {
    id: 'dept_tech', copId: 'dept_tech', name: '技术研发部', type: 'org',
    superId: 'root_001', orgFullName: '总公司>技术研发部',
    disabled: false
  }
]`,

      // ===== 各示例的状态 =====
      demo1: {
        visible: false,
        result: [],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  :fetch-api="fetchPersonTree"
  @confirm="items => result = items"
/>`
      },
      demo2: {
        visible: false,
        result: [],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="org"
  title="选择生效组织"
  :fetch-api="fetchOrgTree"
  @confirm="items => result = items"
/>`
      },
      demo3: {
        visible: false,
        result: [],
        // 预填 2 名员工，字段已按组件内部约定映射
        initialData: [
          {
            id: 'p_001', copId: 'p_001', name: '张三', type: 'person',
            superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001',
            jobNo: 'EMP1001', classManagerId: '1', payStructure: '60010002'
          },
          {
            id: 'p_006', copId: 'p_006', name: '周八', type: 'person',
            superId: 'dept_product', superIdAndUserId: 'root_001dept_productp_006',
            jobNo: 'EMP2001', classManagerId: '1', payStructure: '60010002'
          }
        ],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  edit-mode="edit"
  :initial-data="existingData"
  :fetch-api="fetchPersonTree"
  @confirm="items => result = items"
/>`
      },
      demo4: {
        visible: false,
        result: [],
        initialData: [
          {
            id: 'p_001', copId: 'p_001', name: '张三', type: 'person',
            superId: 'dept_tech', superIdAndUserId: 'root_001dept_techp_001',
            jobNo: 'EMP1001', classManagerId: '1', payStructure: '60010002'
          }
        ],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  edit-mode="edit-disabled"
  :initial-data="existingData"
  :fetch-api="fetchPersonTree"
  @confirm="items => result = items"
/>`
      },
      demo5: {
        visible: false,
        result: [],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  :fetch-api="fetchPersonTree"
  :validate-api="validateAtLeastTwo"
  :download-api="handleDownload"
  @confirm="items => result = items"
/>`
      },
      demo6: {
        visible: false,
        result: [],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  :show-pay-structure="false"
  :fetch-api="fetchPersonTree"
  @confirm="items => result = items"
/>`
      },
      demo7: {
        result: [],
        code: `<SelectTreePanel
  :use-dialog="false"
  select-type="person"
  :fetch-api="fetchPersonTree"
  @change="items => result = items"
/>`
      },
      demo8: {
        visible: false,
        result: [],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  filter-layout="name, personType"
  :fetch-api="fetchPersonTree"
  @confirm="items => result = items"
/>`
      },
      demo9: {
        visible: false,
        result: [],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  :right-filter="true"
  :fetch-api="fetchPersonTree"
  @confirm="items => result = items"
/>`
      },
      demo10: {
        visible: false,
        result: [],
        // 模拟后端实际返回：只存了 id / copId / name / type，没有 superIdAndUserId
        initialData: [
          { id: 'p_001', copId: 'p_001', name: '张三', type: 'person' },
          { id: 'p_006', copId: 'p_006', name: '周八', type: 'person' }
        ],
        code: `<SelectTreePanel
  :visible.sync="showDialog"
  select-type="person"
  edit-mode="edit"
  :use-id-as-key="true"
  :initial-data="existingData"
  :fetch-api="fetchPersonTree"
  @confirm="items => result = items"
/>`
      }
    }
  },
  methods: {
    /**
     * 选人员模式数据源
     * 使用本文件顶部内嵌的 MOCK_TREE_DATA，字段已对齐组件内部约定，深拷贝后返回避免被组件修改污染原引用
     */
    fetchPersonTree() {
      return Promise.resolve(JSON.parse(JSON.stringify(MOCK_TREE_DATA)))
    },

    /** 选组织模式数据源：同上，组件会自己 stripPersons 剔除人员节点 */
    fetchOrgTree() {
      return Promise.resolve(JSON.parse(JSON.stringify(MOCK_TREE_DATA)))
    },

    /** 示例 5 校验：至少选 2 人才允许保存 */
    validateAtLeastTwo(items) {
      return Promise.resolve(items.length >= 2)
    },

    /** 示例 5 下载回调 */
    handleDownload(items) {
      this.$message.success(`触发下载，当前选中 ${items.length} 人（实际项目改为接口调用）`)
    }
  }
}
</script>

<style lang="less" scoped>
.demo-page {
  padding: 24px 32px 60px;
  max-width: 1200px;
  margin: 0 auto;
  background: #fafbfc;
  min-height: 100vh;
}
.page-header {
  padding: 24px;
  border-radius: 8px;
  margin-bottom: 16px;
  background: linear-gradient(135deg, #e9132b 0%, #ff5566 100%);
  color: #fff;
  box-shadow: 0 4px 16px rgba(233, 19, 43, 0.18);
  .brand {
    display: flex;
    align-items: center;
    gap: 18px;
  }
  .brand-mark {
    flex-shrink: 0;
    width: 56px;
    height: 56px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 16px;
    letter-spacing: 1px;
  }
  .brand-info { flex: 1; min-width: 0; }
  h1 {
    margin: 0 0 6px;
    font-size: 22px;
    color: #fff;
    font-weight: 600;
  }
  .desc {
    margin: 4px 0;
    font-size: 13px;
    color: rgba(255, 255, 255, 0.92);
    code {
      background: rgba(255, 255, 255, 0.2);
      padding: 2px 6px;
      border-radius: 3px;
      font-family: Menlo, Consolas, monospace;
      color: #fff;
      font-size: 12px;
    }
  }
}
.step-nav {
  // sticky 顶部，避免长页面里找不到锚点
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  gap: 8px;
  padding: 10px 16px;
  margin-bottom: 16px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(8px);
  border: 1px solid #e5e8ed;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  .step-nav-item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-radius: 20px;
    background: #f4f6f8;
    color: #444956;
    text-decoration: none;
    font-size: 13px;
    transition: all 0.2s;
    &:hover {
      background: #fde7ea;
      color: #e9132b;
      transform: translateY(-1px);
    }
  }
  .step-no {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #e9132b;
    color: #fff;
    font-size: 12px;
    font-weight: 600;
  }
}
.section {
  background: #fff;
  border: 1px solid #e5e8ed;
  border-radius: 6px;
  padding: 20px 24px;
  margin-bottom: 20px;
}
.section-title {
  display: flex;
  align-items: center;
  margin: 0 0 16px;
  font-size: 18px;
  color: #1f2329;
  border-left: 4px solid #e9132b;
  padding-left: 10px;
  line-height: 1.4;
  .step-tag {
    display: inline-block;
    background: #e9132b;
    color: #fff;
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 3px;
    margin-right: 10px;
  }
}
.sub-title {
  margin: 18px 0 8px;
  font-size: 14px;
  color: #1f2329;
  font-weight: 600;
}
.para {
  margin: 8px 0;
  font-size: 13px;
  color: #444;
  line-height: 1.7;
  code {
    background: #f4f6f8;
    padding: 2px 6px;
    border-radius: 3px;
    font-family: Menlo, Consolas, monospace;
    color: #c7254e;
    font-size: 12px;
  }
}
.feature-list {
  margin: 8px 0 12px;
  padding-left: 22px;
  li {
    line-height: 1.9;
    font-size: 13px;
    color: #444;
    code {
      background: #f4f6f8;
      padding: 1px 6px;
      border-radius: 3px;
      font-family: Menlo, Consolas, monospace;
      color: #c7254e;
      font-size: 12px;
    }
  }
}
.example {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px dashed #e5e8ed;
  &:first-child {
    margin-top: 0;
    padding-top: 0;
    border-top: none;
  }
}
.hint {
  margin: 6px 0 12px;
  color: #666;
  font-size: 13px;
  code {
    background: #f4f6f8;
    padding: 1px 6px;
    border-radius: 3px;
    font-family: Menlo, Consolas, monospace;
    color: #c7254e;
    font-size: 12px;
  }
}
.code-block {
  background: #2d2d2d;
  color: #f8f8f2;
  padding: 14px 16px;
  border-radius: 4px;
  font-family: Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  overflow-x: auto;
  margin: 12px 0;
  white-space: pre;
}
.result-area {
  margin-top: 12px;
  h4 {
    margin: 0 0 8px;
    font-size: 13px;
    color: #444;
  }
}
.embed-wrap {
  margin-top: 12px;
  padding: 12px;
  background: #fff;
  border: 1px solid #e5e8ed;
  border-radius: 4px;
}
</style>
