// Estado da Aplicação
let currentStep = 1;
let currentPlan = null;
let sundaysState = JSON.parse(JSON.stringify(INITIAL_PIBJI_SUNDAYS_2027));
let customTeacherTopics = [];
let coTeachers = [];
let planScopeMode = "anual"; // "anual" ou "periodo"
let scopeStartNum = 1;
let scopeEndNum = 52;
const STORAGE_KEY = "pibji_ebd_2027_teachers_v6";

document.addEventListener("DOMContentLoaded", () => {
  initOptionCards();
  initChipCards();
  initDevotionalPracticeCreator();
  initSlider();
  initScopeControls();
  initConventionScreen();
  renderForgottenTopics();
  initUsefulLinksSection();
  render12MonthCalendar();
  updateSavedTeachersUI();
  updateGlobalCounters();

  // Atualiza referências a professores salvos assim que o professor digita seu nome
  const nameInput = document.getElementById("teacherName");
  nameInput.addEventListener("input", () => {
    updateSavedTeachersUI();
  });

  renderCoTeachersList();

  // Botão da Tela 1 (Boas-Vindas) -> Avança para a Tela 2 (Cadastro do Professor & Sala)
  document.getElementById("btnStartWelcome").addEventListener("click", () => {
    goToStep(2);
    setTimeout(() => nameInput.focus(), 180);
  });

  // Botão da Tela 2 (Cadastro do Professor & Sala) -> Valida e avança para a Tela 3 (Panorama)
  document.getElementById("btnConfirmTeacherAndClass").addEventListener("click", () => {
    const nameVal = nameInput.value.trim();
    if (!nameVal) {
      nameInput.focus();
      showToast("Por favor, informe o nome do(a) Professor(a) para continuar.");
      return;
    }
    updateSavedTeachersUI();
    goToStep(3);
  });

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      document.getElementById("btnConfirmTeacherAndClass").click();
    }
  });

  // Cadastro de demais professores na mesma sala (Etapa 2)
  const coInput = document.getElementById("coTeacherNameInput");
  document.getElementById("btnAddCoTeacher").addEventListener("click", addCoTeacherFromInput);
  coInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCoTeacherFromInput();
    }
  });

  // Botões principais
  document.getElementById("btnLoadSample").addEventListener("click", loadSampleProfile);
  document.getElementById("btnGeneratePlan").addEventListener("click", () => generateCurriculumPlan(false));
  document.getElementById("btnSaveTeacherProfile").addEventListener("click", () => saveCurrentTeacher(false));
  document.getElementById("btnExportJson").addEventListener("click", exportCurrentPlanJson);
  document.getElementById("btnExportAllTeachers").addEventListener("click", exportAllTeachersJson);
  document.getElementById("btnOpenWhatsAppModal").addEventListener("click", openWhatsAppShareModal);
  document.getElementById("btnSendWhatsAppJson").addEventListener("click", sendPlanJsonViaWhatsApp);
  document.getElementById("btnDownloadJsonFromWaModal").addEventListener("click", exportCurrentPlanJson);

  // Botões movidos para o primeiro menu de cabeçalho (Grade 2027 & Links Úteis)
  const btnTopbarGrade = document.getElementById("btnTopbarGrade2027");
  if (btnTopbarGrade) {
    btnTopbarGrade.addEventListener("click", () => {
      if (!hasRegisteredPlan()) {
        showToast("Cadastre ou gere um planejamento primeiro para acessar a Grade 2027.");
        return;
      }
      if (!currentPlan) {
        const saved = getSavedTeachers();
        if (saved.length > 0) {
          loadSavedTeacher(saved.length - 1);
          return;
        }
      }
      goToStep(8);
    });
  }

  const btnTopbarLinks = document.getElementById("btnTopbarLinksUteis");
  if (btnTopbarLinks) {
    btnTopbarLinks.addEventListener("click", () => {
      goToStep(9);
    });
  }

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
      if (targetStep === 8 && !currentPlan) {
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
// TRANSIÇÃO DE TELA (DIREITA -> ESQUERDA) + FUNDO EM DEGRADÊ
// =========================================================

function hasRegisteredPlan() {
  if (currentPlan && Array.isArray(currentPlan.lessons) && currentPlan.lessons.length > 0) {
    return true;
  }
  const saved = getSavedTeachers();
  return Array.isArray(saved) && saved.length > 0;
}

function updateTopbarNavState() {
  const btnGrade = document.getElementById("btnTopbarGrade2027");
  const btnLinks = document.getElementById("btnTopbarLinksUteis");
  const available = hasRegisteredPlan();

  if (btnGrade) {
    btnGrade.disabled = !available;
    btnGrade.classList.toggle("is-locked", !available);
    btnGrade.classList.toggle("active-view", currentStep === 8);
    btnGrade.title = available
      ? "Abrir a Grade Curricular 2027 cadastrada"
      : "Disponível somente após gerar ou cadastrar um Planejamento";
  }
  if (btnLinks) {
    btnLinks.classList.toggle("active-view", currentStep === 9);
  }
}

function goToStep(step) {
  if (step === currentStep) return;
  const isAdvancing = step > currentStep;
  currentStep = step;

  document.body.className = `bg-theme-${step}`;

  document.querySelectorAll(".step-panel").forEach(p => {
    p.classList.remove("active", "slide-from-right", "slide-from-left");
  });

  const targetPanel = document.getElementById(`step-${step}`);
  targetPanel.classList.add("active");
  void targetPanel.offsetWidth;
  targetPanel.classList.add(isAdvancing ? "slide-from-right" : "slide-from-left");

  document.querySelectorAll(".step-pill").forEach(pill => {
    const s = parseInt(pill.dataset.step, 10);
    pill.classList.remove("active", "done");
    if (s === step) pill.classList.add("active");
    if (s < step) pill.classList.add("done");
  });

  if (step === 3) {
    const tName = document.getElementById("teacherName").value.trim() || "Professor(a)";
    const cName = document.getElementById("className").value;
    const teamSuffix = coTeachers.length > 0 ? ` + ${coTeachers.length} prof. na sala` : "";
    document.getElementById("welcomeTeacherDisplay").textContent = `${tName} (${cName}${teamSuffix})`;
    updateGlobalCounters();
  }

  if (step === 5) {
    refreshConventionLists();
  }

  updateTopbarNavState();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// =========================================================
// CONTROLES DE ESCOPO: ANUAL OU POR PERÍODO (ETAPA 3)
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
    bindChipToggle(card);
  });
}

