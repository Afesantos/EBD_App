// Estado da Aplicação
let currentStep = 1;
let currentPlan = null;
let sundaysState = JSON.parse(JSON.stringify(INITIAL_PIBJI_SUNDAYS_2027));
let customTeacherTopics = [];
let planScopeMode = "anual"; // "anual" ou "periodo"
let scopeStartNum = 1;
let scopeEndNum = 52;
const STORAGE_KEY = "pibji_ebd_2027_teachers_v3";

document.addEventListener("DOMContentLoaded", () => {
  initOptionCards();
  initChipCards();
  initSlider();
  initScopeControls();
  initConventionScreen();
  renderForgottenTopics();
  render12MonthCalendar();
  updateSavedTeachersUI();
  updateGlobalCounters();

  // Botões principais
  document.getElementById("btnLoadSample").addEventListener("click", loadSampleProfile);
  document.getElementById("btnGeneratePlan").addEventListener("click", generateCurriculumPlan);
  document.getElementById("btnSaveTeacherProfile").addEventListener("click", () => saveCurrentTeacher(false));
  document.getElementById("btnExportJson").addEventListener("click", exportCurrentPlanJson);
  document.getElementById("btnExportAllTeachers").addEventListener("click", exportAllTeachersJson);

  // Modais
  document.getElementById("btnOpenCalendarModal").addEventListener("click", () => {
    render12MonthCalendar();
    openModal("calendarModal");
  });
  document.getElementById("btnOpenTeachersModal").addEventListener("click", () => {
    updateSavedTeachersUI();
    openModal("teachersModal");
  });
  document.getElementById("btnNewTeacherFromModal").addEventListener("click", () => {
    closeModal("teachersModal");
    resetFormForNewTeacher();
  });

  document.querySelectorAll("[data-close-modal]").forEach(btn => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  // Stepper navigation
  document.querySelectorAll(".step-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      const targetStep = parseInt(pill.dataset.step, 10);
      if (targetStep === 5 && !currentPlan) {
        generateCurriculumPlan();
      } else {
        goToStep(targetStep);
      }
    });
  });

  // Quarter filter tabs
  document.querySelectorAll(".q-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".q-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      renderLessonsTable(tab.dataset.q);
    });
  });
});

