const STORAGE_KEY = 'prompt_plugin_data';

const _chrome = (() => {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) return chrome;
  } catch (e) {}
  return {
    storage: {
      local: {
        get: async k => {
          const r = localStorage.getItem(k);
          return { [k]: r ? JSON.parse(r) : void 0 };
        },
        set: async i => Object.entries(i).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)))
      }
    }
  };
})();

let data = { folders: [], prompts: [], nextId: 1 };
let currentFolderId = null;
let editingItem = null;
let dragItem = null;
let searchQuery = '';
let aiContextPromptId = null;

const DEFAULT_FOLDERS = [
  { id: 'f1', name: '结构' },
  { id: 'f2', name: '施工' },
  { id: 'f3', name: '造价' },
  { id: 'f4', name: '材料' },
  { id: 'f5', name: '通用' }
];

const DEFAULT_PROMPTS = [
  { id: 'p1', folderId: 'f1', title: '结构计算书生成', tags: ['结构', '计算'], content: '请根据{项目名称}的结构设计参数，依据{计算规范}对{结构类型}进行结构计算分析，包括荷载组合、内力计算、配筋验算等内容，输出完整的结构计算书。' },
  { id: 'p2', folderId: 'f1', title: '结构设计说明', tags: ['结构', '设计'], content: '工程名称：{项目名称}\n设计依据：{设计依据}\n结构类型：{结构类型}\n抗震设防烈度：{抗震等级}\n设计使用年限：50年\n主要荷载取值：{荷载取值}\n材料选用：{材料规格}\n其他说明：{补充说明}' },
  { id: 'p3', folderId: 'f1', title: '基础设计方案', tags: ['结构', '基础'], content: '针对{项目名称}工程，根据地勘报告持力层为{持力层}，拟采用{基础类型}基础方案。基础埋深{基础埋深}，承载力特征值{fak值}kPa。需进行基础尺寸验算、沉降计算及抗浮验算。' },
  { id: 'p4', folderId: 'f2', title: '施工组织设计方案', tags: ['施工', '方案'], content: '项目名称：{项目名称}\n施工单位：{施工单位}\n编制依据：{编制依据}\n工程概况：{工程概况}\n施工总体部署：{施工部署}\n主要施工方案：{施工方案}\n进度计划：工期{工期要求}\n资源配置：{资源配置}\n质量安全保障措施：{保证措施}' },
  { id: 'p5', folderId: 'f2', title: '专项施工方案', tags: ['施工', '专项'], content: '针对{项目名称}的{施工部位}编制{方案类型}专项施工方案。主要施工工艺：{施工工艺}。安全技术措施：{安全措施}。应急预案：{应急预案}。需经专家论证后方可实施。' },
  { id: 'p6', folderId: 'f2', title: '安全技术交底', tags: ['施工', '安全'], content: '工程名称：{项目名称}\n交底内容：{作业内容}\n危险源辨识：{危险源}\n安全防护措施：{防护措施}\n应急处置流程：{应急流程}\n交底人：{交底人}\n接受人：{接受人}\n交底日期：{交底日期}' },
  { id: 'p7', folderId: 'f3', title: '工程量清单编制', tags: ['造价', '清单'], content: '项目名称：{项目名称}\n编制依据：{计价依据}\n分部分项工程量：\n{工程量}\n计量单位：{计量单位}\n综合单价：{综合单价}\n合价：{合价}\n措施项目费：{措施费}\n其它项目费：{其它费用}\n税金：{税金}' },
  { id: 'p8', folderId: 'f3', title: '工程预算编制', tags: ['造价', '预算'], content: '工程名称：{项目名称}\n预算类型：{预算类型}\n编制依据：{编制依据}\n建筑面积：{建筑面积}\n单方造价：{单方造价}\n建安工程费：{建安费}\n设备购置费：{设备费}\n工程建设其他费：{其他费}\n预备费：{预备费}' },
  { id: 'p9', folderId: 'f3', title: '结算审核报告', tags: ['造价', '结算'], content: '项目名称：{项目名称}\n结算类型：{结算类型}\n送审金额：{送审金额}元\n审定金额：{审定金额}元\n核减金额：{核减金额}元\n核减率：{核减率}\n审核依据：{审核依据}\n审核意见：{审核意见}' },
  { id: 'p10', folderId: 'f4', title: '材料采购计划', tags: ['材料', '采购'], content: '项目名称：{项目名称}\n材料类别：{材料类别}\n序号\t材料名称\t规格型号\t单位\t数量\t进场时间\n{材料清单}\n采购周期：{采购周期}\n供应商要求：{供应商要求}\n质量验收标准：{验收标准}' },
  { id: 'p11', folderId: 'f4', title: '材料检验报告', tags: ['材料', '检验'], content: '工程名称：{项目名称}\n材料名称：{材料名称}\n规格型号：{规格型号}\n生产厂家：{生产厂家}\n批号：{批号}\n进场数量：{进场数量}\n检验标准：{检验标准}\n检验项目：{检验项目}\n检验结果：{检验结果}\n结论：{检验结论}\n检验员：{检验员}\n日期：{检验日期}' },
  { id: 'p12', folderId: 'f5', title: '工程汇报模板', tags: ['通用', '汇报'], content: '工程名称：{项目名称}\n汇报单位：{汇报单位}\n汇报日期：{汇报日期}\n一、工程概况\n{工程概况}\n二、当前进展\n{当前进展}\n三、存在问题\n{存在问题}\n四、下一步计划\n{下一步计划}\n五、需要协调事项\n{协调事项}' },
  { id: 'p13', folderId: 'f5', title: '工程联系单', tags: ['通用', '文书'], content: '工程名称：{项目名称}\n编号：{编号}\n致：{致单位}\n事由：{事由}\n内容：\n{联系内容}\n\n提出单位：{提出单位}\n日期：{日期}\n附件：{附件}' }
];