function bindChipToggle(card) {
  card.addEventListener("click", (e) => {
    if (e.target.closest(".btn-icon-del")) return;
    e.preventDefault();
    const cb = card.querySelector("input[type='checkbox']");
    cb.checked = !cb.checked;
    card.classList.toggle("selected", cb.checked);
  });
}

// =========================================================
// CRIADOR DE NOVAS PRÁTICAS DEVOCIONAIS (ETAPA 5)
// =========================================================
function initDevotionalPracticeCreator() {
  const btnAdd = document.getElementById("btnAddDevotionalPractice");
  const titleInput = document.getElementById("newPracticeTitle");
  const descInput = document.getElementById("newPracticeDesc");
  const grid = document.getElementById("devotionalPractices");

  const addPractice = () => {
    const title = titleInput.value.trim();
    const desc = descInput.value.trim() || "Prática devocional personalizada definida pelo professor.";
    if (!title) {
      titleInput.focus();
      showToast("Informe o nome da nova prática devocional.");
      return;
    }

    const label = document.createElement("label");
    label.className = "chip-card selected";
    label.innerHTML = `
      <input type="checkbox" value="${title}" checked />
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
        <span class="chip-title">✨ ${title}</span>
        <button type="button" class="btn-icon-del" title="Remover opção" onclick="this.closest('.chip-card').remove()">✕</button>
      </div>
      <span class="chip-sub">${desc}</span>
    `;

    grid.appendChild(label);
    bindChipToggle(label);

    titleInput.value = "";
    descInput.value = "";
    showToast(`Prática devocional "${title}" criada e selecionada!`);
  };

  btnAdd.addEventListener("click", addPractice);
  titleInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addPractice();
    }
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
// TELA DE CONVENÇÃO (ETAPA 4) & AÇÕES DE EVENTOS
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
    showToast(`Evento "${title}" incluído em ${sun.date}!`);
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

function toggleSundayClass(sunNum, val, regenerateAfter = false) {
  const sun = sundaysState.find(s => s.num === sunNum);
  if (!sun) return;
  sun.hasClass = val === "yes";
  refreshConventionLists();
  updateGlobalCounters();
  if (regenerateAfter && currentStep === 8) {
    generateCurriculumPlan(true);
  }
  showToast(`${sun.date}: ${sun.hasClass ? "Aula confirmada" : "Marcado como sem aula"}.`);
}

