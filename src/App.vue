<template>
  <div class="p-4">
    <h2 class="text-xl font-bold mb-4">PrimeVue 可編輯 Tree（四個欄位 + 拖曳 + 自動儲存）</h2>

    <Toast />

    <div class="card">
      <Tree
        v-model:value="nodes"
        :draggableNodes="true"
        :droppableNodes="true"
        :nodeKey="'key'"
        @node-drop="onNodeDrop"
        class="p-2"
      >
        <template #default="{ node, index }">
          <div class="flex align-items-center gap-2 w-full node-container">
            <div class="flex-1 node-fields">
              <div class="flex gap-2 mb-1">
                <InputText
                  v-model="node.field1.value"
                  placeholder="變數名稱"
                  v-if="node.field1.visible"
                  class="field-input text-like"
                  @input="onFieldChange(node)"
                />
                <InputText
                  v-model="node.field2.value"
                  v-if="node.field2.visible"
                  placeholder="欄位中文"
                  class="field-input text-like"
                  @input="onFieldChange(node)"
                />
                <InputText
                  v-model="node.field3.value"
                  placeholder="資料型態"
                  v-if="node.field3.visible"
                  class="field-input text-like"
                  @input="onFieldChange(node)"
                />
                <InputText
                  v-model="node.field4.value"
                  placeholder="資料內容"
                  v-if="node.field4.visible"
                  class="field-input text-like"
                  @input="onFieldChange(node)"
                />
              </div>
            </div>

            <div class="flex gap-1">
              <Button icon="pi pi-plus" size="small" text @click="addChild(node)" />
              <Button icon="pi pi-trash" size="small" text severity="danger" @click="deleteNode(node)" />
            </div>
          </div>
        </template>
      </Tree>
    </div>

    <div class="mt-4">
      <Button label="Reload from server" icon="pi pi-refresh" @click="loadTree" />
      <Button label="Save entire tree now" icon="pi pi-save" class="ml-2" @click="saveEntireTree" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useToast } from 'primevue/usetoast'

