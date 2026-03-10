/* ═══════════════════════════════════════════════════
   GENESIS PRO · Frontend Logic · All inside DOMContentLoaded
   ═══════════════════════════════════════════════════ */
'use strict';

const ICONS = {
  'acne':         '🔬',
  'dark circles': '👁️',
  'dry skin':     '🌿',
  'eye bags':     '💧',
  'normal skin':  '✨',
  'oily skin':    '💫',
  'pimple':       '🔴',
  'default':      '🧬'
};

document.addEventListener('DOMContentLoaded', () => {

  /* ── DOM ── */
  const $ = id => document.getElementById(id);
  const welcomeScreen   = $('welcome-screen');
  const analysisScreen  = $('analysis-screen');
  const beginBtn        = $('begin-btn');
  const backBtn         = $('back-btn');
  const dropZone        = $('drop-zone');
  const fileInput       = $('file-input');
  const selectFileBtn   = $('select-file-btn');
  const changeFileBtn   = $('change-file-btn');
  const dropIdle        = $('drop-idle');
  const dropPreview     = $('drop-preview');
  const dropHover       = $('drop-hover-state');
  const previewImg      = $('preview-img');
  const fileInfo        = $('file-info');
  const fileName        = $('file-name-display');
  const fileSize        = $('file-size-display');
  const analyzeBtn      = $('analyze-btn');
  const btnText         = analyzeBtn.querySelector('.btn-text');
  const btnLoad         = analyzeBtn.querySelector('.btn-loading');
  const newAnalysisBtn  = $('new-analysis-btn');
  const retryBtn        = $('retry-btn');
  const resultsEmpty    = $('results-empty');
  const resultsLoading  = $('results-loading');
  const resultsContent  = $('results-content');
  const resultsError    = $('results-error');
  const errorMsg        = $('error-message');
  const step1 = $('step-1'), step2 = $('step-2'), step3 = $('step-3');

  let selectedFile = null;
  let stepTimer    = null;

  /* ── Custom cursor ── */
  const dot  = $('cursor-dot');
  const ring = $('cursor-ring');
  let mx = -200, my = -200, rx = -200, ry = -200;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx - 3.5}px, ${my - 3.5}px)`;
  });
  (function tick() {
    rx += (mx - rx) * 0.1;
    ry += (my - ry) * 0.1;
    ring.style.transform = `translate(${rx - 15}px, ${ry - 15}px)`;
    requestAnimationFrame(tick);
  })();
  document.querySelectorAll('button, .condition-tag, .drop-zone, .tab-btn, .product-chip').forEach(el => {
    el.addEventListener('mouseenter', () => { dot.classList.add('hover'); ring.classList.add('hover'); });
    el.addEventListener('mouseleave', () => { dot.classList.remove('hover'); ring.classList.remove('hover'); });
  });

  /* ── Screen transitions ── */
  beginBtn.addEventListener('click', () => {
    welcomeScreen.classList.remove('active');
    setTimeout(() => analysisScreen.classList.add('active'), 80);
  });
  backBtn.addEventListener('click', () => {
    analysisScreen.classList.remove('active');
    setTimeout(() => { welcomeScreen.classList.add('active'); resetAll(); }, 80);
  });

  /* ── File handling ── */
  function fmtSize(b) {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b/1024).toFixed(1) + ' KB';
    return (b/1048576).toFixed(1) + ' MB';
  }

  function handleFile(file) {
    if (!file) return;
    const ok = ['image/png','image/jpeg','image/jpg','image/webp'];
    if (!ok.includes(file.type))       { showError('Invalid file type. Use PNG, JPG, or WEBP.'); return; }
    if (file.size > 16 * 1024 * 1024) { showError('File too large. Max 16MB.'); return; }

    selectedFile = file;
    const reader = new FileReader();
    reader.onload = e => {
      previewImg.src = e.target.result;
      dropIdle.classList.add('hidden');
      dropPreview.classList.remove('hidden');
      dropZone.classList.add('has-file');
    };
    reader.readAsDataURL(file);
    fileName.textContent = file.name;
    fileSize.textContent = fmtSize(file.size);
    fileInfo.classList.remove('hidden');
    analyzeBtn.disabled = false;
    showEmpty();
  }

  selectFileBtn.addEventListener('click', e => { e.stopPropagation(); fileInput.click(); });
  changeFileBtn.addEventListener('click', e => { e.stopPropagation(); fileInput.click(); });
  fileInput.addEventListener('change', e => { if (e.target.files[0]) handleFile(e.target.files[0]); });
  dropZone.addEventListener('click', () => { if (!selectedFile) fileInput.click(); });

  dropZone.addEventListener('dragenter', e => {
    e.preventDefault(); dropZone.classList.add('drag-over');
    if (!selectedFile) { dropIdle.classList.add('hidden'); dropHover.classList.remove('hidden'); }
  });
  dropZone.addEventListener('dragover', e => e.preventDefault());
  dropZone.addEventListener('dragleave', e => {
    if (!dropZone.contains(e.relatedTarget)) {
      dropZone.classList.remove('drag-over');
      if (!selectedFile) { dropIdle.classList.remove('hidden'); dropHover.classList.add('hidden'); }
    }
  });
  dropZone.addEventListener('drop', e => {
    e.preventDefault(); dropZone.classList.remove('drag-over'); dropHover.classList.add('hidden');
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  });
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop',     e => e.preventDefault());

  /* ── Loading steps ── */
  function startSteps() {
    const steps = [step1, step2, step3]; let i = 0;
    steps[0].classList.add('active');
    stepTimer = setInterval(() => {
      if (i < steps.length - 1) {
        steps[i].classList.remove('active'); i++;
        steps[i].classList.add('active');
      }
    }, 2800);
  }
  function stopSteps() {
    clearInterval(stepTimer);
    [step1,step2,step3].forEach(s => s.classList.remove('active'));
  }

  /* ── State helpers ── */
  function showEmpty() {
    resultsEmpty.classList.remove('hidden');
    resultsLoading.classList.add('hidden');
    resultsContent.classList.add('hidden');
    resultsError.classList.add('hidden');
  }
  function showLoading() {
    resultsEmpty.classList.add('hidden');
    resultsLoading.classList.remove('hidden');
    resultsContent.classList.add('hidden');
    resultsError.classList.add('hidden');
    startSteps();
  }
  function showResults() {
    resultsEmpty.classList.add('hidden');
    resultsLoading.classList.add('hidden');
    resultsContent.classList.remove('hidden');
    resultsError.classList.add('hidden');
  }
  function showError(msg) {
    resultsEmpty.classList.add('hidden');
    resultsLoading.classList.add('hidden');
    resultsContent.classList.add('hidden');
    resultsError.classList.remove('hidden');
    errorMsg.textContent = msg || 'Something went wrong. Please try again.';
  }

  function resetAll() {
    selectedFile = null; fileInput.value = '';
    dropIdle.classList.remove('hidden');
    dropPreview.classList.add('hidden');
    dropHover.classList.add('hidden');
    dropZone.classList.remove('has-file','drag-over');
    previewImg.src = '';
    fileInfo.classList.add('hidden');
    fileName.textContent = '—'; fileSize.textContent = '—';
    analyzeBtn.disabled = true;
    btnText.classList.remove('hidden'); btnLoad.classList.add('hidden');
    showEmpty(); stopSteps();
  }

  newAnalysisBtn.addEventListener('click', resetAll);

  /* ── Render results ── */
  function getIcon(name) {
    const k = name.toLowerCase();
    for (const [key, val] of Object.entries(ICONS)) { if (k.includes(key)) return val; }
    return ICONS.default;
  }

  function renderResults(r) {
    $('result-icon').textContent      = getIcon(r.condition);
    $('result-condition').textContent = r.condition;

    const sev = $('result-severity');
    sev.textContent = r.severity;
    const sv = r.severity.toLowerCase();
    sev.className = 'severity-badge' + (sv.includes('severe') ? ' severe' : sv.includes('moderate') ? ' moderate' : '');

    const c = $('result-consult');
    c.textContent = r.see_dermatologist ? '👨‍⚕️ See a dermatologist' : '✓ Manageable at home';
    c.style.color = r.see_dermatologist ? '#d4b86a' : '#7ecfcf';

    const conf = r.confidence || 0;
    $('result-confidence').textContent = conf + '%';
    setTimeout(() => { $('confidence-bar').style.width = conf + '%'; }, 200);

    $('result-description').textContent = r.description;

    const tagsEl = $('secondary-findings-tags');
    tagsEl.innerHTML = '';
    const secSec = $('secondary-findings-section');
    if (r.secondary_findings && r.secondary_findings.length) {
      r.secondary_findings.forEach(f => {
        const s = document.createElement('span');
        s.className = 'finding-tag'; s.textContent = f; tagsEl.appendChild(s);
      });
      secSec.style.display = '';
    } else { secSec.style.display = 'none'; }

    const tp = r.treatment_protocol || {};
    fillList('treatment-immediate', tp.immediate || []);
    fillList('treatment-weekly',    tp.weekly    || []);
    fillList('treatment-lifestyle', tp.lifestyle || []);
    fillList('ingredients-use',     tp.ingredients_to_use   || []);
    fillList('ingredients-avoid',   tp.ingredients_to_avoid || []);
    fillProducts(r.recommended_products || []);
    showResults();
  }

  function fillList(id, items) {
    const el = $(id); el.innerHTML = '';
    items.forEach(t => { const li = document.createElement('li'); li.textContent = t; el.appendChild(li); });
  }
  function fillProducts(items) {
    const g = $('products-grid'); g.innerHTML = '';
    items.forEach(t => { const d = document.createElement('div'); d.className = 'product-chip'; d.textContent = t; g.appendChild(d); });
  }

  /* ── Treatment tabs ── */
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
      btn.classList.add('active');
      const t = $('tab-' + btn.dataset.tab);
      if (t) t.classList.remove('hidden');
    });
  });

  /* ── Analyze ── */
  analyzeBtn.addEventListener('click', async () => {
    if (!selectedFile || analyzeBtn.disabled) return;
    analyzeBtn.disabled = true;
    btnText.classList.add('hidden'); btnLoad.classList.remove('hidden');
    showLoading();

    const fd = new FormData();
    fd.append('file', selectedFile);

    try {
      const res  = await fetch('/analyze', { method: 'POST', body: fd });
      const data = await res.json();
      stopSteps();
      if (res.ok && data.success) renderResults(data.result);
      else showError(data.error || 'Analysis failed. Please try again.');
    } catch {
      stopSteps();
      showError('Network error. Please check your connection.');
    } finally {
      analyzeBtn.disabled = false;
      btnText.classList.remove('hidden'); btnLoad.classList.add('hidden');
    }
  });

  retryBtn.addEventListener('click', () => {
    if (selectedFile) analyzeBtn.click(); else showEmpty();
  });

  console.log('%c🧬 Genesis Pro', 'color:#7ecfcf;font-size:14px;font-weight:bold');
  console.log('%cPowered by Google Gemini · Free', 'color:#b8a8d8;font-size:11px');
});