async function loadData() {
  const res = await _chrome.storage.local.get(STORAGE_KEY);
  if (res[STORAGE_KEY]) {
    data = res[STORAGE_KEY];
    data.prompts.forEach(p => { if (!p.tags) p.tags = []; });
  } else {
    data = { folders: DEFAULT_FOLDERS, prompts: DEFAULT_PROMPTS, nextId: 100 };
    await saveData();
  }
}

async function saveData() {
  await _chrome.storage.local.set({ [STORAGE_KEY]: data });
}

function genId() { return String(data.nextId++); }

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function extractVars(text) {
  const m = text.match(/\{[^}]+\}/g);
  return m ? [...new Set(m)] : [];
}

function showToast(msg) {
  const t = document.getElementById('copyToast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.add('hidden'), 1500);
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => showToast('已复制到剪贴板'))
  .catch(() => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('已复制到剪贴板');
  });
}

function renderFolders() {
  const el = document.getElementById('folderList');
  const allHtml = `<div class="folder-item ${!currentFolderId ? 'active' : ''}" data-id="__all">全部</div>`;
  const items = data.folders.map(f =>
    `<div class="folder-item ${currentFolderId === f.id ? 'active' : ''}" data-id="${f.id}" draggable="true">
      <span class="folder-name">${esc(f.name)}</span>
      <span class="folder-actions">
        <button data-action="rename-folder" data-id="${f.id}" title="重命名">&#9998;</button>
        <button data-action="delete-folder" data-id="${f.id}" title="删除">&#10005;</button>
      </span>
    </div>`
  ).join('');
  el.innerHTML = allHtml + items;

  el.querySelectorAll('.folder-item').forEach(el => {
    el.addEventListener('click', e => {
      if (e.target.closest('.folder-actions')) return;
      currentFolderId = el.dataset.id === '__all' ? null : el.dataset.id;
      renderFolders();
      renderPrompts();
    });
    el.addEventListener('dragstart', e => {
      dragItem = { type: 'folder', id: el.dataset.id };
      e.dataTransfer.effectAllowed = 'move';
    });
    el.addEventListener('dragover', e => e.preventDefault());
    el.addEventListener('drop', e => {
      e.preventDefault();
      if (dragItem && dragItem.type === 'folder' && dragItem.id !== el.dataset.id) {
        const list = data.folders;
        const from = list.findIndex(f => f.id === dragItem.id);
        const to = list.findIndex(f => f.id === el.dataset.id);
        if (from > -1 && to > -1) {
          const [item] = list.splice(from, 1);
          list.splice(to, 0, item);
          saveData().then(renderFolders);
        }
      }
      dragItem = null;
    });
  });
}

function getFilteredPrompts() {
  let list = data.prompts;
  if (currentFolderId) list = list.filter(p => p.folderId === currentFolderId);
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
    );
  }
  return list;
}