// util: 產生唯一 id
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`

// debounce 實作（ms）
function debounce(fn, wait = 800) {
  let t = null
  return (...args) => {
    if (t) clearTimeout(t)
    t = setTimeout(() => {
      fn(...args)
      t = null
    }, wait)
  }
}

const toast = useToast()

const nodes = ref([]) // tree data
const API_BASE = 'http://localhost:3001' // json-server port

// 取得顯示標籤（優先使用 field1，否則使用 label）
function getDisplayLabel(node) {
  return node.field1 || node.label || '未命名節點'
}

// 確保節點有四個欄位的預設值
function ensureNodeFields(node) {
  if (!node.field1) node.field1 = ''
  if (!node.field2) node.field2 = ''
  if (!node.field3) node.field3 = ''
  if (!node.field4) node.field4 = ''
  if (!node.label) node.label = node.field1 || '新節點'
  return node
}

// 遞迴確保所有節點都有欄位
function ensureAllNodesFields(nodes) {
  nodes.forEach(node => {
    ensureNodeFields(node)
    if (node.children && node.children.length > 0) {
      ensureAllNodesFields(node.children)
    }
  })
}

// 欄位變更時觸發
function onFieldChange(node) {
  // 更新 label 為 field1（如果 field1 有值）
  if (node.field1) {
    node.label = node.field1
  }
  debouncedSaveEntireTree()
}

// 載入 tree
async function loadTree() {
  try {
    const res = await axios.get(`${API_BASE}/tree`)
    nodes.value = res.data
    console.log("nodes.value", JSON.parse(JSON.stringify(nodes.value)))
    ensureAllNodesFields(nodes.value)
    console.log(11111)
    toast.add({ severity: 'success', summary: 'Loaded', detail: 'Tree loaded from server', life: 1200 })
    console.log(22222)
  } catch (err) {
    console.error(err)
    toast.add({ severity: 'error', summary: 'Error', detail: 'Cannot load tree (is json-server running?)', life: 3000 })
    // fallback 初始
    if (!nodes.value.length) {
      nodes.value = [
        { 
          key: '0', 
          label: 'Root',
          field1: '',
          field2: '',
          field3: '',
          field4: '',
          children: [
            { 
              key: '0-0', 
              label: 'Child 1',
              field1: '欄位1-1',
              field2: '欄位1-2',
              field3: '欄位1-3',
              field4: '欄位1-4'
            }, 
            { 
              key: '0-1', 
              label: 'Child 2',
              field1: '欄位2-1',
              field2: '欄位2-2',
              field3: '欄位2-3',
              field4: '欄位2-4'
            }
          ] 
        }
      ]
    }
  }
}

// 新增子節點
function addChild(node) {
  if (!node.children) node.children = []
  const newKey = `${node.key}-${node.children.length}-${uid()}`
  const newNode = {
    key: newKey,
    label: 'New Node',
    field1: '',
    field2: '',
    field3: '',
    field4: ''
  }
  node.children.push(newNode)
  debouncedSaveEntireTree()
  toast.add({ severity: 'success', summary: '已新增', detail: '已新增子節點', life: 1000 })
}

// 刪除節點（遞迴）
function deleteNode(targetNode) {
  const removeRecursively = (arr) => {
    const idx = arr.findIndex(n => n.key === targetNode.key)
    if (idx !== -1) {
      arr.splice(idx, 1)
      return true
    }
    for (const n of arr) {
      if (n.children && removeRecursively(n.children)) return true
    }
    return false
  }
  removeRecursively(nodes.value)
  debouncedSaveEntireTree()
  toast.add({ severity: 'warn', summary: '已刪除', detail: `已刪除 ${getDisplayLabel(targetNode)}`, life: 1200 })
}

// 拖曳完成事件
function onNodeDrop(event) {
  // event 包含：originalEvent、dragNode、dropNode、index 等
  console.log('node-drop event', event)
  debouncedSaveEntireTree()
  toast.add({ severity: 'info', summary: '已移動', detail: '節點已移動', life: 1000 })
}

// 立即儲存整個 tree（呼叫 API）
async function saveEntireTree() {
  try {
    await axios.post(`${API_BASE}/treeSave`, { savedAt: new Date().toISOString(), tree: nodes.value })
    toast.add({ severity: 'success', summary: '已儲存', detail: 'Tree saved (mock)', life: 1200 })
    console.log('Saved tree to server (mock):', nodes.value)
  } catch (err) {
    console.error(err)
    toast.add({ severity: 'error', summary: '儲存失敗', detail: 'Cannot save to server', life: 2500 })
  }
}

// debounce 版本的 autosave
const debouncedSaveEntireTree = debounce(() => {
  saveEntireTree()
}, 900)

// initial load
onMounted(() => {
  loadTree()
})
</script>

<style scoped>
.card {
  border: 1px solid #e6e6e6;
  border-radius: 8px;
  padding: 12px;
}

.node-container {
  padding: 4px 0;
  position: relative;
}

.node-fields {
  display: flex;
  align-items: center;
}

.field-input {
  flex: 1;
  min-width: 120px;
}

.flex {
  display: flex;
}

.flex-1 {
  flex: 1 1 0%;
}

.gap-1 {
  gap: 0.25rem;
}

.gap-2 {
  gap: 0.5rem;
}

.mb-1 {
  margin-bottom: 0.25rem;
}

.mb-4 {
  margin-bottom: 1rem;
}

.mt-4 {
  margin-top: 1rem;
}

.ml-2 {
  margin-left: 0.5rem;
}

.w-full {
  width: 100%;
}

/* 樹狀結構連接線樣式 - 使用通用選擇器 */
:deep(.p-tree ul),
:deep(ul[role="tree"]),
:deep(ul[role="tree"] ul) {
  position: relative;
  list-style: none;
  padding-left: 24px !important;
  margin: 0 !important;
}

:deep(.p-tree li),
:deep(ul[role="tree"] > li),
:deep(ul[role="tree"] ul > li) {
  position: relative !important;
  list-style: none !important;
}

/* 子節點列表的垂直線 - 使用偽元素而不是 border */
:deep(ul[role="tree"] ul),
:deep(.p-tree ul ul) {
  border-left: none !important;
  margin-left: 0 !important;
  position: relative;
}

/* 子節點列表的垂直線 - 預設畫完整長度 */
:deep(ul[role="tree"] ul)::before,
:deep(.p-tree ul ul)::before {
  content: '';
  position: absolute;
  left: -24px;
  top: 0;
  bottom: 0;
  width: 1px;
  background-color: #6c757d;
  border-left: 1px solid #6c757d;
  z-index: 0;
}

/* 如果是最後一個子節點，垂直線只畫到最後一個節點的中間位置，不往下延伸 */
:deep(ul[role="tree"] ul:has(> li:last-child))::before,
:deep(.p-tree ul ul:has(> li:last-child))::before {
  bottom: calc(50% + 0px); /* 只畫到最後一個節點的中間，不往下 */
}

/* 水平連接線 - 從父節點連到當前節點 */
:deep(ul[role="tree"] ul > li),
:deep(.p-tree ul ul > li) {
  position: relative;
}

:deep(ul[role="tree"] ul > li > div):before,
:deep(.p-tree ul ul > li > div):before {
  content: '';
  position: absolute;
  left: -24px;
  top: 50%;
  width: 20px;
  height: 1px;
  background-color: #6c757d;
  border-top: 1px solid #6c757d;
  z-index: 1;
}

/* 同級節點之間的垂直連接線 - 只畫到下一節點，不往下無限延伸 */
:deep(ul[role="tree"] ul > li:not(:last-child)):after,
:deep(.p-tree ul ul > li:not(:last-child)):after {
  content: '';
  position: absolute;
  left: -24px;
  top: 50%;
  bottom: -50%;
  width: 1px;
  background-color: #6c757d;
  border-left: 1px solid #6c757d;
  z-index: 0;
}

/* 最後一個子節點完全不畫往下的垂直線 */
:deep(ul[role="tree"] ul > li:last-child):after,
:deep(.p-tree ul ul > li:last-child):after {
  display: none;
}



/* 根節點的第一層不需要水平連接線 */
:deep(ul[role="tree"] > li > div):before,
:deep(.p-tree > ul > li > div):before {
  display: none;
}

/* 確保輸入框和按鈕在連接線上方 */
.node-container {
  position: relative;
  z-index: 2;
  background-color: transparent;
}
</style>