// =========================================================
// TRANSIÇÃO DE TELA CORRENDO DA DIREITA PARA A ESQUERDA
// =========================================================
function goToStep(step) {
  if (step === currentStep) return;
  const isAdvancing = step > currentStep;
  currentStep = step;

  document.querySelectorAll(".step-panel").forEach(p => {
    p.classList.remove("active", "slide-from-right", "slide-from-left");
  });

  const targetPanel = document.getElementById(`step-${step}`);
  targetPanel.classList.add("active");
  // Força reflow para reiniciar animação CSS sempre que trocar de tela
  void targetPanel.offsetWidth;
  targetPanel.classList.add(isAdvancing ? "slide-from-right" : "slide-from-left");

  document.querySelectorAll(".step-pill").forEach(pill => {
    const s = parseInt(pill.dataset.step, 10);
    pill.classList.remove("active", "done");
    if (s === step) pill.classList.add("active");
    if (s < step) pill.classList.add("done");
  });

  if (step === 2) {
    refreshConventionLists();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// =========================================================
// CONTROLES DE ESCOPO: ANUAL OU POR PERÍODO (ETAPA 1)
// =========================================================
function initScopeControls() {
  const startSel = document.getElementById("periodStartSunday");
  const endSel = document.getElementById("periodEndSunday");
  const presetSel = document.getElementById("periodPreset");
  const periodBox = document.getElementById("periodSelectorBox");

  const optionsHtml = sundaysState.map(s =>
    `<option value="${s.num}">${s.date} (${s.q + 1}º Trim.)</option>`
  ).join("");
  startSel.innerHTML = optionsHtml;
  endSel.innerHTML = optionsHtml;
  startSel.value = "1";
  endSel.value = "13";

  const applyPreset = () => {
    const val = presetSel.value;
    const ranges = {
      q1: [1, 13],
      q2: [14, 26],
      q3: [27, 39],
      q4: [40, 52],
      s1: [1, 26],
      s2: [27, 52]
    };
    if (ranges[val]) {
      startSel.value = String(ranges[val][0]);
      endSel.value = String(ranges[val][1]);
    }
    syncScopeState();
  };

  const syncScopeState = () => {
    const selectedScope = document.querySelector("input[name='planScope']:checked").value;
    planScopeMode = selectedScope;
    if (planScopeMode === "anual") {
      periodBox.style.display = "none";
      scopeStartNum = 1;
      scopeEndNum = 52;
    } else {
      periodBox.style.display = "block";
      let sNum = parseInt(startSel.value, 10);
      let eNum = parseInt(endSel.value, 10);
      if (eNum < sNum) {
        eNum = sNum;
        endSel.value = String(eNum);
      }
      scopeStartNum = sNum;
      scopeEndNum = eNum;
    }
    refreshConventionLists();
    updateGlobalCounters();
  };

  document.querySelectorAll("input[name='planScope']").forEach(radio => {
    radio.addEventListener("change", syncScopeState);
  });
  document.querySelectorAll("[data-radio-group='planScope'] .option-card").forEach(card => {
    card.addEventListener("click", () => setTimeout(syncScopeState, 10));
  });

  presetSel.addEventListener("change", applyPreset);
  startSel.addEventListener("change", () => {
    presetSel.value = "custom";
    syncScopeState();
  });
  endSel.addEventListener("change", () => {
    presetSel.value = "custom";
    syncScopeState();
  });
}

function getScopedSundays() {
  return sundaysState.filter(s => s.num >= scopeStartNum && s.num <= scopeEndNum);
}

function initOptionCards() {
  document.querySelectorAll(".option-cards").forEach(group => {
    const cards = group.querySelectorAll(".option-card");
    cards.forEach(card => {
      card.addEventListener("click", () => {
        cards.forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        card.querySelector("input[type='radio']").checked = true;
      });
    });
  });
}

function initChipCards() {
  document.querySelectorAll(".chip-card").forEach(card => {
    card.addEventListener("click", (e) => {
      e.preventDefault();
      const cb = card.querySelector("input[type='checkbox']");
      cb.checked = !cb.checked;
      card.classList.toggle("selected", cb.checked);
    });
  });
}

function initSlider() {
  const slider = document.getElementById("theoryDevotionalSlider");
  const update = () => {
    const theory = parseInt(slider.value, 10);
    const dev = 100 - theory;
    const tMin = Math.round((theory / 100) * 50);
    const dMin = 50 - tMin;
    document.getElementById("theoryPct").textContent = `${theory}%`;
    document.getElementById("devPct").textContent = `${dev}%`;
    document.getElementById("theoryMin").textContent = `${tMin} min`;
    document.getElementById("devMin").textContent = `${dMin} min`;
    document.getElementById("balanceBadge").textContent = `${theory}% Teoria Bíblica • ${dev}% Prática Devocional`;
  };
  slider.addEventListener("input", update);
  update();
}

// =========================================================
// TELA DE CONVENÇÃO (ETAPA 2): TROCA DE DATA, FERIADOS E TEMAS
// =========================================================
function initConventionScreen() {
  refreshConventionLists();

  document.getElementById("addEpisodeForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const sunNum = parseInt(document.getElementById("newEpisodeSunday").value, 10);
    const title = document.getElementById("newEpisodeTitle").value.trim();
    const hasClass = document.getElementById("newEpisodeHasClass").value === "yes";
    if (!title) return;

    const sun = sundaysState.find(s => s.num === sunNum);
    if (sun) {
      sun.note = sun.note && sun.type === "pibji" ? `${sun.note} + ${title}` : title;
      sun.type = "pibji";
      sun.hasClass = hasClass;
    }

    document.getElementById("newEpisodeTitle").value = "";
    refreshConventionLists();
    updateGlobalCounters();
    showToast(`Episódio "${title}" incluído em ${sun.date}!`);
  });

  document.getElementById("addCustomTopicForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("customTopicTitle").value.trim();
    const ref = document.getElementById("customTopicRef").value.trim();
    const targetVal = document.getElementById("customTopicTargetDate").value;
    if (!title || !ref) return;

    let sundayNum = null;
    let q = 0;

    if (targetVal.startsWith("sun_")) {
      sundayNum = parseInt(targetVal.replace("sun_", ""), 10);
      const sunObj = sundaysState.find(s => s.num === sundayNum);
      q = sunObj ? sunObj.q : 0;
    } else {
      q = parseInt(targetVal.replace("q_", ""), 10);
    }

    customTeacherTopics.push({
      id: `custom_${Date.now()}`,
      title,
      ref,
      sundayNum,
      q,
      devotional: "Aplicar o ensino bíblico deste tema à rotina pessoal e da família durante a semana."
    });

    document.getElementById("customTopicTitle").value = "";
    document.getElementById("customTopicRef").value = "";
    renderCustomTopicsList();
    updateGlobalCounters();
    showToast(`Tema "${title}" inserido na grade!`);
  });
}

function refreshConventionLists() {
  populateSundayDropdowns();
  renderHolidayConfirmations();
  renderPibjiEventsList();
  renderCustomTopicsList();
}

function populateSundayDropdowns() {
  const scoped = getScopedSundays();
  const epSelect = document.getElementById("newEpisodeSunday");
  epSelect.innerHTML = scoped.map(s =>
    `<option value="${s.num}">${s.date} (${s.q + 1}º Trim.)</option>`
  ).join("");

  const topicTargetSel = document.getElementById("customTopicTargetDate");
  const activeSundays = scoped.filter(s => s.hasClass);
  const sundayOpts = activeSundays.map(s =>
    `<option value="sun_${s.num}">Data Exata: ${s.date} (${s.q + 1}º Trim.)</option>`
  ).join("");

  topicTargetSel.innerHTML = `
    <optgroup label="Escolher Domingo Específico">
      ${sundayOpts}
    </optgroup>
    <optgroup label="Alocar Automaticamente no Trimestre">
      <option value="q_0">1º Trimestre (Jan–Mar)</option>
      <option value="q_1">2º Trimestre (Abr–Jun)</option>
      <option value="q_2">3º Trimestre (Jul–Set)</option>
      <option value="q_3">4º Trimestre (Out–Dez)</option>
    </optgroup>
  `;
}