function renderPrompts() {
  const el = document.getElementById('promptGrid');
  const list = getFilteredPrompts();

  const folderTitle = currentFolderId
    ? (data.folders.find(f => f.id === currentFolderId)?.name || '未知')
    : '所有提示词';
  document.getElementById('currentFolderTitle').textContent = folderTitle;

  const countEl = document.getElementById('promptCount');
  countEl.textContent = `${list.length} 条`;

  const emptyEl = document.getElementById('emptyState');

  if (list.length === 0) {
    el.innerHTML = '';
    emptyEl.classList.remove('hidden');
    emptyEl.innerHTML = searchQuery ? '<p>未搜索到匹配的提示词</p>' : '<p>该分类下暂无提示词</p>';
    return;
  }
  emptyEl.classList.add('hidden');

  el.innerHTML = list.map(p => {
    const preview = p.content.substring(0, 80).replace(/\n/g, ' ');
    const tags = (p.tags && p.tags.length > 0)
      ? p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')
      : '';
    const vars = extractVars(p.content);
    const varBadge = vars.length > 0 ? `<span class="var-badge" title="${vars.map(v => esc(v)).join(', ')}">变量</span>` : '';
    const folderName = p.folderId ? (data.folders.find(f => f.id === p.folderId)?.name || '') : '';

    return `<div class="prompt-card" data-id="${p.id}">
      <div class="card-top">
        <div class="card-title">${esc(p.title)}</div>
        <div class="card-actions">
          <button data-action="copy" data-id="${p.id}" title="复制">复制</button>
          <button data-action="edit-prompt" data-id="${p.id}" title="编辑">编辑</button>
          <button data-action="ai" data-id="${p.id}" title="AI处理">AI</button>
        </div>
      </div>
      <div class="card-tags">
        ${tags}
        ${varBadge}
        ${folderName ? `<span class="card-folder">${esc(folderName)}</span>` : ''}
      </div>
      <div class="card-preview">${esc(preview)}${p.content.length > 80 ? '...' : ''}</div>
    </div>`;
  }).join('');

  el.querySelectorAll('[data-action="copy"]').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation();
      const p = data.prompts.find(x => x.id === btn.dataset.id);
      if (p) handleCopy(p);
    });
  });
  el.querySelectorAll('[data-action="edit-prompt"]').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation();
      openEditModal(data.prompts.find(x => x.id === btn.dataset.id));
    });
  });
  el.querySelectorAll('[data-action="ai"]').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation();
      const p = data.prompts.find(x => x.id === btn.dataset.id);
      if (p) { aiContextPromptId = p.id; openAiModal(p.content); }
    });
  });
}

function updateUI() {
  renderFolders();
  renderPrompts();
}

function handleCopy(p) {
  const vars = extractVars(p.content);
  if (vars.length > 0) openVarModal(p);
  else copyText(p.content);
}

function openVarModal(prompt) {
  const modal = document.getElementById('varModal');
  const container = document.getElementById('varFields');
  const overlay = document.getElementById('overlay');

  container.querySelectorAll('.var-field').forEach(el => el.remove());

  const vars = extractVars(prompt.content);
  const inputs = [];
  vars.forEach(v => {
    const name = v.slice(1, -1);
    const div = document.createElement('div');
    div.className = 'var-field';
    div.innerHTML = `<label>${esc(name)}</label><input type="text" class="var-input" data-var="${esc(v)}" placeholder="请输入${esc(name)}">`;
    container.appendChild(div);
    inputs.push(div.querySelector('input'));
  });

  modal.classList.remove('hidden');
  overlay.classList.remove('hidden');

  document.getElementById('btnVarCopy').onclick = () => {
    let text = prompt.content;
    inputs.forEach(inp => { text = text.replaceAll(inp.dataset.var, inp.value || inp.dataset.var); });
    copyText(text);
    closeVarModal();
  };
  document.getElementById('btnVarCopyRaw').onclick = () => {
    copyText(prompt.content);
    closeVarModal();
  };
  document.getElementById('btnCloseVar').onclick = closeVarModal;
  overlay.onclick = closeVarModal;

  setTimeout(() => {
    const first = document.querySelector('#varModal .var-input');
    if (first) first.focus();
  }, 100);
}

function closeVarModal() {
  document.getElementById('varModal').classList.add('hidden');
  document.getElementById('overlay').classList.add('hidden');
}

