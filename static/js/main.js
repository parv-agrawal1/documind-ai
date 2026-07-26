/**
 * DocuMind AI - Single Page Application Engine
 * Handles extraction requests, HITL manual corrections, Chart.js benchmarks,
 * fine-tuning telemetry visualization, and file exports.
 */
document.addEventListener('DOMContentLoaded', () => {
    // State management
    let currentExtractionData = null;
    let lossChartInstance = null;
    let accuracyChartInstance = null;
    // DOM Elements
    const navItems = document.querySelectorAll('.nav-item');
    const tabPages = document.querySelectorAll('.tab-page');
    const selectSchema = document.getElementById('select-schema');
    const selectModel = document.getElementById('select-model');
    const rawDocumentText = document.getElementById('raw-document-text');
    const btnNewExtract = document.getElementById('btn-new-extract');
    const btnQuickSample = document.getElementById('btn-quick-sample');
    const presetBtns = document.querySelectorAll('.preset-btn');
    const formContainer = document.getElementById('extracted-form-container');
    const jsonContainer = document.getElementById('extracted-json-container');
    const jsonCodeBlock = document.getElementById('json-code-block');
    const btnViewForm = document.getElementById('btn-view-form');
    const btnViewJson = document.getElementById('btn-view-json');
    const auditBanner = document.getElementById('audit-banner');
    const auditMessage = document.getElementById('audit-message');
    const btnExportCurrent = document.getElementById('btn-export-current');
    const fileUpload = document.getElementById('file-upload');
    const btnClearText = document.getElementById('btn-clear-text');
    // Tab Navigation
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetTab = item.getAttribute('data-tab');

            navItems.forEach(n => n.classList.remove('active'));
            tabPages.forEach(p => p.classList.remove('active'));
            item.classList.add('active');
            const targetPage = document.getElementById(`tab-${targetTab}`);
            if (targetPage) targetPage.classList.add('active');
            if (targetTab === 'lora-tuner') loadFineTuneTelemetry();
            if (targetTab === 'analytics') loadBenchmarkMetrics();
        });
    });
    // Preset Pills
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const presetKey = btn.getAttribute('data-preset');
            selectSchema.value = presetKey;
            loadSyntheticSample(presetKey);
        });
    });
    selectSchema.addEventListener('change', () => {
        loadSyntheticSample(selectSchema.value);
    });

    selectModel.addEventListener('change', () => {
        loadBenchmarkMetrics();
    });
    btnQuickSample.addEventListener('click', () => {
        loadSyntheticSample(selectSchema.value);
    });
    // Load Synthetic Preset Document
    async function loadSyntheticSample(schemaType) {
        try {
            const res = await fetch(`/api/synthetic?schema_type=${schemaType}`);
            const data = await res.json();
            if (data.status === 'success') {
                rawDocumentText.value = data.sample.raw_text;
                // Auto trigger extraction
                runExtraction();
            }
        } catch (err) {
            console.error("Error loading sample:", err);
        }
    }
    // Run Extraction API
    async function runExtraction() {
        const text = rawDocumentText.value.trim();
        if (!text) return;
        btnNewExtract.disabled = true;
        btnNewExtract.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Extracting...`;
        const formData = new FormData();
        formData.append('raw_text', text);
        formData.append('schema_type', selectSchema.value);
        formData.append('model_provider', selectModel.value);
        try {
            const res = await fetch('/api/extract', {
                method: 'POST',
                body: formData
            });
            const result = await res.json();

            if (result.status === 'success') {
                currentExtractionData = result;
                renderExtractionResults(result);
            }
        } catch (err) {
            console.error("Extraction error:", err);
        } finally {
            btnNewExtract.disabled = false;
            btnNewExtract.innerHTML = `<i class="fa-solid fa-play"></i> Run Extraction`;
        }
    }
    btnNewExtract.addEventListener('click', runExtraction);
    // Render Form & JSON Results
    function renderExtractionResults(result) {
        const data = result.extracted_data;
        const meta = result.field_metadata || {};
        const alerts = result.audit_alerts || [];
        // Audit Banner
        if (alerts.length > 0) {
            auditBanner.classList.remove('hidden');
            const mainAlert = alerts[0];
            auditMessage.textContent = mainAlert.message;
            if (mainAlert.severity === 'high' || mainAlert.severity === 'warning') {
                auditBanner.className = 'audit-banner warning';
            } else {
                auditBanner.className = 'audit-banner';
            }
        } else {
            auditBanner.classList.add('hidden');
        }
        // Form Cards View
        formContainer.innerHTML = '';
        for (const [key, val] of Object.entries(data)) {
            const fieldMeta = meta[key] || { confidence: 95.0 };
            const conf = fieldMeta.confidence;
            let pillClass = 'high';
            if (conf < 80) pillClass = 'low';
            else if (conf < 90) pillClass = 'medium';
            const card = document.createElement('div');
            card.className = 'field-card';
            card.innerHTML = `
                <div class="field-card-header">
                    <span class="field-name">${formatFieldName(key)}</span>
                    <span class="confidence-pill ${pillClass}">${conf}% Conf</span>
                </div>
                <input type="text" class="field-input" data-field="${key}" value="${escapeHtml(isObject(val) ? JSON.stringify(val) : String(val))}">
            `;
            // HITL Edit Listener
            const inputEl = card.querySelector('.field-input');
            inputEl.addEventListener('change', (e) => {
                const newVal = e.target.value;
                recordHITLCorrection(key, val, newVal);
            });
            formContainer.appendChild(card);
        }
        // JSON View
        jsonCodeBlock.textContent = JSON.stringify(data, null, 2);
    }
    function recordHITLCorrection(fieldName, origVal, newVal) {
        fetch('/api/correct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                field_name: fieldName,
                original_value: origVal,
                corrected_value: newVal,
                schema_type: selectSchema.value
            })
        }).then(res => res.json()).then(res => {
            console.log("Recorded correction:", res);
        });
    }
    // Toggle Form / JSON View
    btnViewForm.addEventListener('click', () => {
        btnViewForm.classList.add('active');
        btnViewJson.classList.remove('active');
        formContainer.classList.remove('hidden');
        jsonContainer.classList.add('hidden');
    });
    btnViewJson.addEventListener('click', () => {
        btnViewJson.classList.add('active');
        btnViewForm.classList.remove('active');
        jsonContainer.classList.remove('hidden');
        formContainer.classList.add('hidden');
    });
    // File Upload Handler
    fileUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                rawDocumentText.value = event.target.result;
                runExtraction();
            };
            reader.readAsText(file);
        }
    });
    btnClearText.addEventListener('click', () => {
        rawDocumentText.value = '';
        formContainer.innerHTML = '<div class="empty-state"><i class="fa-solid fa-arrow-left-long"></i><p>Paste text or load preset to begin.</p></div>';
        jsonCodeBlock.textContent = '// Extracted JSON payload...';
        auditBanner.classList.add('hidden');
    });
    // Load Fine-Tuning Loss Chart
    async function loadFineTuneTelemetry() {
        try {
            const res = await fetch('/api/fine-tune/telemetry');
            const data = await res.json();
            if (data.status === 'success') {
                const tel = data.telemetry;
                renderParamsTable(tel.config);
                renderLossChart(tel.steps, tel.train_loss, tel.val_loss);
            }
        } catch (err) {
            console.error("Telemetry error:", err);
        }
    }
    function renderParamsTable(config) {
        const container = document.getElementById('params-table-container');
        if (!container) return;

        let html = '<table class="data-table"><tbody>';
        for (const [k, v] of Object.entries(config)) {
            html += `<tr><td><strong>${formatFieldName(k)}</strong></td><td><code>${Array.isArray(v) ? v.join(', ') : v}</code></td></tr>`;
        }
        html += '</tbody></table>';
        container.innerHTML = html;
    }
    function renderLossChart(steps, trainLoss, valLoss) {
        const ctx = document.getElementById('lossChart')?.getContext('2d');
        if (!ctx) return;
        if (lossChartInstance) lossChartInstance.destroy();
        lossChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: steps,
                datasets: [
                    {
                        label: 'Training Loss',
                        data: trainLoss,
                        borderColor: '#0070f3',
                        backgroundColor: 'rgba(0, 112, 243, 0.1)',
                        borderWidth: 2,
                        tension: 0.3,
                        fill: true
                    },
                    {
                        label: 'Validation Loss',
                        data: valLoss,
                        borderColor: '#10b981',
                        borderWidth: 2,
                        borderDash: [4, 4],
                        tension: 0.3,
                        fill: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#9ca3af' } }
                },
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#9ca3af' } },
                    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#9ca3af' } }
                }
            }
        });
    }
    // Benchmark Analytics
    async function loadBenchmarkMetrics() {
        try {
            // Loading state for top metrics
            const accEl = document.getElementById('stat-accuracy');
            const timeEl = document.getElementById('stat-time-saved');
            const latEl = document.getElementById('stat-latency');
            const thruEl = document.getElementById('stat-throughput');

            if (accEl) accEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="font-size:16px;"></i>';
            if (timeEl) timeEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="font-size:16px;"></i>';
            if (latEl) latEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="font-size:16px;"></i>';
            if (thruEl) thruEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="font-size:16px;"></i>';
            const provider = document.getElementById('select-model').value;
            // Add timestamp to prevent aggressive browser caching of failed requests
            const res = await fetch(`/api/benchmark?provider=${provider}&t=${Date.now()}`);
            const data = await res.json();
            if (data.status === 'success') {
                const b = data.benchmark;

                // Update Top Metric Cards with real API data
                if (accEl) accEl.textContent = `${b.overall_field_accuracy}%`;
                if (timeEl) timeEl.textContent = `${b.manual_review_time_saved_percent}%`;
                if (latEl) latEl.textContent = `${b.latency_p50_ms} ms`;
                if (thruEl) thruEl.textContent = `${b.throughput_docs_per_sec} /s`;
                renderAccuracyChart(b.field_level_breakdown);
                renderComparisonTable(b.models_comparison);
            } else {
                throw new Error("API returned failed status");
            }
        } catch (err) {
            console.error("Benchmark error:", err);
            const accEl = document.getElementById('stat-accuracy');
            const timeEl = document.getElementById('stat-time-saved');
            const latEl = document.getElementById('stat-latency');
            const thruEl = document.getElementById('stat-throughput');
            if (accEl) accEl.textContent = "Error";
            if (timeEl) timeEl.textContent = "Error";
            if (latEl) latEl.textContent = "Error";
            if (thruEl) thruEl.textContent = "Error";
        }
    }
    function renderAccuracyChart(breakdown) {
        const ctx = document.getElementById('fieldAccuracyChart')?.getContext('2d');
        if (!ctx) return;
        if (accuracyChartInstance) accuracyChartInstance.destroy();
        const labels = Object.keys(breakdown).map(formatFieldName);
        const values = Object.values(breakdown);
        accuracyChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Field Extraction Accuracy (%)',
                    data: values,
                    backgroundColor: 'rgba(0, 112, 243, 0.8)',
                    borderColor: '#0070f3',
                    borderWidth: 1,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: '#9ca3af', font: { size: 10 } } },
                    y: { min: 70, max: 100, ticks: { color: '#9ca3af' } }
                }
            }
        });
    }
    function renderComparisonTable(models) {
        const tbody = document.querySelector('#model-comparison-table tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        models.forEach(m => {
            const tr = document.createElement('tr');
            const isOurs = m.model_name.includes('[OUR PIPELINE]');
            if (isOurs) tr.style.background = 'rgba(0, 112, 243, 0.15)';

            tr.innerHTML = `
                <td><strong>${m.model_name}</strong></td>
                <td><span class="confidence-pill high">${m.field_accuracy}%</span></td>
                <td>${m.f1_score}%</td>
                <td>${m.latency_p50_ms} ms</td>
                <td>$${m.cost_per_1k_docs_usd}</td>
                <td><strong style="color:#10b981;">${m.manual_review_reduction}</strong></td>
            `;
            tbody.appendChild(tr);
        });
    }
    // Download Exports
    document.getElementById('btn-export-json-file')?.addEventListener('click', () => downloadExport('json'));
    document.getElementById('btn-export-csv-file')?.addEventListener('click', () => downloadExport('csv'));
    btnExportCurrent?.addEventListener('click', () => downloadExport('json'));
    async function downloadExport(fmt) {
        if (!currentExtractionData) return;
        const res = await fetch('/api/export', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ format: fmt, data: currentExtractionData.extracted_data })
        });
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `extracted_data.${fmt}`;
        a.click();
    }
    // Helper functions
    function formatFieldName(str) {
        return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }
    function isObject(val) {
        return typeof val === 'object' && val !== null;
    }
    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    // Initial Load
    loadSyntheticSample('invoice');
    loadBenchmarkMetrics();
});