function renderHolidayConfirmations() {
  const container = document.getElementById("holidayConfirmList");
  const scoped = getScopedSundays();
  const holidaySundays = scoped.filter(s => s.type === "holiday" || (s.note && s.note.toLowerCase().includes("feriad")));

  if (!holidaySundays.length) {
    container.innerHTML = `<p style="font-size:0.82rem;color:#64748b;padding:12px;">Nenhum domingo próximo a feriado no período selecionado.</p>`;
    return;
  }

  container.innerHTML = holidaySundays.map(s => `
    <div class="holiday-row ${s.hasClass ? "" : "no-class"}">
      <div class="holiday-info">
        <strong>${s.date} • ${s.q + 1}º Trimestre</strong>
        <span>${s.note || "Feriado / Emenda"}</span>
      </div>
      <select class="toggle-class-select" onchange="toggleSundayClass(${s.num}, this.value)">
        <option value="yes" ${s.hasClass ? "selected" : ""}>✅ Haverá Aula EBD</option>
        <option value="no" ${!s.hasClass ? "selected" : ""}>🚫 Sem Aula (Recesso)</option>
      </select>
    </div>
  `).join("");
}

function toggleSundayClass(sunNum, val) {
  const sun = sundaysState.find(s => s.num === sunNum);
  if (!sun) return;
  sun.hasClass = val === "yes";
  refreshConventionLists();
  updateGlobalCounters();
  showToast(`${sun.date}: ${sun.hasClass ? "Aula confirmada" : "Marcado como sem aula"}.`);
}

function renderPibjiEventsList() {
  const container = document.getElementById("pibjiEventsList");
  const scoped = getScopedSundays();
  const pibjiSundays = scoped.filter(s => s.type === "pibji");

  if (!pibjiSundays.length) {
    container.innerHTML = `<p style="font-size:0.82rem;color:#64748b;padding:12px;">Nenhum episódio interno cadastrado neste período. Use o formulário acima para incluir.</p>`;
    return;
  }

  container.innerHTML = pibjiSundays.map(s => {
    const dateOptions = sundaysState.map(opt =>
      `<option value="${opt.num}" ${opt.num === s.num ? "selected" : ""}>📅 ${opt.date}</option>`
    ).join("");

    return `
      <div class="pibji-event-row ${s.hasClass ? "" : "no-class"}">
        <div class="pibji-event-top">
          <div class="pibji-event-title-edit" contenteditable="true" title="Clique para editar o nome do episódio" onblur="editPibjiEventTitle(${s.num}, this.innerText)">${s.note}</div>
          <button type="button" class="btn-icon-del" title="Remover evento" onclick="removePibjiEvent(${s.num})">✕</button>
        </div>
        <div class="pibji-event-controls">
          <select class="date-swap-select" title="Trocar data do episódio" onchange="movePibjiEventDate(${s.num}, parseInt(this.value, 10))">
            ${dateOptions}
          </select>
          <select class="toggle-class-select" onchange="toggleSundayClass(${s.num}, this.value)">
            <option value="yes" ${s.hasClass ? "selected" : ""}>✅ Com Aula EBD</option>
            <option value="no" ${!s.hasClass ? "selected" : ""}>🚫 Sem Aula EBD</option>
          </select>
        </div>
      </div>
    `;
  }).join("");
}

function movePibjiEventDate(oldSunNum, newSunNum) {
  if (oldSunNum === newSunNum) return;
  const oldSun = sundaysState.find(s => s.num === oldSunNum);
  const newSun = sundaysState.find(s => s.num === newSunNum);
  if (!oldSun || !newSun) return;

  const movedTitle = oldSun.note;
  const movedHasClass = oldSun.hasClass;

  // Limpa o domingo anterior
  oldSun.note = "";
  oldSun.type = "regular";
  oldSun.hasClass = true;

  // Aplica no novo domingo escolhido
  newSun.note = newSun.note && newSun.type === "pibji" ? `${newSun.note} + ${movedTitle}` : movedTitle;
  newSun.type = "pibji";
  newSun.hasClass = movedHasClass;

  refreshConventionLists();
  updateGlobalCounters();
  showToast(`Evento "${movedTitle}" transferido para ${newSun.date}!`);
}

function editPibjiEventTitle(sunNum, newText) {
  const sun = sundaysState.find(s => s.num === sunNum);
  if (sun && newText.trim()) {
    sun.note = newText.trim();
  }
}

function removePibjiEvent(sunNum) {
  const sun = sundaysState.find(s => s.num === sunNum);
  if (!sun) return;
  sun.note = "";
  sun.type = "regular";
  sun.hasClass = true;
  refreshConventionLists();
  updateGlobalCounters();
  showToast(`Episódio removido de ${sun.date}.`);
}