function openEditModal(item) {
  const modal = document.getElementById('editModal');
  const overlay = document.getElementById('overlay');
  const isNew = !item;
  document.getElementById('modalTitle').textContent = isNew ? '新建提示词' : '编辑提示词';

  const sel = document.getElementById('editFolder');
  sel.innerHTML = '<option value="">无分类</option>' + data.folders.map(f =>
    `<option value="${f.id}">${esc(f.name)}</option>`
  ).join('');

  if (item) {
    document.getElementById('editName').value = item.title;
    document.getElementById('editContent').value = item.content;
    document.getElementById('editTags').value = (item.tags || []).join(', ');
    sel.value = item.folderId || '';
    document.getElementById('btnDeleteItem').classList.remove('hidden');
    document.getElementById('btnDeleteItem').onclick = () => {
      if (confirm('确认删除此提示词？')) {
        data.prompts = data.prompts.filter(p => p.id !== item.id);
        saveData().then(() => { updateUI(); closeEditModal(); });
      }
    };
  } else {
    document.getElementById('editName').value = '';
    document.getElementById('editContent').value = '';
    document.getElementById('editTags').value = '';
    sel.value = currentFolderId || '';
    document.getElementById('btnDeleteItem').classList.add('hidden');
  }
  editingItem = item;

  modal.classList.remove('hidden');
  overlay.classList.remove('hidden');
  document.getElementById('btnCloseModal').onclick = closeEditModal;
  document.getElementById('btnSaveEdit').onclick = saveEdit;
  overlay.onclick = closeEditModal;
}

function closeEditModal() {
  document.getElementById('editModal').classList.add('hidden');
  document.getElementById('overlay').classList.add('hidden');
  editingItem = null;
}

function saveEdit() {
  const name = document.getElementById('editName').value.trim();
  const content = document.getElementById('editContent').value.trim();
  const folderId = document.getElementById('editFolder').value || null;
  const tagsRaw = document.getElementById('editTags').value.trim();
  const tags = tagsRaw ? tagsRaw.split(/[,，\s]+/).filter(Boolean) : [];
  if (!name || !content) { showToast('请填写名称和内容'); return; }

  if (editingItem) {
    Object.assign(editingItem, { title: name, content, folderId, tags, updatedAt: Date.now() });
  } else {
    data.prompts.push({
      id: genId(), title: name, content, folderId, tags,
      createdAt: Date.now(), updatedAt: Date.now()
    });
  }
  saveData().then(() => { updateUI(); closeEditModal(); });
}

function newFolder() {
  const name = prompt('请输入分类名称：');
  if (!name || !name.trim()) return;
  data.folders.push({ id: genId(), name: name.trim() });
  saveData().then(updateUI);
}

function renameFolder(id) {
  const f = data.folders.find(x => x.id === id);
  if (!f) return;
  const name = prompt('重命名分类：', f.name);
  if (name && name.trim()) { f.name = name.trim(); saveData().then(updateUI); }
}

function deleteFolder(id) {
  if (!confirm('确认删除此分类？提示词不会随分类删除。')) return;
  data.folders = data.folders.filter(f => f.id !== id);
  if (currentFolderId === id) currentFolderId = null;
  saveData().then(updateUI);
}

function openAiModal(initialText) {
  document.getElementById('aiInput').value = initialText || '';
  document.getElementById('aiOutput').value = '';
  document.getElementById('aiStatus').textContent = '';
  document.getElementById('btnAiApply').classList.toggle('hidden', !aiContextPromptId);
  document.getElementById('aiModal').classList.remove('hidden');
  document.getElementById('overlay').classList.remove('hidden');
  document.getElementById('btnCloseAi').onclick = closeAiModal;
  document.getElementById('overlay').onclick = closeAiModal;
  document.getElementById('btnAiRun').onclick = runAi;
  document.getElementById('btnAiCopy').onclick = () => {
    const out = document.getElementById('aiOutput').value;
    if (out) copyText(out);
  };
  document.getElementById('btnAiApply').onclick = () => {
    const out = document.getElementById('aiOutput').value;
    if (out && aiContextPromptId) {
      const p = data.prompts.find(x => x.id === aiContextPromptId);
      if (p) {
        p.content = out;
        p.updatedAt = Date.now();
        saveData().then(() => { updateUI(); showToast('已应用到当前提示词'); closeAiModal(); });
      }
    }
  };
}