function renderPibjiEventsList() {
  const container = document.getElementById("pibjiEventsList");
  const scoped = getScopedSundays();
  const pibjiSundays = scoped.filter(s => s.type === "pibji");

  if (!pibjiSundays.length) {
    container.innerHTML = `<p style="font-size:0.82rem;color:#64748b;padding:12px;">Nenhum evento interno cadastrado neste período. Use o formulário acima para incluir.</p>`;
    return;
  }

  container.innerHTML = pibjiSundays.map(s => {
    const dateOptions = sundaysState.map(opt =>
      `<option value="${opt.num}" ${opt.num === s.num ? "selected" : ""}>📅 ${opt.date}</option>`
    ).join("");

    return `
      <div class="pibji-event-row ${s.hasClass ? "" : "no-class"}">
        <div class="pibji-event-top">
          <div class="pibji-event-title-edit" contenteditable="true" title="Clique para editar o nome do evento" onblur="editPibjiEventTitle(${s.num}, this.innerText)">${s.note}</div>
          <button type="button" class="btn-icon-del" title="Remover evento" onclick="removePibjiEvent(${s.num})">✕</button>
        </div>
        <div class="pibji-event-controls">
          <select class="date-swap-select" title="Trocar data do evento" onchange="movePibjiEventDate(${s.num}, parseInt(this.value, 10))">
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

  oldSun.note = "";
  oldSun.type = "regular";
  oldSun.hasClass = true;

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
    updateGlobalCounters();
  }
}

function removePibjiEvent(sunNum) {
  const sun = sundaysState.find(s => s.num === sunNum);
  if (!sun) return;
  const oldName = sun.note;
  sun.note = "";
  sun.type = "regular";
  sun.hasClass = true;
  refreshConventionLists();
  updateGlobalCounters();
  showToast(`Evento "${oldName}" excluído de ${sun.date}.`);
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
  const totalYearSundays = sundaysState.length; // 52 domingos no ano
  const yearSkippedCount = sundaysState.filter(s => !s.hasClass).length;
  const totalAvailableYear = totalYearSundays - yearSkippedCount;

  const scoped = getScopedSundays();
  const activeScopedCount = scoped.filter(s => s.hasClass).length;
  const pibjiList = scoped.filter(s => s.type === "pibji");
  const holidayList = scoped.filter(s => s.type === "holiday");

  const startSun = sundaysState.find(s => s.num === scopeStartNum);
  const endSun = sundaysState.find(s => s.num === scopeEndNum);
  const scopeLabel = planScopeMode === "anual"
    ? "Planejamento Anual Completo (03/01/2027 a 26/12/2027)"
    : `Período Escolhido: ${startSun ? startSun.date : ""} a ${endSun ? endSun.date : ""} (${activeScopedCount} aulas)`;

  document.getElementById("activeSundaysBadge").textContent = totalAvailableYear;
  document.getElementById("kpiTotalYearCount").textContent = totalYearSundays;
  document.getElementById("kpiAvailableLessonsCount").textContent = `${totalAvailableYear} Domingos`;
  document.getElementById("kpiAvailableFormula").textContent = `(${totalYearSundays} domingos do ano − ${yearSkippedCount} sem aula)`;
  document.getElementById("kpiConfirmedSub").textContent = scopeLabel;
  document.getElementById("kpiPibjiCount").textContent = pibjiList.length;
  document.getElementById("kpiHolidayCount").textContent = holidayList.length;
  document.getElementById("convActiveLessonsCount").textContent = `${activeScopedCount} domingos (${totalAvailableYear} no ano)`;

  const qCounts = [0, 1, 2, 3].map(q => scoped.filter(s => s.q === q && s.hasClass).length);
  const detailBox = document.getElementById("overviewScopeDetail");
  if (detailBox) {
    detailBox.textContent = `1º Trim: ${qCounts[0]} aulas • 2º Trim: ${qCounts[1]} aulas • 3º Trim: ${qCounts[2]} aulas • 4º Trim: ${qCounts[3]} aulas`;
  }

  const pibjiUl = document.getElementById("overviewPibjiList");
  if (pibjiUl) {
    if (!pibjiList.length) {
      pibjiUl.innerHTML = `<li>Nenhum evento interno neste período.</li>`;
    } else {
      pibjiUl.innerHTML = pibjiList.map(ev => {
        const dateOptions = sundaysState.map(opt =>
          `<option value="${opt.num}" ${opt.num === ev.num ? "selected" : ""}>📅 ${opt.date}</option>`
        ).join("");
        return `
          <li class="overview-event-item">
            <div class="overview-event-top">
              <span class="overview-event-name">${ev.note}</span>
              <button type="button" class="btn-icon-del" title="Excluir evento" onclick="removePibjiEvent(${ev.num})">✕</button>
            </div>
            <div class="overview-event-controls">
              <select class="date-swap-select" title="Trocar data do evento" onchange="movePibjiEventDate(${ev.num}, parseInt(this.value, 10))">
                ${dateOptions}
              </select>
              <span style="font-size:0.72rem;color:#047857;font-weight:600">${ev.q + 1}º Trim.</span>
            </div>
          </li>
        `;
      }).join("");
    }
  }

  const holidayUl = document.getElementById("overviewHolidayList");
  if (holidayUl) {
    holidayUl.innerHTML = holidayList.length
      ? holidayList.map(hol => `<li><strong>${hol.date}</strong> — ${hol.note} (${hol.hasClass ? "Com aula" : "Sem aula"})</li>`).join("")
      : `<li>Nenhum domingo próximo a feriado neste período.</li>`;
  }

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
// RADAR DE TEMAS ESQUECIDOS (ETAPA 6)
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


function getRotatingTeachersPool(mainTeacherName, mainRole, extraTeachers) {
  const pool = [{ name: mainTeacherName, role: mainRole }];
  (extraTeachers || []).forEach(ct => {
    const r = (ct.role || "").toLowerCase();
    // Inclui na escala automática os professores titulares ou em revezamento
    if (!r.includes("substituto") && !r.includes("suplente") && !r.includes("auxiliar") && !r.includes("apoio")) {
      pool.push({ name: ct.name, role: ct.role });
    }
  });
  return pool;
}

function assignLessonTeacher(pool, mainRole, activeLessonIndex, quarterIdx, monthIdx) {
  if (!pool || pool.length <= 1) {
    return pool && pool[0] ? pool[0].name : "Professor(a)";
  }
  const roleLow = (mainRole || "").toLowerCase();
  if (roleLow.includes("único") || roleLow.includes("substituto") || roleLow.includes("auxiliar")) {
    return pool[0].name;
  }
  if (roleLow.includes("quinzenal")) {
    const idx = Math.floor(activeLessonIndex / 2) % pool.length;
    return pool[idx].name;
  }
  if (roleLow.includes("mensal")) {
    const idx = monthIdx % pool.length;
    return pool[idx].name;
  }
  if (roleLow.includes("trimestre") || roleLow.includes("bloco")) {
    const idx = quarterIdx % pool.length;
    return pool[idx].name;
  }
  // Padrão: Revezamento Semanal (1x1)
  return pool[activeLessonIndex % pool.length].name;
}

function loadSampleProfile() {
  document.getElementById("teacherName").value = "Prof. Agnaldo Fernandes";
  document.getElementById("teacherRole").value = "Revezamento Semanal (1x1 — Alterna cada domingo)";
  document.getElementById("className").value = "Classe de Adultos em Geral";
  coTeachers = [
    { id: "ct_sample_1", name: "Profa. Patrícia Rosa", role: "Revezamento Semanal (1x1 — Alterna cada domingo)" }
  ];
  renderCoTeachersList();
  document.getElementById("continuingBook").value = "Apocalipse (estamos no capítulo 8)";
  document.getElementById("continuingLessons").value = "13";
  document.getElementById("q1Theme").value = "apocalipse_fim";
  document.getElementById("q2Theme").value = "panorama_at";
  document.getElementById("q3Theme").value = "nt_atos_missao";
  document.getElementById("q4Theme").value = "vida_crista_pratica";
  document.getElementById("teacherNotes").value = "Manter equilíbrio entre exposição bíblica e aplicação prática, respeitando feriados e aniversário da PIBJI.";
  updateSavedTeachersUI();
  showToast("Exemplo carregado com professor e equipe da sala!");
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
// GERAÇÃO E VALIDAÇÃO DA GRADE CURRICULAR (ETAPA 7)
// =========================================================
function generateCurriculumPlan(keepCurrentStep = false) {
  const stayOnCurrentStep = keepCurrentStep === true;
  const teacherName = document.getElementById("teacherName").value.trim() || "Professor(a) PIBJI";
  const teacherRole = document.getElementById("teacherRole") ? document.getElementById("teacherRole").value : "Titular Único (Todas as aulas)";
  const className = document.getElementById("className").value;
  const rotatingPool = getRotatingTeachersPool(teacherName, teacherRole, coTeachers);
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

  // Agrupa temas próprios com data exata para detectar conflitos (mesma data) ou datas truncadas
  const exactDateTopicsBySunday = {};
  const truncatedTopics = [];

  customTeacherTopics.forEach(ct => {
    if (ct.sundayNum) {
      const sunObj = sundaysState.find(s => s.num === ct.sundayNum);
      if (!sunObj || !sunObj.hasClass || ct.sundayNum < scopeStartNum || ct.sundayNum > scopeEndNum) {
        truncatedTopics.push({
          title: ct.title,
          date: sunObj ? sunObj.date : "Data inválida",
          reason: !sunObj
            ? "Data não pertence a um domingo válido de 2027"
            : !sunObj.hasClass
              ? "Domingo marcado como SEM AULA (recesso/evento)"
              : "Data fora do período selecionado na Etapa 3"
        });
      }
      if (!exactDateTopicsBySunday[ct.sundayNum]) {
        exactDateTopicsBySunday[ct.sundayNum] = [];
      }
      exactDateTopicsBySunday[ct.sundayNum].push(ct);
    }
  });

  let activeLessonSeq = 0;
  const allRows = [];

  for (let qIdx = 0; qIdx < 4; qIdx++) {
    const qSundays = scopedSundays.filter(s => s.q === qIdx);
    if (!qSundays.length) continue;

    const baseQueue = [...quarters[qIdx].lessons];

    const quarterOnlyTopics = customTeacherTopics.filter(ct => !ct.sundayNum && ct.q === qIdx);
    quarterOnlyTopics.forEach((ct, idx) => {
      const insertPos = Math.min(2 + idx * 2, baseQueue.length - 1);
      baseQueue.splice(insertPos, 0, {
        title: `[Tema do Professor] ${ct.title}`,
        ref: ct.ref,
        devotional: ct.devotional
      });
    });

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

        const pinnedList = exactDateTopicsBySunday[sun.num] || [];
        let item;
        if (pinnedList.length > 0) {
          item = {
            title: pinnedList.map(p => `[Tema Agendado] ${p.title}`).join(" / "),
            ref: pinnedList.map(p => p.ref).join(" | "),
            devotional: pinnedList.map(p => p.devotional).join(" ")
          };
        } else {
          item = baseQueue[queueCursor] || {
            title: "Estudo Complementar e Revisão do Período",
            ref: "Textos do Trimestre",
            devotional: "Compartilhamento de testemunhos e oração em classe."
          };
          queueCursor++;
        }

        const assignedTeacher = assignLessonTeacher(rotatingPool, teacherRole, activeLessonSeq - 1, qIdx, sun.month);

        allRows.push({
          sundayNum: sun.num,
          hasClass: true,
          lessonSeq: activeLessonSeq,
          q: qIdx,
          lessonInQ: qLessonCounter,
          date: sun.date,
          calendarNote: sun.note,
          calendarType: sun.type,
          pinnedCount: pinnedList.length,
          teacher: assignedTeacher,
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
          calendarType: sun.type === "holiday" ? "holiday" : "recess",
          pinnedCount: 0,
          teacher: "—",
          title: "Sem aula regular de EBD",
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
    createdAt: new Date().toLocaleString("pt-BR"),
    updatedAt: new Date().toLocaleString("pt-BR"),
    teacherName,
    teacherRole,
    className,
    coTeachers: JSON.parse(JSON.stringify(coTeachers)),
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
    truncatedTopics,
    notes,
    quarterNames: quarters.map(q => q.name),
    lessons: allRows
  };

  updateTopbarNavState();
  renderReviewStep();
  if (!stayOnCurrentStep) {
    goToStep(8);
    showToast(`Grade gerada (${currentPlan.scopeDescription}) com ${activeLessonSeq} aulas!`);
  }
}

// Função dedicada para validar datas truncadas ou estudos que coincidam na mesma data
function validatePlanSchedule(plan) {
  const issues = [];
  if (!plan) return issues;

  // 1. Verificar datas truncadas (fora do padrão DD/MM/2027 ou domingo inexistente/sem aula)
  const validDatesSet = new Set(sundaysState.map(s => s.date));
  const seenDates = {};

  plan.lessons.forEach(row => {
    const cleanDate = (row.date || "").trim();
    if (!/^\d{2}\/\d{2}\/2027$/.test(cleanDate) || !validDatesSet.has(cleanDate)) {
      issues.push({
        type: "truncated",
        sundayNum: row.sundayNum,
        message: `Data truncada ou inválida detectada na grade: "${cleanDate || "(vazia)"}" (${row.title}).`
      });
    }

    if (seenDates[cleanDate]) {
      issues.push({
        type: "collision",
        sundayNum: row.sundayNum,
        message: `Conflito de data: mais de um bloco ocupa o domingo ${cleanDate}.`
      });
    }
    seenDates[cleanDate] = true;

    // 2. Verificar múltiplos estudos agendados para a mesma data
    if (row.pinnedCount && row.pinnedCount > 1) {
      issues.push({
        type: "collision",
        sundayNum: row.sundayNum,
        message: `Estudos coincidentes na mesma data (${cleanDate}): ${row.pinnedCount} temas próprios foram agendados para este mesmo domingo.`
      });
    }
  });

  // 3. Verificar temas próprios agendados para domingos sem aula ou fora do escopo
  if (plan.truncatedTopics && plan.truncatedTopics.length > 0) {
    plan.truncatedTopics.forEach(tt => {
      issues.push({
        type: "truncated",
        message: `Tema "${tt.title}" em ${tt.date}: ${tt.reason}.`
      });
    });
  }

  return issues;
}

function renderValidationBanner() {
  const box = document.getElementById("validationStatusBox");
  if (!box || !currentPlan) return;

  const issues = validatePlanSchedule(currentPlan);
  if (issues.length === 0) {
    box.className = "validation-panel valid";
    box.innerHTML = `
      <strong>✅ Validação de Calendário Concluída:</strong> Nenhuma data truncada e nenhum conflito de estudos coincidentes na mesma data foram encontrados.
    `;
  } else {
    box.className = "validation-panel warning";
    box.innerHTML = `
      <strong>⚠️ Atenção — Foram encontradas ${issues.length} ocorrência(s) na validação de datas:</strong>
      <ul>
        ${issues.map(i => `<li>${i.message}</li>`).join("")}
      </ul>
    `;
  }
}

function renderReviewStep() {
  if (!currentPlan) return;
  const coNames = (currentPlan.coTeachers && currentPlan.coTeachers.length)
    ? ` • Equipe: ${currentPlan.coTeachers.map(c => c.name).join(", ")}`
    : "";
  document.getElementById("reviewTeacherHeader").textContent = `${currentPlan.teacherName} (${currentPlan.className}${coNames})`;
  renderValidationBanner();
  render12MonthCalendar();

  document.getElementById("planSummaryBanner").innerHTML = `
    <div class="summary-item">
      <span>Horizonte & Revezamento</span>
      <strong>${currentPlan.scopeDescription} • ${currentPlan.totalActiveLessons} aula(s) (${currentPlan.teacherRole || "Titular"})</strong>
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
      const sunObj = sundaysState.find(s => s.num === row.sundayNum);
      const isHolidayRow = sunObj && (sunObj.type === "holiday" || (sunObj.note && sunObj.note.toLowerCase().includes("feriad")));
      const hasCollision = row.pinnedCount && row.pinnedCount > 1;

      let badgeHtml = "";
      if (row.calendarNote) {
        const cls = !row.hasClass ? "recess" : (row.calendarType === "pibji" ? "pibji" : "holiday");
        badgeHtml = `<div class="event-badge ${cls}">${row.calendarNote}</div>`;
      }

      // Controle direto na Etapa 7 para alterar domingos próximos a feriados (Com Aula / Sem Aula)
      let holidayActionHtml = "";
      if (isHolidayRow) {
        holidayActionHtml = `
          <div style="margin-top:6px;">
            <select class="date-swap-select" style="font-size:0.72rem;padding:3px 6px;" title="Alterar status deste domingo próximo a feriado" onchange="toggleSundayClass(${row.sundayNum}, this.value, true)">
              <option value="yes" ${row.hasClass ? "selected" : ""}>✅ Com Aula EBD</option>
              <option value="no" ${!row.hasClass ? "selected" : ""}>🚫 Sem Aula (Recesso)</option>
            </select>
          </div>
        `;
      }

      if (!row.hasClass) {
        return `
          <tr class="row-no-class">
            <td><strong>Recesso</strong><br><small>Sem Aula</small></td>
            <td>
              <span class="date-pill editable-cell" contenteditable="true" style="background:#fee2e2;color:#be123c" onblur="updateLessonDate(${rowIdxInPlan}, this.innerText)">${row.date}</span>
              ${badgeHtml}
              ${holidayActionHtml}
            </td>
            <td colspan="4"><em>${row.title}</em></td>
          </tr>
        `;
      }

      const assignedName = row.teacher || currentPlan.teacherName;
      const roomTeachers = [
        { name: currentPlan.teacherName, role: currentPlan.teacherRole || "Responsável" },
        ...(currentPlan.coTeachers || [])
      ];
      if (!roomTeachers.some(rt => rt.name === assignedName)) {
        roomTeachers.push({ name: assignedName, role: "Convidado(a)" });
      }

      const teacherOptionsHtml = roomTeachers.map(rt =>
        `<option value="${rt.name.replace(/"/g, '&quot;')}" ${rt.name === assignedName ? "selected" : ""}>👤 ${rt.name}</option>`
      ).join("") + `<option value="__custom__">✏️ Digitar outro nome...</option>`;

      const matchedMember = roomTeachers.find(rt => rt.name === assignedName);
      const roleCaption = matchedMember ? matchedMember.role : "Professor(a) da Aula";

      return `
        <tr class="${hasCollision ? "row-conflict" : ""}">
          <td><strong>#${row.lessonInQ}</strong><br><small style="color:#64748b">Aula ${row.lessonSeq}</small></td>
          <td>
            <span class="date-pill editable-cell" contenteditable="true" title="Clique para editar a data" onblur="updateLessonDate(${rowIdxInPlan}, this.innerText)">${row.date}</span>
            ${badgeHtml}
            ${holidayActionHtml}
          </td>
          <td>
            <select class="lesson-teacher-select" title="Selecione o(a) professor(a) que dará esta aula" onchange="handleLessonTeacherSelect(${rowIdxInPlan}, this)">
              ${teacherOptionsHtml}
            </select>
            <span class="lesson-teacher-tag">${roleCaption}</span>
          </td>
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
        <div class="table-responsive">
          <table class="lessons-table">
            <thead>
              <tr>
                <th style="width:72px">Lição</th>
                <th style="width:175px">Domingo / Evento</th>
                <th style="width:185px">Professor(a) da Aula</th>
                <th>Tema & Conteúdo Teórico (Editável)</th>
                <th style="width:135px">Texto Bíblico</th>
                <th>Foco Devocional & Vivência (Editável)</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }).join("");
}

function updateLessonDate(planIdx, newDateText) {
  if (currentPlan && currentPlan.lessons[planIdx]) {
    currentPlan.lessons[planIdx].date = newDateText.trim();
    renderValidationBanner();
  }
}

function updateLessonField(planIdx, field, value) {
  if (currentPlan && currentPlan.lessons[planIdx]) {
    currentPlan.lessons[planIdx][field] = value.trim();
  }
}

function handleLessonTeacherSelect(planIdx, selectEl) {
  if (!currentPlan || !currentPlan.lessons[planIdx]) return;
  let chosen = selectEl.value;
  if (chosen === "__custom__") {
    const customName = window.prompt("Digite o nome do(a) professor(a) que ministrará esta aula:", currentPlan.lessons[planIdx].teacher || "");
    if (!customName || !customName.trim()) {
      renderLessonsTable(document.querySelector(".q-tab.active")?.dataset.q || "all");
      return;
    }
    chosen = customName.trim();
  }
  currentPlan.lessons[planIdx].teacher = chosen;
  renderLessonsTable(document.querySelector(".q-tab.active")?.dataset.q || "all");
  showToast(`Aula ${currentPlan.lessons[planIdx].date} atribuída a ${chosen}.`);
}

// =========================================================
// PERSISTÊNCIA DE PROFESSORES (COM NOME E DATA DE CRIAÇÃO)
// =========================================================
function getSavedTeachers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCurrentTeacher(returnToInitialAfter) {
  if (!currentPlan) return;

  // Valida antes de salvar e alerta caso haja datas truncadas ou estudos coincidentes
  const issues = validatePlanSchedule(currentPlan);
  renderValidationBanner();

  if (issues.length > 0) {
    const detailsText = issues.map((i, idx) => `${idx + 1}. ${i.message}`).join("\n");
    const proceed = window.confirm(
      `⚠️ Atenção na Validação antes de Salvar:

${detailsText}

Deseja salvar o registro mesmo assim? (Clique em "Cancelar" para revisar e corrigir na grade)`
    );
    if (!proceed) {
      showToast("Salvamento cancelado para revisão das datas.");
      return;
    }
  }

  const list = getSavedTeachers();
  if (typeof updateTopbarNavState === "function") updateTopbarNavState();
  const nowStr = new Date().toLocaleString("pt-BR");
  currentPlan.createdAt = currentPlan.createdAt || nowStr;
  currentPlan.updatedAt = nowStr;

  const existingIdx = list.findIndex(
    t => t.teacherName.toLowerCase() === currentPlan.teacherName.toLowerCase() && t.className === currentPlan.className
  );

  if (existingIdx >= 0) {
    currentPlan.createdAt = list[existingIdx].createdAt || nowStr;
    list[existingIdx] = currentPlan;
  } else {
    list.push(currentPlan);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  updateSavedTeachersUI();
  showToast(`Registro de ${currentPlan.teacherName} salvo (${currentPlan.createdAt})!`);

  if (returnToInitialAfter) {
    resetFormForNewTeacher();
  }
}

function resetFormForNewTeacher() {
  document.getElementById("teacherName").value = "";
  document.getElementById("continuingBook").value = "";
  document.getElementById("teacherNotes").value = "";
  const waMsgEl = document.getElementById("waCustomMessage");
  if (waMsgEl) waMsgEl.value = "";
  coTeachers = [];
  renderCoTeachersList();
  customTeacherTopics = [];
  refreshConventionLists();
  updateGlobalCounters();
  updateSavedTeachersUI();
  currentPlan = null;
  goToStep(1);
  showToast("Registro salvo! Você voltou à tela inicial.");
}

function updateSavedTeachersUI() {
  const list = getSavedTeachers();
  const typedName = document.getElementById("teacherName") ? document.getElementById("teacherName").value.trim() : "";

  const topbarLabel = document.getElementById("topbarSavedLabel");
  const modalTitle = document.getElementById("teachersModalTitle");
  const modalSub = document.getElementById("teachersModalSubtitle");

  if (typedName) {
    const teacherMatches = list.filter(t => t.teacherName.toLowerCase().includes(typedName.toLowerCase()));
    if (topbarLabel) topbarLabel.textContent = `Planos de ${typedName}`;
    document.getElementById("savedCount").textContent = `${teacherMatches.length}/${list.length}`;
    if (modalTitle) modalTitle.textContent = `Planejamentos Salvos — ${typedName} (PIBJI 2027)`;
    if (modalSub) modalSub.textContent = `Exibindo registros vinculados a ${typedName} e demais professores da Primeira Igreja Batista em Jardim das Imbuias.`;
  } else {
    if (topbarLabel) topbarLabel.textContent = "Professores Salvos";
    document.getElementById("savedCount").textContent = list.length;
    if (modalTitle) modalTitle.textContent = "Registros de Professores Salvos (2027)";
    if (modalSub) modalSub.textContent = "Gerencie, carregue para revisão ou exporte os planejamentos salvos da Primeira Igreja Batista em Jardim das Imbuias.";
  }

  const container = document.getElementById("savedTeachersList");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `<p style="color:#64748b;text-align:center;padding:24px;">Nenhum registro salvo ainda. Conclua a Etapa 8 para salvar o planejamento${typedName ? ` de ${typedName}` : ""}.</p>`;
    return;
  }

  // Ordena para destacar primeiro os registros do professor digitado
  const indexedList = list.map((t, idx) => ({
    ...t,
    originalIdx: idx,
    isCurrentTeacher: typedName && t.teacherName.toLowerCase().includes(typedName.toLowerCase())
  })).sort((a, b) => (b.isCurrentTeacher ? 1 : 0) - (a.isCurrentTeacher ? 1 : 0));

  container.innerHTML = indexedList.map(t => `
    <div class="teacher-item" style="${t.isCurrentTeacher ? "border-color:#2563eb;background:#eff6ff;" : ""}">
      <div>
        <strong>${t.teacherName}</strong> ${t.isCurrentTeacher ? `<span style="background:#1d4ed8;color:#fff;font-size:0.68rem;padding:2px 6px;border-radius:4px;margin-left:4px;">Ativo</span>` : ""} • <span style="color:#1d4ed8;font-weight:600">${t.className}</span>
        <div style="font-size:0.8rem;color:#475569">${t.scopeDescription || "Anual"} | ${t.totalActiveLessons || 52} aulas${t.coTeachers && t.coTeachers.length ? ` • Demais profs.: ${t.coTeachers.map(c => c.name).join(", ")}` : ""}</div>
        <div style="font-size:0.76rem;color:#047857;font-weight:600">Criado em: ${t.createdAt || t.updatedAt} • Atualizado: ${t.updatedAt}</div>
      </div>
      <div class="teacher-item-actions">
        <button class="btn btn-sm btn-soft" onclick="loadSavedTeacher(${t.originalIdx})">Abrir & Revisar</button>
        <button class="btn btn-sm btn-outline" style="color:#be123c" onclick="deleteSavedTeacher(${t.originalIdx})">Excluir</button>
      </div>
    </div>
  `).join("");
}

function loadSavedTeacher(idx) {
  const list = getSavedTeachers();
  if (!list[idx]) return;
  currentPlan = list[idx];
  document.getElementById("teacherName").value = currentPlan.teacherName || "";
  if (document.getElementById("teacherRole") && currentPlan.teacherRole) {
    document.getElementById("teacherRole").value = currentPlan.teacherRole;
  }
  document.getElementById("className").value = currentPlan.className || "Classe de Adultos em Geral";
  if (currentPlan.sundaysSnapshot) {
    sundaysState = JSON.parse(JSON.stringify(currentPlan.sundaysSnapshot));
  }
  coTeachers = Array.isArray(currentPlan.coTeachers) ? JSON.parse(JSON.stringify(currentPlan.coTeachers)) : [];
  renderCoTeachersList();
  if (currentPlan.customTeacherTopics) {
    customTeacherTopics = JSON.parse(JSON.stringify(currentPlan.customTeacherTopics));
  }
  planScopeMode = currentPlan.planScopeMode || "anual";
  scopeStartNum = currentPlan.scopeStartNum || 1;
  scopeEndNum = currentPlan.scopeEndNum || 52;

  refreshConventionLists();
  updateGlobalCounters();
  updateSavedTeachersUI();
  closeModal("teachersModal");
  renderReviewStep();
  goToStep(8);
  showToast(`Planejamento de ${currentPlan.teacherName} carregado!`);
}

function deleteSavedTeacher(idx) {
  const list = getSavedTeachers();
  list.splice(idx, 1);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  updateSavedTeachersUI();
  showToast("Registro removido.");
}


// =========================================================
// ENVIO DO PLANEJAMENTO (.JSON) VIA WHATSAPP
// =========================================================
function getCurrentPlanJsonFilename() {
  if (!currentPlan) return "grade_ebd_2027_pibji.json";
  const slug = currentPlan.teacherName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return `grade_ebd_2027_${slug || "professor"}.json`;
}

function openWhatsAppShareModal() {
  if (!currentPlan) {
    generateCurriculumPlan(false);
  }
  const filename = getCurrentPlanJsonFilename();
  const statusBox = document.getElementById("waPlanStatusBox");
  statusBox.innerHTML = `
    <span class="wa-file-icon">📄</span>
    <div>
      <strong>${filename}</strong>
      <span>${currentPlan.teacherName} • ${currentPlan.className} • ${currentPlan.totalActiveLessons} aula(s) (${currentPlan.scopeDescription})</span>
    </div>
  `;

  const msgInput = document.getElementById("waCustomMessage");
  msgInput.value = `Olá! Segue o arquivo .JSON com o Planejamento Curricular EBD 2027 (${currentPlan.className}) — Prof. ${currentPlan.teacherName} (PIBJI).`;

  openModal("whatsappShareModal");
}

async function sendPlanJsonViaWhatsApp() {
  if (!currentPlan) {
    generateCurriculumPlan(false);
  }

  const filename = getCurrentPlanJsonFilename();
  const jsonString = JSON.stringify(currentPlan, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const file = new File([blob], filename, { type: "application/json" });

  const customMsg = document.getElementById("waCustomMessage").value.trim() ||
    `Planejamento Curricular EBD 2027 - ${currentPlan.teacherName} (${currentPlan.className})`;

  const rawPhone = document.getElementById("waRecipientPhone").value.replace(/\D/g, "");
  const formattedPhone = rawPhone
    ? (rawPhone.startsWith("55") ? rawPhone : `55${rawPhone}`)
    : "";

  // 1) Tenta compartilhamento nativo de arquivo (Android, iOS e navegadores compatíveis)
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `Planejamento EBD 2027 • ${currentPlan.teacherName}`,
        text: customMsg,
        files: [file]
      });
      closeModal("whatsappShareModal");
      showToast("Arquivo .JSON compartilhado via WhatsApp!");
      return;
    } catch (err) {
      if (err && err.name === "AbortError") {
        return; // Usuário cancelou o menu de compartilhamento
      }
      // Se o navegador/SO recusar o tipo .json no Web Share, segue para o fallback abaixo
    }
  }

  // 2) Fallback Desktop / Navegadores sem anexo direto: baixa o .JSON e abre o WhatsApp com o destinatário e mensagem prontos
  downloadJson(currentPlan, filename);

  const encodedText = encodeURIComponent(
    `${customMsg}\n\n📎 Arquivo gerado: ${filename} (${currentPlan.totalActiveLessons} aulas • ${currentPlan.scopeDescription})`
  );
  const waUrl = formattedPhone
    ? `https://wa.me/${formattedPhone}?text=${encodedText}`
    : `https://api.whatsapp.com/send?text=${encodedText}`;

  window.open(waUrl, "_blank", "noopener,noreferrer");
  closeModal("whatsappShareModal");
  showToast(`Arquivo "${filename}" baixado! Anexe-o na conversa do WhatsApp aberta.`);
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
  downloadJson(
    { igreja: "Primeira Igreja Batista em Jardim das Imbuias (PIBJI)", ano: 2027, totalRegistros: list.length, registros: list },
    "consolidado_ebd_2027_pibji.json"
  );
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
  const printGrid = document.getElementById("printCalendarGrid12");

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
  if (grid) grid.innerHTML = html;
  if (printGrid) printGrid.innerHTML = html;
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

window.addEventListener("beforeprint", () => {
  render12MonthCalendar();
});


// =========================================================
// LINKS ÚTEIS & DOWNLOAD DIRETO DE DOCUMENTOS CBB
// =========================================================
function initUsefulLinksSection() {
  renderUsefulLinks();
}

function triggerDirectPdfDownload(event, url, filename) {
  try {
    const a = document.createElement("a");
    a.href = url;
    a.setAttribute("download", filename);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(`Iniciando download de "${filename}"...`);
    if (event) event.preventDefault();
  } catch {
    // Permite o comportamento padrão do link <a> abrir o PDF no navegador
  }
}

function renderUsefulLinks() {
  const container = document.getElementById("usefulLinksList");
  if (!container) return;

  const allLinks = typeof DEFAULT_USEFUL_LINKS !== "undefined" ? DEFAULT_USEFUL_LINKS : [];

  container.innerHTML = allLinks.map(link => {
    const actionBtn = link.isPdfDownload
      ? `<a href="${link.url}" download="${link.filename}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" onclick="triggerDirectPdfDownload(event, '${link.url}', '${link.filename}')">⬇️ Baixar PDF</a>`
      : `<a href="${link.url}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-soft">Abrir ↗</a>`;

    return `
      <div class="useful-link-item">
        <div>
          <span class="link-cat-badge">${link.category}</span>
          <a href="${link.url}" ${link.isPdfDownload ? `download="${link.filename}"` : ""} target="_blank" rel="noopener noreferrer" class="link-item-title">
            ${link.title} ↗
          </a>
          <p class="link-item-desc">${link.desc}</p>
        </div>
        <div class="link-item-actions">
          ${actionBtn}
        </div>
      </div>
    `;
  }).join("");
}


// =========================================================
// DEMAIS PROFESSORES NA MESMA SALA (ETAPA 2)
// =========================================================
function addCoTeacherFromInput() {
  const nameEl = document.getElementById("coTeacherNameInput");
  const roleEl = document.getElementById("coTeacherRoleSelect");
  const name = nameEl.value.trim();
  const role = roleEl.value;
  if (!name) {
    nameEl.focus();
    showToast("Informe o nome do(a) outro(a) professor(a) da sala.");
    return;
  }

  coTeachers.push({
    id: `coteacher_${Date.now()}`,
    name,
    role
  });

  nameEl.value = "";
  renderCoTeachersList();
  showToast(`${name} adicionado(a) à equipe da sala!`);
}

function removeCoTeacher(id) {
  coTeachers = coTeachers.filter(ct => ct.id !== id);
  renderCoTeachersList();
  showToast("Professor(a) removido(a) da lista da sala.");
}

function renderCoTeachersList() {
  const container = document.getElementById("coTeachersList");
  const badge = document.getElementById("coTeachersCountBadge");
  if (!container) return;

  if (badge) {
    badge.textContent = `${coTeachers.length} professor(es) adicional(is)`;
  }

  if (!coTeachers.length) {
    container.innerHTML = `<span style="font-size:0.8rem;color:#64748b;">Nenhum professor adicional cadastrado nesta sala. Se você leciona sozinho(a), basta clicar em <strong>Confirmar Cadastro & Ver Panorama 2027</strong>.</span>`;
    return;
  }

  container.innerHTML = coTeachers.map(ct => `
    <div class="co-teacher-chip">
      <div class="co-teacher-chip-info">
        <strong>👤 ${ct.name}</strong>
        <span class="co-teacher-role-pill">${ct.role}</span>
      </div>
      <button type="button" class="btn-icon-del" title="Remover professor da sala" onclick="removeCoTeacher('${ct.id}')">✕</button>
    </div>
  `).join("");
}