function renderCustomTopicsList() {
  const container = document.getElementById("customTopicsList");
  if (!customTeacherTopics.length) {
    container.innerHTML = `<span style="font-size:0.82rem;color:#64748b;">Nenhum tema próprio adicionado ainda. Use os campos acima para inserir assuntos específicos e escolher a data.</span>`;
    return;
  }

  const scoped = getScopedSundays().filter(s => s.hasClass);

  container.innerHTML = customTeacherTopics.map((t, idx) => {
    const dateOptions = scoped.map(s =>
      `<option value="sun_${s.num}" ${t.sundayNum === s.num ? "selected" : ""}>📅 ${s.date} (${s.q + 1}º Trim.)</option>`
    ).join("");

    return `
      <div class="custom-topic-badge">
        <div>
          <strong>${t.title}</strong> <span style="color:#1d4ed8">(${t.ref})</span>
          <div style="font-size:0.75rem;color:#475569">
            ${t.sundayNum ? `Agendado para o domingo selecionado ao lado` : `Alocação automática no ${t.q + 1}º Trimestre`}
          </div>
        </div>
        <div class="custom-topic-actions">
          <select class="date-swap-select" title="Trocar data ou trimestre do tema" onchange="changeCustomTopicDate(${idx}, this.value)">
            <optgroup label="Trocar Data Exata">
              ${dateOptions}
            </optgroup>
            <optgroup label="Ou por Trimestre">
              <option value="q_0" ${!t.sundayNum && t.q === 0 ? "selected" : ""}>1º Trimestre</option>
              <option value="q_1" ${!t.sundayNum && t.q === 1 ? "selected" : ""}>2º Trimestre</option>
              <option value="q_2" ${!t.sundayNum && t.q === 2 ? "selected" : ""}>3º Trimestre</option>
              <option value="q_3" ${!t.sundayNum && t.q === 3 ? "selected" : ""}>4º Trimestre</option>
            </optgroup>
          </select>
          <button type="button" class="btn-icon-del" title="Remover tema" onclick="removeCustomTopic(${idx})">✕</button>
        </div>
      </div>
    `;
  }).join("");
}

function changeCustomTopicDate(idx, newVal) {
  const topic = customTeacherTopics[idx];
  if (!topic) return;
  if (newVal.startsWith("sun_")) {
    topic.sundayNum = parseInt(newVal.replace("sun_", ""), 10);
    const sObj = sundaysState.find(s => s.num === topic.sundayNum);
    topic.q = sObj ? sObj.q : 0;
    showToast(`Tema "${topic.title}" movido para ${sObj ? sObj.date : "nova data"}!`);
  } else {
    topic.sundayNum = null;
    topic.q = parseInt(newVal.replace("q_", ""), 10);
    showToast(`Tema "${topic.title}" alocado no ${topic.q + 1}º Trimestre!`);
  }
  renderCustomTopicsList();
}

function removeCustomTopic(idx) {
  customTeacherTopics.splice(idx, 1);
  renderCustomTopicsList();
  updateGlobalCounters();
}

function updateGlobalCounters() {
  const scoped = getScopedSundays();
  const activeCount = scoped.filter(s => s.hasClass).length;
  const skippedCount = scoped.length - activeCount;
  const pibjiCount = scoped.filter(s => s.type === "pibji").length;
  const holidayCount = scoped.filter(s => s.type === "holiday").length;

  const startSun = sundaysState.find(s => s.num === scopeStartNum);
  const endSun = sundaysState.find(s => s.num === scopeEndNum);
  const scopeLabel = planScopeMode === "anual"
    ? "Planejamento Anual (2027)"
    : `Período: ${startSun ? startSun.date : ""} a ${endSun ? endSun.date : ""}`;

  document.getElementById("activeSundaysBadge").textContent = activeCount;
  document.getElementById("kpiConfirmedCount").textContent = activeCount;
  document.getElementById("kpiConfirmedSub").textContent = skippedCount > 0
    ? `${scopeLabel} • ${skippedCount} sem aula`
    : scopeLabel;
  document.getElementById("kpiPibjiCount").textContent = pibjiCount;
  document.getElementById("kpiHolidayCount").textContent = holidayCount;
  document.getElementById("kpiCustomTopicsCount").textContent = customTeacherTopics.length;
  document.getElementById("convActiveLessonsCount").textContent = `${activeCount} domingos (${planScopeMode === "anual" ? "Anual" : "Período"})`;

  // Atualizar contagem e estado visual dos cards de trimestre na Etapa 4
  for (let q = 0; q < 4; q++) {
    const qSundaysInScope = scoped.filter(s => s.q === q);
    const qActive = qSundaysInScope.filter(s => s.hasClass).length;
    const el = document.getElementById(`q${q}LessonCount`);
    const cardEl = document.getElementById(`qConfigCard-${q}`);
    if (el) el.textContent = qActive;
    if (cardEl) {
      cardEl.classList.toggle("disabled-quarter", qSundaysInScope.length === 0);
    }
  }
}