function closeAiModal() {
  document.getElementById('aiModal').classList.add('hidden');
  document.getElementById('overlay').classList.add('hidden');
  aiContextPromptId = null;
}

async function runAi() {
  const action = document.getElementById('aiAction').value;
  const input = document.getElementById('aiInput').value.trim();
  if (!input) { showToast('请输入内容'); return; }

  const s = await _chrome.storage.local.get('apiSettings');
  const { apiKey, apiUrl, model } = s.apiSettings || {};
  if (!apiKey) { showToast('请先在设置中配置 API Key'); return; }

  const btn = document.getElementById('btnAiRun');
  btn.disabled = true;
  document.getElementById('aiStatus').textContent = '处理中...';
  document.getElementById('aiOutput').value = '';

  const instructions = {
    polish: '润色以下工程行业提示词，使其更通顺、专业、符合工程规范，保持原意：\n\n',
    expand: '扩写以下工程行业提示词，补充更多专业细节，使其更完整：\n\n',
    simplify: '精简以下文本，保留核心工程信息：\n\n',
    generate: ''
  };

  const systemMsg = action === 'generate'
    ? '你是一个工程行业提示词专家。根据用户描述生成专业完整的提示词，直接输出内容不要解释。格式要求：使用 {变量名} 作为可替换占位符。'
    : '你是一个工程行业提示词优化助手。直接输出处理结果，不要额外解释。';

  const userMsg = action === 'generate' ? input : instructions[action] + input;

  try {
    const resp = await fetch(apiUrl || 'https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model || 'deepseek-chat',
        messages: [
          { role: 'system', content: systemMsg },
          { role: 'user', content: userMsg }
        ]
      })
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`HTTP ${resp.status}: ${errText.slice(0, 100)}`);
    }
    const json = await resp.json();
    const result = json.choices?.[0]?.message?.content || '';
    document.getElementById('aiOutput').value = result.trim();
    document.getElementById('aiStatus').textContent = '完成';
  } catch (e) {
    document.getElementById('aiStatus').textContent = '错误: ' + e.message;
  }
  btn.disabled = false;
}

async function openSettings() {
  const panel = document.getElementById('settingsPanel');
  panel.classList.toggle('hidden');
  if (!panel.classList.contains('hidden')) {
    const s = await _chrome.storage.local.get('apiSettings');
    const cfg = s.apiSettings || {};
    document.getElementById('apiKeyInput').value = cfg.apiKey || '';
    document.getElementById('apiUrlInput').value = cfg.apiUrl || 'https://api.deepseek.com/v1/chat/completions';
    document.getElementById('modelInput').value = cfg.model || 'deepseek-chat';
  }
}

async function saveSettings() {
  await _chrome.storage.local.set({
    apiSettings: {
      apiKey: document.getElementById('apiKeyInput').value.trim(),
      apiUrl: document.getElementById('apiUrlInput').value.trim(),
      model: document.getElementById('modelInput').value.trim()
    }
  });
  document.getElementById('settingsStatus').textContent = '已保存';
  setTimeout(() => { document.getElementById('settingsStatus').textContent = ''; }, 2000);
}

function openImportModal() {
  const modal = document.getElementById('importModal');
  const overlay = document.getElementById('overlay');

  document.getElementById('importStatus').textContent = '';
  document.getElementById('importFileInput').value = '';

  const sel = document.getElementById('importFolder');
  sel.innerHTML = '<option value="">不指定分类</option>' + data.folders.map(f =>
    `<option value="${f.id}">${esc(f.name)}</option>`
  ).join('');

  modal.classList.remove('hidden');
  overlay.classList.remove('hidden');
  document.getElementById('btnCloseImport').onclick = closeImportModal;
  overlay.onclick = closeImportModal;

  if (!importModal._radioBound) {
    importModal._radioBound = true;
    document.querySelectorAll('input[name="importType"]').forEach(r => {
      r.addEventListener('change', () => {
        const isFile = document.querySelector('input[name="importType"]:checked').value === 'file';
        document.getElementById('importFileArea').classList.toggle('hidden', !isFile);
        document.getElementById('importTextArea').classList.toggle('hidden', isFile);
      });
    });
  }

  document.getElementById('btnImportRun').onclick = runImport;
}