// =========================================================
// RADAR DE TEMAS ESQUECIDOS (ETAPA 4)
// =========================================================
function renderForgottenTopics() {
  const grid = document.getElementById("forgottenTopicsGrid");
  grid.innerHTML = FORGOTTEN_TOPICS.map(item => `
    <div class="gap-card" data-topic-id="${item.id}">
      <span class="gap-tag">${item.tag}</span>
      <div class="gap-title">${item.title}</div>
      <div class="gap-why">${item.why}</div>
    </div>
  `).join("");

  grid.querySelectorAll(".gap-card").forEach(card => {
    card.addEventListener("click", () => {
      card.classList.toggle("selected");
    });
  });
}

function loadSampleProfile() {
  document.getElementById("teacherName").value = "Prof. Agnaldo Fernandes";
  document.getElementById("className").value = "Classe de Adultos em Geral";
  document.getElementById("continuingBook").value = "Apocalipse (estamos no capítulo 8)";
  document.getElementById("continuingLessons").value = "13";
  document.getElementById("q1Theme").value = "apocalipse_fim";
  document.getElementById("q2Theme").value = "panorama_at";
  document.getElementById("q3Theme").value = "nt_atos_missao";
  document.getElementById("q4Theme").value = "vida_crista_pratica";
  document.getElementById("teacherNotes").value = "Manter equilíbrio entre exposição bíblica e aplicação prática, respeitando feriados e aniversário da PIBJI.";
  showToast("Exemplo carregado com base no planejamento da PIBJI!");
}

function getTemplateForChoice(key) {
  if (QUARTER_TEMPLATES[key]) return JSON.parse(JSON.stringify(QUARTER_TEMPLATES[key]));
  const map = {
    genesis_criacao: "panorama_at",
    evangelhos_jesus: "nt_atos_missao",
    fundamentos_fe: "vida_crista_pratica",
    profetas_menores: "panorama_at",
    sabedoria_salmos: "panorama_at",
    familia_aliança: "vida_crista_pratica",
    cartas_paulo: "nt_atos_missao",
    sermao_monte: "nt_atos_missao",
    igreja_comunidade: "nt_atos_missao",
    cartas_gerais: "vida_crista_pratica",
    mordomia_etica: "vida_crista_pratica",
    saude_emocional: "vida_crista_pratica"
  };
  return JSON.parse(JSON.stringify(QUARTER_TEMPLATES[map[key] || "vida_crista_pratica"]));
}

// =========================================================
// GERAÇÃO DA GRADE CURRICULAR (ETAPA 5)
// =========================================================
function generateCurriculumPlan() {
  const teacherName = document.getElementById("teacherName").value.trim() || "Professor(a) PIBJI";
  const className = document.getElementById("className").value;
  const division = document.querySelector("input[name='calendarDivision']:checked").value;
  const depth = document.querySelector("input[name='depthLevel']:checked").value;
  const continuingBook = document.getElementById("continuingBook").value.trim();
  const theoryPct = parseInt(document.getElementById("theoryDevotionalSlider").value, 10);
  const devPct = 100 - theoryPct;

  const practices = Array.from(document.querySelectorAll("#devotionalPractices input:checked")).map(i => i.value);
  const focuses = Array.from(document.querySelectorAll("#curriculumFocus input:checked")).map(i => i.value);
  const selectedGapIds = Array.from(document.querySelectorAll(".gap-card.selected")).map(c => c.dataset.topicId);
  const notes = document.getElementById("teacherNotes").value.trim();

  const qKeys = [
    document.getElementById("q1Theme").value,
    document.getElementById("q2Theme").value,
    document.getElementById("q3Theme").value,
    document.getElementById("q4Theme").value
  ];

  const scopedSundays = getScopedSundays();
  const firstActiveQ = scopedSundays.length ? scopedSundays[0].q : 0;

  const quarters = qKeys.map((k, idx) => {
    const tpl = getTemplateForChoice(k);
    if (idx === firstActiveQ && continuingBook) {
      tpl.name = `Continuidade: ${continuingBook}`;
    }
    return tpl;
  });

  // Mapa de temas próprios agendados para datas exatas (sundayNum)
  const exactDateTopicsMap = {};
  customTeacherTopics.forEach(ct => {
    if (ct.sundayNum) {
      exactDateTopicsMap[ct.sundayNum] = ct;
    }
  });

  let activeLessonSeq = 0;
  const allRows = [];

  for (let qIdx = 0; qIdx < 4; qIdx++) {
    const qSundays = scopedSundays.filter(s => s.q === qIdx);
    if (!qSundays.length) continue;

    const baseQueue = [...quarters[qIdx].lessons];

    // Inserir temas próprios alocados apenas por trimestre (sem data exata)
    const quarterOnlyTopics = customTeacherTopics.filter(ct => !ct.sundayNum && ct.q === qIdx);
    quarterOnlyTopics.forEach((ct, idx) => {
      const insertPos = Math.min(2 + idx * 2, baseQueue.length - 1);
      baseQueue.splice(insertPos, 0, {
        title: `[Tema do Professor] ${ct.title}`,
        ref: ct.ref,
        devotional: ct.devotional
      });
    });

    // Inserir temas do Radar de Lacunas nos trimestres seguintes ao inicial
    if (qIdx > firstActiveQ || (qIdx === firstActiveQ && !continuingBook)) {
      const gapIndex = qIdx === firstActiveQ ? 0 : qIdx - firstActiveQ;
      if (selectedGapIds[gapIndex]) {
        const gapObj = FORGOTTEN_TOPICS.find(g => g.id === selectedGapIds[gapIndex]);
        if (gapObj) {
          baseQueue.splice(Math.min(4, baseQueue.length - 1), 0, {
            title: `[Tema Reforçado] ${gapObj.lesson.title}`,
            ref: gapObj.lesson.ref,
            devotional: gapObj.lesson.devotional
          });
        }
      }
    }

    let qLessonCounter = 0;
    let queueCursor = 0;

    qSundays.forEach(sun => {
      if (sun.hasClass) {
        activeLessonSeq++;
        qLessonCounter++;

        // Verifica se há um tema próprio do professor cravado exatamente neste domingo
        const pinnedTopic = exactDateTopicsMap[sun.num];
        let item;
        if (pinnedTopic) {
          item = {
            title: `[Tema Agendado] ${pinnedTopic.title}`,
            ref: pinnedTopic.ref,
            devotional: pinnedTopic.devotional
          };
        } else {
          item = baseQueue[queueCursor] || {
            title: "Estudo Complementar e Revisão do Período",
            ref: "Textos do Trimestre",
            devotional: "Compartilhamento de testemunhos e oração em classe."
          };
          queueCursor++;
        }

        allRows.push({
          sundayNum: sun.num,
          hasClass: true,
          lessonSeq: activeLessonSeq,
          q: qIdx,
          lessonInQ: qLessonCounter,
          date: sun.date,
          calendarNote: sun.note,
          calendarType: sun.type,
          title: item.title,
          ref: item.ref,
          devotional: item.devotional
        });
      } else {
        allRows.push({
          sundayNum: sun.num,
          hasClass: false,
          lessonSeq: null,
          q: qIdx,
          lessonInQ: null,
          date: sun.date,
          calendarNote: sun.note || "Recesso / Domingo Sem Aula EBD",
          calendarType: "recess",
          title: "Sem aula regular de EBD (Confirmado na Convenção)",
          ref: "—",
          devotional: "Participação na programação geral da igreja / família."
        });
      }
    });
  }

  const startSun = sundaysState.find(s => s.num === scopeStartNum);
  const endSun = sundaysState.find(s => s.num === scopeEndNum);

  currentPlan = {
    id: `prof_${Date.now()}`,
    updatedAt: new Date().toLocaleString("pt-BR"),
    teacherName,
    className,
    planScopeMode,
    scopeStartNum,
    scopeEndNum,
    scopeDescription: planScopeMode === "anual"
      ? "Anual Completo (03/01/2027 a 26/12/2027)"
      : `Período (${startSun ? startSun.date : ""} a ${endSun ? endSun.date : ""})`,
    division,
    depth,
    continuingBook,
    theoryPct,
    devPct,
    practices,
    focuses,
    selectedGapIds,
    customTeacherTopics: JSON.parse(JSON.stringify(customTeacherTopics)),
    sundaysSnapshot: JSON.parse(JSON.stringify(sundaysState)),
    totalActiveLessons: activeLessonSeq,
    notes,
    quarterNames: quarters.map(q => q.name),
    lessons: allRows
  };

  renderReviewStep();
  goToStep(5);
  showToast(`Grade gerada (${currentPlan.scopeDescription}) com ${activeLessonSeq} aulas!`);
}

function renderReviewStep() {
  if (!currentPlan) return;
  document.getElementById("reviewTeacherHeader").textContent = `${currentPlan.teacherName} (${currentPlan.className})`;

  document.getElementById("planSummaryBanner").innerHTML = `
    <div class="summary-item">
      <span>Horizonte & Aulas</span>
      <strong>${currentPlan.scopeDescription} • ${currentPlan.totalActiveLessons} aula(s)</strong>
    </div>
    <div class="summary-item">
      <span>Equilíbrio da Aula (50 min)</span>
      <strong>${currentPlan.theoryPct}% Teoria (${Math.round(currentPlan.theoryPct*0.5)}m) / ${currentPlan.devPct}% Devocional (${Math.round(currentPlan.devPct*0.5)}m)</strong>
    </div>
    <div class="summary-item">
      <span>Práticas Devocionais</span>
      <strong>${currentPlan.practices.length ? currentPlan.practices.join(", ") : "Oração e leitura bíblica"}</strong>
    </div>
    <div class="summary-item">
      <span>Temas Extras & Lacunas</span>
      <strong>${currentPlan.customTeacherTopics.length} próprio(s) + ${currentPlan.selectedGapIds.length} reforçado(s)</strong>
    </div>
  `;

  // Mostrar/ocultar abas conforme trimestres presentes no plano gerado
  const presentQuarters = [...new Set(currentPlan.lessons.map(l => l.q))];
  document.querySelectorAll(".q-tab").forEach(tab => {
    tab.classList.remove("active");
    if (tab.dataset.q === "all") {
      tab.classList.add("active");
      tab.style.display = "inline-block";
    } else {
      const qNum = parseInt(tab.dataset.q, 10);
      tab.style.display = presentQuarters.includes(qNum) ? "inline-block" : "none";
    }
  });

  renderLessonsTable("all");
}