function closeImportModal() {
  document.getElementById('importModal').classList.add('hidden');
  document.getElementById('overlay').classList.add('hidden');
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseImportRow(fields, folderId) {
  const title = (fields[0] || '').trim();
  const content = (fields[1] || '').trim();
  const folderName = (fields[2] || '').trim();
  const tagsStr = (fields[3] || '').trim();

  if (!title || !content) return null;

  let targetFolderId = folderId;
  if (!targetFolderId && folderName) {
    const existing = data.folders.find(f => f.name === folderName);
    if (existing) {
      targetFolderId = existing.id;
    } else {
      const newFolder = { id: genId(), name: folderName };
      data.folders.push(newFolder);
      targetFolderId = newFolder.id;
    }
  }

  const tags = tagsStr ? tagsStr.split(/[,，、\s]+/).filter(Boolean) : [];

  return {
    id: genId(),
    title,
    content,
    folderId: targetFolderId || null,
    tags,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

async function runImport() {
  const isFile = document.querySelector('input[name="importType"]:checked').value === 'file';
  const folderId = document.getElementById('importFolder').value || null;
  const statusEl = document.getElementById('importStatus');
  let imported = 0;
  let errors = 0;

  if (isFile) {
    const fileInput = document.getElementById('importFileInput');
    if (!fileInput.files || !fileInput.files[0]) {
      showToast('请选择文件'); return;
    }
    const file = fileInput.files[0];
    const ext = file.name.split('.').pop().toLowerCase();

    try {
      const text = await file.text();

      if (ext === 'csv') {
        const lines = text.split(/\r?\n/).filter(Boolean);
        for (let i = 0; i < lines.length; i++) {
          if (i === 0 && lines[i].toLowerCase().includes('标题')) continue;
          const fields = parseCsvLine(lines[i]);
          const item = parseImportRow(fields, folderId);
          if (item) { data.prompts.push(item); imported++; }
          else errors++;
        }
      } else if (ext === 'txt') {
        const lines = text.split(/\r?\n/).filter(Boolean);
        for (const line of lines) {
          const sep = line.includes('\t') ? '\t' : '|';
          const parts = line.split(sep);
          const item = parseImportRow(parts, folderId);
          if (item) { data.prompts.push(item); imported++; }
          else errors++;
        }
      } else if (ext === 'xlsx' || ext === 'xls') {
        if (typeof XLSX === 'undefined') {
          statusEl.textContent = '错误: XLSX 解析库未加载';
          return;
        }
        const wb = XLSX.read(text, { type: 'string' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
        for (let i = 0; i < rows.length; i++) {
          if (i === 0) continue;
          const item = parseImportRow(rows[i], folderId);
          if (item) { data.prompts.push(item); imported++; }
          else errors++;
        }
      } else {
        statusEl.textContent = '不支持的格式'; return;
      }
    } catch (e) {
      statusEl.textContent = '解析错误: ' + e.message;
      return;
    }
  } else {
    const text = document.getElementById('importPasteInput').value.trim();
    if (!text) { showToast('请粘贴数据'); return; }
    const lines = text.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      const sep = line.includes('\t') ? '\t' : '|';
      const parts = line.split(sep);
      const item = parseImportRow(parts, folderId);
      if (item) { data.prompts.push(item); imported++; }
      else errors++;
    }
  }

  await saveData();
  updateUI();
  statusEl.textContent = `导入完成：成功 ${imported} 条` + (errors ? `，失败 ${errors} 条` : '');
  showToast(`成功导入 ${imported} 条提示词`);
}


function exportData() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `提示词备份_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('导出成功');
}
document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  updateUI();

  document.getElementById('btnAddFolder').addEventListener('click', newFolder);
  document.getElementById('btnAddPrompt').addEventListener('click', () => openEditModal(null));
  document.getElementById('btnImport').addEventListener('click', openImportModal);
  document.getElementById('btnExport').addEventListener('click', exportData);
  document.getElementById('btnSettings').addEventListener('click', openSettings);
  document.getElementById('btnSaveSettings').addEventListener('click', saveSettings);
  document.getElementById('btnCloseSettings').addEventListener('click', () => {
    document.getElementById('settingsPanel').classList.add('hidden');
  });

  document.getElementById('folderList').addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'rename-folder') renameFolder(btn.dataset.id);
    if (btn.dataset.action === 'delete-folder') deleteFolder(btn.dataset.id);
  });

  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    searchClear.classList.toggle('visible', searchQuery.length > 0);
    renderPrompts();
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClear.classList.remove('visible');
    searchInput.focus();
    renderPrompts();
  });
});