function renderLessonsTable(filterQ) {
  if (!currentPlan) return;
  const container = document.getElementById("lessonsContainer");
  const presentQuarters = [...new Set(currentPlan.lessons.map(l => l.q))];
  const quartersToShow = filterQ === "all" ? presentQuarters : [parseInt(filterQ, 10)];
  const qRanges = ["Jan – Mar 2027", "Abr – Jun 2027", "Jul – Set 2027", "Out – Dez 2027"];

  container.innerHTML = quartersToShow.map(qIdx => {
    const qRows = currentPlan.lessons.filter(l => l.q === qIdx);
    if (!qRows.length) return "";
    const activeInQ = qRows.filter(l => l.hasClass).length;

    const rowsHtml = qRows.map(row => {
      const rowIdxInPlan = currentPlan.lessons.findIndex(l => l.sundayNum === row.sundayNum);
      let badgeHtml = "";
      if (row.calendarNote) {
        const cls = !row.hasClass ? "recess" : (row.calendarType === "pibji" ? "pibji" : "holiday");
        badgeHtml = `<div class="event-badge ${cls}">${row.calendarNote}</div>`;
      }

      if (!row.hasClass) {
        return `
          <tr class="row-no-class">
            <td><strong>Recesso</strong><br><small>Sem Aula</small></td>
            <td><span class="date-pill" style="background:#fee2e2;color:#be123c">${row.date}</span>${badgeHtml}</td>
            <td colspan="3"><em>${row.title}</em></td>
          </tr>
        `;
      }

      return `
        <tr>
          <td><strong>#${row.lessonInQ}</strong><br><small style="color:#64748b">Aula ${row.lessonSeq}</small></td>
          <td><span class="date-pill">${row.date}</span>${badgeHtml}</td>
          <td>
            <div class="editable-cell" contenteditable="true" onblur="updateLessonField(${rowIdxInPlan}, 'title', this.innerText)">${row.title}</div>
          </td>
          <td>
            <div class="editable-cell" contenteditable="true" onblur="updateLessonField(${rowIdxInPlan}, 'ref', this.innerText)"><strong>${row.ref}</strong></div>
          </td>
          <td>
            <div class="editable-cell" contenteditable="true" onblur="updateLessonField(${rowIdxInPlan}, 'devotional', this.innerText)">${row.devotional}</div>
          </td>
        </tr>
      `;
    }).join("");

    return `
      <div class="quarter-block">
        <div class="quarter-block-header">
          <h3>${qIdx + 1}º Trimestre (${qRanges[qIdx]}) — ${currentPlan.quarterNames[qIdx]}</h3>
          <span>${activeInQ} Aulas Confirmadas</span>
        </div>
        <table class="lessons-table">
          <thead>
            <tr>
              <th style="width:74px">Lição</th>
              <th style="width:170px">Domingo / Evento</th>
              <th>Tema & Conteúdo Teórico (Editável)</th>
              <th style="width:140px">Texto Bíblico</th>
              <th>Foco Devocional & Vivência (Editável)</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }).join("");
}

function updateLessonField(planIdx, field, value) {
  if (currentPlan && currentPlan.lessons[planIdx]) {
    currentPlan.lessons[planIdx][field] = value.trim();
  }
}

// =========================================================
// PERSISTÊNCIA DE VÁRIOS PROFESSORES
// =========================================================
function getSavedTeachers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCurrentTeacher(startNewAfter) {
  if (!currentPlan) return;
  const list = getSavedTeachers();
  const existingIdx = list.findIndex(t => t.teacherName.toLowerCase() === currentPlan.teacherName.toLowerCase() && t.className === currentPlan.className);
  currentPlan.updatedAt = new Date().toLocaleString("pt-BR");

  if (existingIdx >= 0) {
    list[existingIdx] = currentPlan;
  } else {
    list.push(currentPlan);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  updateSavedTeachersUI();
  showToast(`Registro de ${currentPlan.teacherName} salvo com sucesso!`);

  if (startNewAfter) {
    resetFormForNewTeacher();
  }
}

function resetFormForNewTeacher() {
  document.getElementById("teacherName").value = "";
  document.getElementById("continuingBook").value = "";
  document.getElementById("teacherNotes").value = "";
  customTeacherTopics = [];
  refreshConventionLists();
  updateGlobalCounters();
  currentPlan = null;
  goToStep(1);
  showToast("Pronto para cadastrar o planejamento de outro professor!");
}

function updateSavedTeachersUI() {
  const list = getSavedTeachers();
  document.getElementById("savedCount").textContent = list.length;
  const container = document.getElementById("savedTeachersList");

  if (!list.length) {
    container.innerHTML = `<p style="color:#64748b;text-align:center;padding:24px;">Nenhum professor salvo ainda. Conclua a Etapa 5 para salvar o primeiro registro.</p>`;
    return;
  }

  container.innerHTML = list.map((t, idx) => `
    <div class="teacher-item">
      <div>
        <strong>${t.teacherName}</strong> • <span style="color:#1d4ed8;font-weight:600">${t.className}</span>
        <div style="font-size:0.8rem;color:#64748b">${t.scopeDescription || "Anual"} | ${t.totalActiveLessons || 52} aulas | Salvo em: ${t.updatedAt}</div>
      </div>
      <div class="teacher-item-actions">
        <button class="btn btn-sm btn-soft" onclick="loadSavedTeacher(${idx})">Abrir & Revisar</button>
        <button class="btn btn-sm btn-outline" style="color:#be123c" onclick="deleteSavedTeacher(${idx})">Excluir</button>
      </div>
    </div>
  `).join("");
}

function loadSavedTeacher(idx) {
  const list = getSavedTeachers();
  if (!list[idx]) return;
  currentPlan = list[idx];
  if (currentPlan.sundaysSnapshot) {
    sundaysState = JSON.parse(JSON.stringify(currentPlan.sundaysSnapshot));
  }
  if (currentPlan.customTeacherTopics) {
    customTeacherTopics = JSON.parse(JSON.stringify(currentPlan.customTeacherTopics));
  }
  planScopeMode = currentPlan.planScopeMode || "anual";
  scopeStartNum = currentPlan.scopeStartNum || 1;
  scopeEndNum = currentPlan.scopeEndNum || 52;

  refreshConventionLists();
  updateGlobalCounters();
  closeModal("teachersModal");
  renderReviewStep();
  goToStep(5);
  showToast(`Planejamento de ${currentPlan.teacherName} carregado!`);
}

function deleteSavedTeacher(idx) {
  const list = getSavedTeachers();
  list.splice(idx, 1);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  updateSavedTeachersUI();
  showToast("Registro removido.");
}

function exportCurrentPlanJson() {
  if (!currentPlan) return;
  downloadJson(currentPlan, `grade_ebd_2027_${currentPlan.teacherName.toLowerCase().replace(/\s+/g, "_")}.json`);
}

function exportAllTeachersJson() {
  const list = getSavedTeachers();
  if (!list.length) {
    showToast("Salve pelo menos um professor antes de exportar.");
    return;
  }
  downloadJson({ igreja: "PIBJI", ano: 2027, totalProfessores: list.length, registros: list }, "consolidado_ebd_2027_pibji.json");
}

function downloadJson(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Renderização do Calendário Anual 2027 (12 Meses) refletindo decisões da Convenção
function render12MonthCalendar() {
  const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const grid = document.getElementById("calendarGrid12");

  const sundayMap = {};
  sundaysState.forEach(s => { sundayMap[`${s.month}-${s.day}`] = s; });

  let html = "";
  for (let m = 0; m < 12; m++) {
    const firstDay = new Date(2027, m, 1).getDay();
    const daysInMonth = new Date(2027, m + 1, 0).getDate();
    let ebdCount = 0;

    let cells = "<tr>";
    for (let i = 0; i < firstDay; i++) cells += "<td></td>";

    for (let d = 1; d <= daysInMonth; d++) {
      const dow = (firstDay + d - 1) % 7;
      const key = `${m}-${d}`;
      let cls = "";
      let title = "";

      if (sundayMap[key]) {
        const s = sundayMap[key];
        if (!s.hasClass) {
          cls = "cal-day-holiday";
          title = `SEM AULA EBD • ${s.note}`;
        } else {
          ebdCount++;
          cls = s.type === "pibji" ? "cal-day-pibji" : (s.type === "holiday" ? "cal-day-amber" : "cal-day-ebd");
          title = `Aula Confirmada ${s.note ? "• " + s.note : ""}`;
        }
      } else if (HOLIDAYS_2027[key]) {
        cls = HOLIDAYS_2027[key].kind === "holiday" ? "cal-day-holiday" : "cal-day-amber";
        title = HOLIDAYS_2027[key].label;
      }

      cells += `<td class="${cls}" title="${title}">${d}</td>`;
      if (dow === 6 && d < daysInMonth) cells += "</tr><tr>";
    }
    cells += "</tr>";

    html += `
      <div class="cal-month-card">
        <div class="cal-month-title">
          <span>${monthNames[m]} 2027</span>
          <span style="font-size:0.74rem;color:#475569">${ebdCount} aula(s)</span>
        </div>
        <table class="cal-mini-table">
          <thead><tr><th>D</th><th>S</th><th>T</th><th>Q</th><th>Q</th><th>S</th><th>S</th></tr></thead>
          <tbody>${cells}</tbody>
        </table>
      </div>
    `;
  }
  grid.innerHTML = html;
}

function openModal(id) {
  document.getElementById(id).classList.add("open");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3200);
}
