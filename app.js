// Estado da Aplicação
let currentStep = 1;
let ebdExportDirectoryHandle = null; // pasta de destino escolhida para exportações JSON nesta sessão
let currentPlan = null;
let hasUnsavedEdits = false;

window.addEventListener("beforeunload", (e) => {
  if (hasUnsavedEdits) {
    e.preventDefault();
    e.returnValue = "";
  }
});
let sundaysState = deepClone(INITIAL_PIBJI_SUNDAYS_2027);
let customTeacherTopics = [];
let unforeseenEvents = [];
let coTeachers = [];
let editingCoTeacherId = null;
let importedJsonFilename = null;
let gradeBuildMode = "manual"; // "manual" ou "automatica"
let manualYearDivision = "bimestre"; // "trimestre", "bimestre" ou "quadrimestre"
let manualLessonsData = {}; // { [sundayNum]: { title, ref } }
let planScopeMode = "anual"; // "anual" ou "periodo"
let scopeStartNum = 1;
let scopeEndNum = sundaysState.length;
let step4DatesExplicitlySet = false;
const STORAGE_KEY = "pibji_ebd_2027_teachers_v6";
const CLEAN_STATE_KEY = "pibji_ebd_2027_clean_state_v1";
const CLASSES_STORAGE_KEY = "pibji_ebd_2027_classes_v1";
const PROFESSORS_SETTINGS_STORAGE_KEY = "pibji_ebd_2027_professores_v1";
const PIBJI_EVENTS_SETTINGS_STORAGE_KEY = "pibji_ebd_2027_eventos_pibji_v1";

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSafeHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(String(url), window.location.origin);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function deepClone(obj) {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(obj);
    } catch (_) {
      // Fallback for non-cloneable values
    }
  }
  return JSON.parse(JSON.stringify(obj));
}

function safeLocalStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.error("Erro ao salvar no localStorage:", err);
    if (typeof showToast === "function") {
      showToast("Não foi possível salvar localmente (armazenamento cheio ou restrito).", "error");
    }
    return false;
  }
}
const DEFAULT_EBD_CLASSES = [
  "Adultos",
  "Ministério 50+",
  "Jovens e Universitários",
  "Casais e Famílias",
  "Novos Convertidos / Discipulado",
  "Toda a EBD (Unificada)"
];
let availableClasses = [];

function enforceCleanStateIfFlagged() {
  try {
    if (localStorage.getItem(CLEAN_STATE_KEY) === "true") {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(PROFESSORS_SETTINGS_STORAGE_KEY);
      // Os eventos internos PIBJI são dados permanentes e não são removidos pela limpeza.
      sessionStorage.clear();
      currentPlan = null;
      hasUnsavedEdits = false;
      coTeachers = [];
      customTeacherTopics = [];
      unforeseenEvents = [];
      sundaysState = JSON.parse(JSON.stringify(INITIAL_PIBJI_SUNDAYS_2027));
      planScopeMode = "anual";
      scopeStartNum = 1;
      scopeEndNum = sundaysState.length;
      step4DatesExplicitlySet = false;
    }
  } catch (e) {
    // ignora restrições de storage
  }
}

function updateTopbarVisibility(step) {
  const topbar = document.querySelector(".topbar");
  if (!topbar) return;
  if (step === 1) {
    topbar.style.display = "none";
  } else {
    topbar.style.display = "";
  }
}


// Controle moderno para reservar domingos de continuidade do ano anterior.
function adjustContinuingLessons(delta) {
  const input = document.getElementById("continuingLessons");
  if (!input) return;
  const min = Number(input.min || 1);
  const max = Number(input.max || 52);
  const current = Number.parseInt(input.value, 10) || min;
  input.value = String(Math.min(max, Math.max(min, current + delta)));
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

document.addEventListener("DOMContentLoaded", () => {
  document.body.className = `bg-theme-${currentStep}`;
  updateTopbarVisibility(currentStep);
  enforceCleanStateIfFlagged();
  initClassesManager();
  loadPersistedSelectiveConfigurations();
  initOptionCards();
  initChipCards();
  initDevotionalPracticeCreator();
  initSlider();
  initScopeControls();
  initConventionScreen();
  renderForgottenTopics();
  initStep7ModeControls();
  initCustomTopicsModal();
  initUsefulLinksSection();
  render12MonthCalendar();
  updateSavedTeachersUI();
  updateGlobalCounters();
  if (!currentPlan) {
    renderEmptyStep8State();
  }
  updateStep8ActionButtonsState();
  // ATUALIZAÇÃO COMENTADA: Vincula o botão "Gerar PDF" à geração de PDF do recorte/trimestre selecionado
  const pdfBtn = document.getElementById("btnPrintSelectedQuarterTable");
  if (pdfBtn) {
    pdfBtn.disabled = false;
    pdfBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (typeof generateSelectedQuarterPdf === "function") {
        generateSelectedQuarterPdf();
      }
    });
  }

  // Atualiza referências a professores salvos assim que o professor digita seu nome
  const nameInput = document.getElementById("teacherName");
  nameInput.addEventListener("input", () => {
    updateSavedTeachersUI();
  });

  renderCoTeachersList();

  // Link no logotipo "EBD PIBJI" para voltar à página principal com confirmação se houver edições
  const btnBrandHome = document.getElementById("btnBrandHome");
  if (btnBrandHome) {
    btnBrandHome.addEventListener("click", handleGoHomeFromBrand);
  }

  // Detecta alterações feitas pelo usuário nas telas de edição para solicitar confirmação ao voltar à inicial
  const workspaceEl = document.querySelector(".workspace");
  if (workspaceEl) {
    workspaceEl.addEventListener("input", (e) => {
      if (e.target && e.target.closest("#step-1")) return;
      hasUnsavedEdits = true;
      updateStep8ActionButtonsState();
    });
    workspaceEl.addEventListener("change", (e) => {
      if (e.target && e.target.closest("#step-1")) return;
      hasUnsavedEdits = true;
      updateStep8ActionButtonsState();
    });
    workspaceEl.addEventListener("click", (e) => {
      if (e.target && e.target.closest("#step-1")) return;
      if (e.target.closest(".option-card, .chip-card, .gap-card")) {
        setTimeout(() => {
          hasUnsavedEdits = true;
          updateStep8ActionButtonsState();
        }, 15);
      }
    });
  }

  // Botão da Tela 1 (Boas-Vindas) -> Avança para a Tela 2 (Cadastro do Professor & Sala)
  const btnStartWelcome = document.getElementById("btnStartWelcome");
  if (btnStartWelcome) {
    btnStartWelcome.addEventListener("click", () => {
      goToStep(2);
      if (typeof isMobileDevice === "function" && !isMobileDevice()) {
        const inputEl = document.getElementById("teacherName");
        if (inputEl) setTimeout(() => inputEl.focus(), 120);
      }
    });
  }


  // Botão na Etapa 2 para abrir janela com listagem dos arquivos disponíveis para importação (ebd_*.json)
  const btnImportStep2 = document.getElementById("btnImportSavedPlanStep2");
  const fileInputStep2 = document.getElementById("importSavedPlanInput");
  const dirFallbackInput = document.getElementById("importDirectoryFallbackInput");
  const btnPickDir = document.getElementById("btnPickImportDirectory");
  const btnSingleFallback = document.getElementById("btnSelectSingleJsonFallback");

  if (btnImportStep2) {
    btnImportStep2.addEventListener("click", openImportPlansModal);
  }
  if (fileInputStep2) {
    fileInputStep2.addEventListener("change", handleImportSavedPlanFile);
  }
  if (dirFallbackInput) {
    dirFallbackInput.addEventListener("change", handleDirectoryFallbackFiles);
  }
  const importDirectoryFilesList = document.getElementById("importDirectoryFilesList");
  if (importDirectoryFilesList) {
    importDirectoryFilesList.addEventListener("change", updateImportSelectedFilesControls);
  }
  const importSelectAllDirectoryFiles = document.getElementById("importSelectAllDirectoryFiles");
  if (importSelectAllDirectoryFiles) {
    importSelectAllDirectoryFiles.addEventListener("change", () => {
      document.querySelectorAll("#importDirectoryFilesList .import-item-checkbox").forEach(box => {
        box.checked = importSelectAllDirectoryFiles.checked;
      });
      updateImportSelectedFilesControls();
    });
  }
  const btnImportSelectedDirectoryFiles = document.getElementById("btnImportSelectedDirectoryFiles");
  if (btnImportSelectedDirectoryFiles) {
    btnImportSelectedDirectoryFiles.addEventListener("click", importSelectedDirectoryFiles);
  }
  if (btnPickDir) {
    btnPickDir.addEventListener("click", selectImportDirectoryAndListFiles);
  }
  if (btnSingleFallback && fileInputStep2) {
    btnSingleFallback.addEventListener("click", () => {
      fileInputStep2.value = "";
      fileInputStep2.click();
    });
  }

  // Botão da Tela 2 (Cadastro do Professor & Sala) -> Valida, sincroniza se já houver plano e avança para a Tela 3
  document.getElementById("btnConfirmTeacherAndClass").addEventListener("click", () => {
    const nameVal = nameInput.value.trim();
    if (!nameVal) {
      nameInput.focus();
      showToast("Por favor, informe o nome do(a) Professor(a) para continuar.");
      return;
    }
    try {
      const pendingCoName = document.getElementById("coTeacherNameInput");
      if (pendingCoName && pendingCoName.value.trim() && typeof addCoTeacherFromInput === "function") {
        addCoTeacherFromInput();
      }
      if (typeof syncMainTeacherAndClassIntoPlan === "function") {
        syncMainTeacherAndClassIntoPlan();
      }
      if (typeof updateSavedTeachersUI === "function") {
        updateSavedTeachersUI();
      }
    } catch (err) {
      console.warn("Aviso ao sincronizar professor/sala:", err);
    }
    goToStep(3);
  });

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      document.getElementById("btnConfirmTeacherAndClass").click();
    }
  });

  // Navegação para a tela exclusiva de cadastro dos demais professores (Etapa 2)
  const btnOpenCoScreen = document.getElementById("btnOpenCoTeachersScreen");
  if (btnOpenCoScreen) {
    btnOpenCoScreen.addEventListener("click", () => showStep2Subscreen("coteachers"));
  }
  const btnGoCoStep2 = document.getElementById("btnGoToCoTeachersStep2");
  if (btnGoCoStep2) {
    btnGoCoStep2.addEventListener("click", () => showStep2Subscreen("coteachers"));
  }
  const btnBackMainStep2 = document.getElementById("btnBackToMainStep2");
  if (btnBackMainStep2) {
    btnBackMainStep2.addEventListener("click", () => showStep2Subscreen("main"));
  }
  const btnConfirmCoNext = document.getElementById("btnConfirmCoTeachersAndNext");
  if (btnConfirmCoNext) {
    btnConfirmCoNext.addEventListener("click", () => {
      const pendingCoName = document.getElementById("coTeacherNameInput");
      if (pendingCoName && pendingCoName.value.trim()) {
        addCoTeacherFromInput();
      }
      syncMainTeacherAndClassIntoPlan();
      showStep2Subscreen("main");
      goToStep(3);
    });
  }

  // Cadastro e edição de demais professores na mesma sala (Etapa 2)
  const coInput = document.getElementById("coTeacherNameInput");
  const coRoleSel = document.getElementById("coTeacherRoleSelect");
  if (coRoleSel) {
    coRoleSel.addEventListener("change", () => {
      const mainRoleEl = document.getElementById("teacherRole");
      if (mainRoleEl && isRotationRole(coRoleSel.value)) {
        mainRoleEl.value = coRoleSel.value;
      }
    });
  }
  document.getElementById("btnAddCoTeacher").addEventListener("click", addCoTeacherFromInput);
  const btnCancelCoEdit = document.getElementById("btnCancelEditCoTeacher");
  if (btnCancelCoEdit) {
    btnCancelCoEdit.addEventListener("click", cancelEditCoTeacher);
  }
  const btnUpdatePlanStep2 = document.getElementById("btnUpdatePlanFromStep2");
  if (btnUpdatePlanStep2) {
    btnUpdatePlanStep2.addEventListener("click", applyStep2EditsAndUpdatePlan);
  }
  coInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCoTeacherFromInput();
    }
  });

  // Botões principais
  const btnLoadSample = document.getElementById("btnLoadSample");
  if (btnLoadSample) btnLoadSample.addEventListener("click", loadSampleProfile);
  document.getElementById("btnGeneratePlan").addEventListener("click", () => generateCurriculumPlan(false));
  document.getElementById("btnSaveTeacherProfile").addEventListener("click", openSaveConfigurationModal);
  const exportConfigInputs = Array.from(document.querySelectorAll("input[name='exportEbdConfig']"));
  exportConfigInputs.forEach((input) => {
    input.addEventListener("change", () => {
      const allOption = exportConfigInputs.find(item => item.value === "todas");
      if (input.checked && input.value === "todas") {
        exportConfigInputs.filter(item => item !== input).forEach(item => { item.checked = false; });
      } else if (input.checked && allOption) {
        allOption.checked = false;
      }
    });
  });
  const btnChooseExportDirectory = document.getElementById("btnChooseExportDirectory");
  const btnClearExportDirectory = document.getElementById("btnClearExportDirectory");
  const exportDirectoryStatus = document.getElementById("exportDirectoryStatus");

  if (btnChooseExportDirectory) {
    btnChooseExportDirectory.addEventListener("click", async () => {
      if (typeof window.showDirectoryPicker !== "function") {
        showToast("Este navegador não permite escolher uma pasta diretamente. Os arquivos continuarão sendo baixados pela pasta padrão.", "error");
        return;
      }

      try {
        const directoryHandle = await window.showDirectoryPicker({ mode: "readwrite" });
        let permission = await directoryHandle.queryPermission({ mode: "readwrite" });
        if (permission !== "granted") {
          permission = await directoryHandle.requestPermission({ mode: "readwrite" });
        }
        if (permission !== "granted") {
          showToast("Permissão de gravação não concedida. A pasta padrão continuará sendo usada.", "error");
          return;
        }

        ebdExportDirectoryHandle = directoryHandle;
        if (exportDirectoryStatus) {
          exportDirectoryStatus.textContent = `Destino: ${directoryHandle.name}`;
          exportDirectoryStatus.style.color = "#166534";
        }
        showToast(`Pasta "${directoryHandle.name}" selecionada para as próximas exportações JSON.`);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        console.error("Falha ao selecionar pasta de exportação:", err);
        showToast("Não foi possível selecionar a pasta. Verifique as permissões do navegador.", "error");
      }
    });
  }

  if (btnClearExportDirectory) {
    btnClearExportDirectory.addEventListener("click", () => {
      ebdExportDirectoryHandle = null;
      if (exportDirectoryStatus) {
        exportDirectoryStatus.textContent = "Destino: pasta padrão de downloads do navegador";
        exportDirectoryStatus.style.color = "#64748b";
      }
      showToast("As próximas exportações voltarão para a pasta padrão de downloads.");
    });
  }

  const btnExportSelectedConfigurations = document.getElementById("btnExportSelectedConfigurations");
  if (btnExportSelectedConfigurations) btnExportSelectedConfigurations.addEventListener("click", () => {
    const selected = exportConfigInputs.filter(input => input.checked).map(input => input.value);
    if (!selected.length) {
      showToast("Selecione ao menos uma opção para exportar.", "error");
      return;
    }
    closeModal("saveConfigurationModal");
    exportConfigInputs.forEach(input => { input.checked = false; });
    if (selected.includes("todas")) {
      saveCurrentTeacher(false);
      return;
    }
    selected.forEach(category => exportSelectiveEbdSettings(category));
    if (selected.length > 1) {
      showToast(`${selected.length} arquivos JSON preparados para download. Autorize vários downloads no navegador, caso seja solicitado.`);
    }
  });
  document.getElementById("btnExportAllTeachers").addEventListener("click", exportAllTeachersJson);
  const btnShareWa = document.getElementById("btnShareCurriculumWhatsApp");
  if (btnShareWa) {
    btnShareWa.addEventListener("click", sendCurriculumViaWhatsAppDirect);
  }

  const btnClearAll = document.getElementById("btnClearAllAppData");
  if (btnClearAll) {
    btnClearAll.addEventListener("click", clearAllAppData);
  }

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
      goToStep(6);
    });
  }

  const btnTopbarLinks = document.getElementById("btnTopbarLinksUteis");
  if (btnTopbarLinks) {
    btnTopbarLinks.addEventListener("click", () => {
      goToStep(7);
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

  // Combobox Moderna de Navegação entre Etapas (Topo Direito)
  initStepCombobox();

  // Quarter filter tabs
  document.querySelectorAll(".q-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".q-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      renderLessonsTable(tab.dataset.q);
      const summaryAnchor = document.getElementById("planSummaryBanner") || document.getElementById("quarterTabs") || document.getElementById("lessonsContainer");
      if (summaryAnchor) {
        if (typeof scrollToStepBoxTop === "function") {
          scrollToStepBoxTop(summaryAnchor);
        } else {
          summaryAnchor.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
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
    btnGrade.classList.toggle("active-view", currentStep === 6);
    btnGrade.title = available
      ? "Abrir a Grade Curricular 2027 cadastrada"
      : "Disponível somente após gerar ou cadastrar um Planejamento";
  }
  if (btnLinks) {
    btnLinks.classList.toggle("active-view", currentStep === 7);
  }
}

function isEditingPage() {
  if (currentStep === 1) return false;
  const typedName = document.getElementById("teacherName") ? document.getElementById("teacherName").value.trim() : "";
  return Boolean(
    hasUnsavedEdits ||
    typedName ||
    coTeachers.length > 0 ||
    customTeacherTopics.length > 0 ||
    unforeseenEvents.length > 0 ||
    currentPlan !== null
  );
}

function handleGoHomeFromBrand() {
  if (currentStep === 1) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  if (hasUnsavedEdits) {
    const wantsSave = window.confirm(
      "Existem alterações não salvas no planejamento.\n\nDeseja salvar o planejamento antes de voltar para a página principal?"
    );
    if (wantsSave && typeof saveCurrentTeacher === "function") {
      if (!currentPlan && typeof generateCurriculumPlan === "function") {
        generateCurriculumPlan(true);
      }
      if (currentPlan) {
        saveCurrentTeacher(true);
        return;
      }
    }
  } else if (isEditingPage()) {
    const confirmed = window.confirm(
      "Você está editando o planejamento atual.\n\nDeseja voltar para a página principal? Todas as suas alterações serão mantidas na memória para você continuar quando quiser."
    );
    if (!confirmed) return;
  }

  goToStep(1);
  if (hasUnsavedEdits) {
    showToast("Você voltou à página principal sem salvar as últimas alterações.");
  }
}

function scrollToStepBoxTop(targetPanel) {
  if (!targetPanel) return;

  const performScroll = () => {
    if (document.activeElement && typeof document.activeElement.blur === "function" && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    const rect = targetPanel.getBoundingClientRect();
    const currentScrollY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const targetTop = Math.max(0, Math.round(currentScrollY + rect.top - 10));

    window.scrollTo(0, targetTop);
    document.documentElement.scrollTop = targetTop;
    document.body.scrollTop = targetTop;

    if (typeof targetPanel.scrollIntoView === "function") {
      targetPanel.scrollIntoView({ behavior: "auto", block: "start" });
    }
  };

  performScroll();
  requestAnimationFrame(() => {
    performScroll();
    setTimeout(performScroll, 60);
  });
}

function isSchoolYearConfigured() {
  const firstSel = document.getElementById("firstClassSundaySelect");
  const lastSel = document.getElementById("lastClassSundaySelect");
  if (!firstSel || !lastSel) return false;

  const first = Number.parseInt(firstSel.value, 10);
  const last = Number.parseInt(lastSel.value, 10);
  return step4DatesExplicitlySet === true &&
    firstSel.value !== "" && lastSel.value !== "" &&
    Number.isInteger(first) && Number.isInteger(last) &&
    first >= 1 && last >= first && last <= sundaysState.length;
}

function goToStep(step) {
  // A partir da Etapa 3 (Escopo & Perfil), o planejamento depende
  // das duas datas configuradas na Etapa 2 (Calendário PIBJI).
  // A validação central também cobre botões, atalhos e o menu de etapas.
  if ([4, 5, 6].includes(Number(step)) && !isSchoolYearConfigured()) {
    goToStep(3);
    openModal("schoolYearConfigAlertModal");
    return;
  }

  const targetPanel = document.getElementById(`step-${step}`);
  if (!targetPanel) return;

  currentStep = step;
  document.body.className = `bg-theme-${step}`;
  updateTopbarVisibility(step);

  document.querySelectorAll(".step-panel").forEach(p => {
    p.classList.remove("active", "slide-from-right", "slide-from-left");
  });

  targetPanel.classList.add("active");

  syncStepComboboxUI(step);

  if (step === 2) {
    const mainScreen = document.getElementById("step2MainScreen");
    const coScreen = document.getElementById("step2CoTeachersScreen");
    if (mainScreen && coScreen) {
      coScreen.style.display = "none";
      mainScreen.style.display = "block";
    }
    cancelEditCoTeacher();
    hydrateStep2FromExistingData();
    renderCoTeachersList();
    updateStep2UpdateBanner();
  }

  if (step === 3 || step === 4 || step === 7) {
    updateGlobalCounters();
  }

  if (step === 5) {
    updateCustomTopicsUI();
    renderManualModeDates();
  }

  if (step === 4) {
    const selectedScope = document.querySelector("input[name='planScope']:checked")?.value;
    if (selectedScope === "periodo") {
      const s3Start = parseInt(document.getElementById("periodStartSunday")?.value, 10);
      const s3End = parseInt(document.getElementById("periodEndSunday")?.value, 10);
      if (!isNaN(s3Start)) scopeStartNum = s3Start;
      if (!isNaN(s3End)) scopeEndNum = Math.max(scopeStartNum, s3End);
      planScopeMode = "periodo";
      step4DatesExplicitlySet = true;
    } else if (selectedScope === "anual") {
      planScopeMode = "anual";
    }
    syncClassRangeDropdowns(false);
    refreshConventionLists();
    updateGlobalCounters();
  }

  if (step === 8 && !currentPlan) {
    renderEmptyStep8State();
  }

  updateTopbarNavState();
  scrollToStepBoxTop(targetPanel);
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
      scopeEndNum = sundaysState.length;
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
      step4DatesExplicitlySet = true;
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

// Fonte única para a quantidade de aulas: aplica o período definido na Etapa 2
// e exclui domingos marcados como "sem aula" na convenção/calendário.
function getAvailableScopedSundays() {
  return getScopedSundays().filter(s => s.hasClass === true);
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
  if (!slider) return;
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
function buildClassRangeOptionsHtml() {
  const placeholderOpt = `<option value="">Selecione</option>`;
  const sundayOpts = sundaysState.map(s =>
    `<option value="${s.num}">${s.date} (${s.q + 1}º Trim.)${s.note ? " — " + s.note : ""}</option>`
  ).join("");
  return placeholderOpt + sundayOpts;
}

function initClassRangeControls() {
  const firstSel = document.getElementById("firstClassSundaySelect");
  const lastSel = document.getElementById("lastClassSundaySelect");
  if (!firstSel || !lastSel) return;

  const optionsHtml = buildClassRangeOptionsHtml();
  firstSel.innerHTML = optionsHtml;
  lastSel.innerHTML = optionsHtml;

  // Destaca em vermelho claro os seletores que ainda não foram alterados pelo usuário.
  [firstSel, lastSel].forEach(select => {
    select.classList.add("date-range-select");
    select.classList.toggle("date-not-configured", select.dataset.userChanged !== "true");
  });

  firstSel.value = step4DatesExplicitlySet ? String(scopeStartNum) : "";
  lastSel.value = step4DatesExplicitlySet ? String(scopeEndNum) : "";
  if (typeof refreshDateRangeComboboxMenuItems === "function") {
    refreshDateRangeComboboxMenuItems("firstClassSundaySelect");
    refreshDateRangeComboboxMenuItems("lastClassSundaySelect");
  }

  const onRangeChange = (event) => {
    event.currentTarget.dataset.userChanged = "true";
    event.currentTarget.classList.remove("date-not-configured");
    const rawStart = firstSel.value;
    const rawEnd = lastSel.value;

    if (rawStart === "" && rawEnd === "") {
      step4DatesExplicitlySet = false;
      scopeStartNum = 1;
      scopeEndNum = sundaysState.length;
      planScopeMode = "anual";
      hasUnsavedEdits = true;
      refreshConventionLists();
      updateGlobalCounters();
      return;
    }

    step4DatesExplicitlySet = true;
    let startNum = rawStart !== "" ? parseInt(rawStart, 10) : 1;
    let endNum = rawEnd !== "" ? parseInt(rawEnd, 10) : sundaysState.length;
    if (isNaN(startNum)) startNum = 1;
    if (isNaN(endNum)) endNum = sundaysState.length;

    if (endNum < startNum) {
      endNum = startNum;
      if (rawEnd !== "") {
        lastSel.value = String(endNum);
      }
    }

    scopeStartNum = startNum;
    scopeEndNum = endNum;
    planScopeMode = (scopeStartNum === 1 && scopeEndNum === sundaysState.length) ? "anual" : "periodo";

    // Sincroniza também os controles da Etapa 3 para manter total coerência
    const step3Start = document.getElementById("periodStartSunday");
    const step3End = document.getElementById("periodEndSunday");
    const step3Preset = document.getElementById("periodPreset");
    const periodBox = document.getElementById("periodSelectorBox");
    if (step3Start) step3Start.value = String(scopeStartNum);
    if (step3End) step3End.value = String(scopeEndNum);
    if (step3Preset) step3Preset.value = "custom";

    const scopeRadios = document.querySelectorAll("input[name='planScope']");
    scopeRadios.forEach(r => {
      const match = r.value === planScopeMode;
      r.checked = match;
      const card = r.closest(".option-card");
      if (card) card.classList.toggle("selected", match);
    });
    if (periodBox) {
      periodBox.style.display = planScopeMode === "periodo" ? "block" : "none";
    }

    hasUnsavedEdits = true;
    refreshConventionLists();
    updateGlobalCounters();
  };

  firstSel.addEventListener("change", onRangeChange);
  lastSel.addEventListener("change", onRangeChange);
  initAllDateRangeComboboxes();
}

function syncClassRangeDropdowns(readFromSelects = false) {
  const firstSel = document.getElementById("firstClassSundaySelect");
  const lastSel = document.getElementById("lastClassSundaySelect");
  if (!firstSel || !lastSel) return;

  const prevFirstVal = firstSel.value;
  const prevLastVal = lastSel.value;
  const expectedCount = sundaysState.length + 1;
  const hadOptions = firstSel.options.length === expectedCount;

  if (!hadOptions) {
    const optionsHtml = buildClassRangeOptionsHtml();
    firstSel.innerHTML = optionsHtml;
    lastSel.innerHTML = optionsHtml;
  }

  if (readFromSelects && hadOptions) {
    if (prevFirstVal || prevLastVal) {
      step4DatesExplicitlySet = true;
      let sNum = parseInt(prevFirstVal, 10);
      let eNum = parseInt(prevLastVal, 10);
      if (!isNaN(sNum)) scopeStartNum = sNum;
      if (!isNaN(eNum)) scopeEndNum = eNum;
    }
  }

  if (scopeEndNum < scopeStartNum) {
    scopeEndNum = scopeStartNum;
  }

  if (!step4DatesExplicitlySet) {
    firstSel.value = "";
    lastSel.value = "";
  } else {
    if (prevFirstVal === "" && prevLastVal !== "") {
      firstSel.value = "";
      lastSel.value = String(scopeEndNum);
    } else if (prevLastVal === "" && prevFirstVal !== "") {
      firstSel.value = String(scopeStartNum);
      lastSel.value = "";
    } else {
      firstSel.value = String(scopeStartNum);
      lastSel.value = String(scopeEndNum);
    }
  }
  syncDateRangeComboUI(firstSel);
  syncDateRangeComboUI(lastSel);
}

function initConventionScreen() {
  initClassRangeControls();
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

  const addUnforeseenForm = document.getElementById("addUnforeseenEventForm");
  if (addUnforeseenForm) {
    addUnforeseenForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const titleInput = document.getElementById("unforeseenEventTitle");
      const sunSelect = document.getElementById("unforeseenEventSunday");
      const hasClassSelect = document.getElementById("unforeseenEventHasClass");
      const title = titleInput.value.trim();
      const sundayNum = parseInt(sunSelect.value, 10);
      const hasClass = hasClassSelect.value === "yes";
      if (!title || isNaN(sundayNum)) return;

      const sun = sundaysState.find(s => s.num === sundayNum);
      if (!sun) return;

      const prevState = {
        note: sun.note || "",
        type: sun.type || "regular",
        hasClass: sun.hasClass
      };

      sun.note = sun.note && sun.note !== title ? `${sun.note} • ${title}` : title;
      sun.type = "unforeseen";
      sun.hasClass = hasClass;

      unforeseenEvents.push({
        id: `unforeseen_${Date.now()}`,
        sundayNum,
        title,
        hasClass,
        prevState
      });

      titleInput.value = "";
      hasUnsavedEdits = true;
      refreshConventionLists();
      updateGlobalCounters();
      showToast(`Evento não previsto "${title}" incluído em ${sun.date}!`);
    });
  }
}

function refreshConventionLists() {
  syncClassRangeDropdowns();
  populateSundayDropdowns();
  renderHolidayConfirmations();
  renderPibjiEventsList();
  renderUnforeseenEventsList();
}

function populateSundayDropdowns() {
  const scoped = getScopedSundays();
  const epSelect = document.getElementById("newEpisodeSunday");
  if (epSelect) {
    epSelect.innerHTML = scoped.map(s =>
      `<option value="${s.num}">${s.date} (${s.q + 1}º Trim.)</option>`
    ).join("");
  }

  const unforeseenSel = document.getElementById("unforeseenEventSunday");
  if (unforeseenSel) {
    unforeseenSel.innerHTML = scoped.map(s =>
      `<option value="${s.num}">📅 ${s.date} (${s.q + 1}º Trim.)${s.note ? " — " + s.note : ""}</option>`
    ).join("");
  }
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
        <span>${escapeHtml(s.note || "Feriado / Emenda")}</span>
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
  unforeseenEvents.forEach(ev => {
    if (ev.sundayNum === sunNum) ev.hasClass = sun.hasClass;
  });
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
          <div class="pibji-event-title-edit" contenteditable="true" title="Clique para editar o nome do evento" onblur="editPibjiEventTitle(${s.num}, this.innerText)">${escapeHtml(s.note)}</div>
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

function renderUnforeseenEventsList() {
  const container = document.getElementById("unforeseenEventsList");
  if (!container) return;

  if (!unforeseenEvents.length) {
    container.innerHTML = `<span style="font-size:0.82rem;color:#64748b;">Nenhum evento não previsto cadastrado ainda. Use os campos acima para registrar imprevistos que possam alterar ou suspender aulas aos domingos.</span>`;
    return;
  }

  const scoped = getScopedSundays();

  container.innerHTML = unforeseenEvents.map((ev, idx) => {
    const sunObj = sundaysState.find(s => s.num === ev.sundayNum);
    const dateOptions = scoped.map(s =>
      `<option value="${s.num}" ${ev.sundayNum === s.num ? "selected" : ""}>📅 ${s.date} (${s.q + 1}º Trim.)</option>`
    ).join("");

    return `
      <div class="custom-topic-badge" style="border-left-color:${ev.hasClass ? "#059669" : "#e11d48"};">
        <div>
          <strong>⚠️ ${escapeHtml(ev.title)}</strong>
          <span style="margin-left:6px;font-size:0.76rem;font-weight:700;padding:2px 8px;border-radius:999px;background:${ev.hasClass ? "#d1fae5" : "#ffe4e6"};color:${ev.hasClass ? "#065f46" : "#be123c"};">
            ${ev.hasClass ? "✅ Com Aula EBD" : "🚫 Sem Aula EBD"}
          </span>
          <div style="font-size:0.75rem;color:#475569;margin-top:3px;">
            Domingo afetado: <strong>${sunObj ? sunObj.date : ""}</strong>
          </div>
        </div>
        <div class="custom-topic-actions">
          <select class="date-swap-select" title="Trocar domingo do evento não previsto" onchange="changeUnforeseenEventDate(${idx}, parseInt(this.value, 10))">
            ${dateOptions}
          </select>
          <select class="toggle-class-select" title="Definir se haverá aula EBD neste domingo" onchange="toggleUnforeseenEventClass(${idx}, this.value)">
            <option value="no" ${!ev.hasClass ? "selected" : ""}>🚫 Sem Aula EBD</option>
            <option value="yes" ${ev.hasClass ? "selected" : ""}>✅ Com Aula EBD</option>
          </select>
          <button type="button" class="btn-icon-del" title="Excluir evento não previsto" onclick="removeUnforeseenEvent(${idx})">✕</button>
        </div>
      </div>
    `;
  }).join("");
}

function changeUnforeseenEventDate(idx, newSunNum) {
  const ev = unforeseenEvents[idx];
  if (!ev || ev.sundayNum === newSunNum) return;

  const oldSun = sundaysState.find(s => s.num === ev.sundayNum);
  const newSun = sundaysState.find(s => s.num === newSunNum);
  if (!newSun) return;

  if (oldSun) {
    if (ev.prevState) {
      oldSun.note = ev.prevState.note;
      oldSun.type = ev.prevState.type;
      oldSun.hasClass = ev.prevState.hasClass;
    } else {
      oldSun.note = "";
      oldSun.type = "regular";
      oldSun.hasClass = true;
    }
  }

  ev.prevState = {
    note: newSun.note || "",
    type: newSun.type || "regular",
    hasClass: newSun.hasClass
  };
  ev.sundayNum = newSunNum;

  newSun.note = newSun.note && newSun.note !== ev.title ? `${newSun.note} • ${ev.title}` : ev.title;
  newSun.type = "unforeseen";
  newSun.hasClass = ev.hasClass;

  hasUnsavedEdits = true;
  refreshConventionLists();
  updateGlobalCounters();
  showToast(`Evento "${ev.title}" transferido para ${newSun.date}!`);
}

function toggleUnforeseenEventClass(idx, val) {
  const ev = unforeseenEvents[idx];
  if (!ev) return;
  ev.hasClass = val === "yes";
  const sun = sundaysState.find(s => s.num === ev.sundayNum);
  if (sun) {
    sun.hasClass = ev.hasClass;
  }
  hasUnsavedEdits = true;
  refreshConventionLists();
  updateGlobalCounters();
  showToast(`${sun ? sun.date : "Domingo"}: ${ev.hasClass ? "Aula EBD mantida" : "Aula EBD suspensa pelo evento"}.`);
}

function removeUnforeseenEvent(idx) {
  const ev = unforeseenEvents[idx];
  if (!ev) return;
  const sun = sundaysState.find(s => s.num === ev.sundayNum);
  if (sun) {
    if (ev.prevState) {
      sun.note = ev.prevState.note;
      sun.type = ev.prevState.type;
      sun.hasClass = ev.prevState.hasClass;
    } else {
      sun.note = "";
      sun.type = "regular";
      sun.hasClass = true;
    }
  }
  const removedTitle = ev.title;
  unforeseenEvents.splice(idx, 1);
  hasUnsavedEdits = true;
  refreshConventionLists();
  updateGlobalCounters();
  showToast(`Evento não previsto "${removedTitle}" excluído e domingo restaurado!`);
}

function updateGlobalCounters() {
  const firstSel = document.getElementById("firstClassSundaySelect");
  const lastSel = document.getElementById("lastClassSundaySelect");
  const expectedOptsCount = sundaysState.length + 1;
  let hasBothDatesSelected = false;
  let hasAnyDateSelected = false;

  if (firstSel && lastSel && firstSel.options.length === expectedOptsCount && lastSel.options.length === expectedOptsCount) {
    const rawFirst = firstSel.value;
    const rawLast = lastSel.value;
    const sVal = rawFirst !== "" ? parseInt(rawFirst, 10) : NaN;
    const eVal = rawLast !== "" ? parseInt(rawLast, 10) : NaN;

    if (!isNaN(sVal) && !isNaN(eVal)) {
      hasBothDatesSelected = true;
      hasAnyDateSelected = true;
      scopeStartNum = sVal;
      scopeEndNum = Math.max(sVal, eVal);
      if (lastSel.value !== String(scopeEndNum)) {
        lastSel.value = String(scopeEndNum);
      }
    } else if (!isNaN(sVal)) {
      hasAnyDateSelected = true;
      scopeStartNum = sVal;
      scopeEndNum = sundaysState.length;
    } else if (!isNaN(eVal)) {
      hasAnyDateSelected = true;
      scopeStartNum = 1;
      scopeEndNum = eVal;
    } else {
      scopeStartNum = 1;
      scopeEndNum = sundaysState.length;
    }
  }

  const scoped = getScopedSundays();
  const totalScopedSundays = scoped.length;
  const totalAvailableScoped = getAvailableScopedSundays().length;

  const pibjiList = scoped.filter(s => s.type === "pibji");
  const holidayList = scoped.filter(s => s.type === "holiday");

  const activeBadgeEl = document.getElementById("activeSundaysBadge");
  if (activeBadgeEl) activeBadgeEl.textContent = totalAvailableScoped;

  const autoInfoEl = document.getElementById("autoAvailableLessonsInfo");
  if (autoInfoEl) autoInfoEl.textContent = totalAvailableScoped;

  const totalYearSundays = sundaysState.length;
  const convCountEl = document.getElementById("convActiveLessonsCount");
  if (convCountEl) {
    if (hasBothDatesSelected || hasAnyDateSelected) {
      convCountEl.textContent = `${totalAvailableScoped}/${totalYearSundays}`;
    } else {
      convCountEl.textContent = `0/${totalYearSundays}`;
    }
  }

  const firstSun = scoped[0];
  const lastSun = scoped[scoped.length - 1];
  const rangeDatesText = (firstSun && lastSun) ? `${firstSun.date} a ${lastSun.date}` : "";

  const convDetailEl = document.getElementById("convCountersDetail");
  if (convDetailEl) {
    if (hasBothDatesSelected || hasAnyDateSelected) {
      const rangeInfo = rangeDatesText ? `${rangeDatesText} • ` : "";
      convDetailEl.textContent = `${rangeInfo}${pibjiList.length} evento(s) PIBJI • ${holidayList.length} feriado(s)`;
    } else {
      convDetailEl.textContent = `Selecione a data inicial e a data final para calcular as aulas disponíveis.`;
    }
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

function getEffectiveRotationRole(pool, mainRole) {
  const mainLow = (mainRole || "").toLowerCase();
  if (mainLow.includes("revezamento")) {
    return mainRole;
  }
  // Caso o professor principal esteja marcado como "Titular Único", mas exista outro professor
  // cadastrado na sala com regime de revezamento, respeita o revezamento configurado na equipe.
  const coWithRotation = (pool || []).slice(1).find(p => (p.role || "").toLowerCase().includes("revezamento"));
  if (coWithRotation) {
    return coWithRotation.role;
  }
  return mainRole;
}

function assignLessonTeacher(pool, mainRole, activeLessonIndex, quarterIdx, monthIdx) {
  if (!pool || pool.length <= 1) {
    return pool && pool[0] ? pool[0].name : "Professor(a)";
  }
  const effectiveRole = getEffectiveRotationRole(pool, mainRole);
  const roleLow = (effectiveRole || "").toLowerCase();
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

function toggleContinuingStudyFields(forceState) {
  const checkbox = document.getElementById("continuePreviousYearStudies");
  const fields = document.getElementById("continuingStudyFields");
  if (!checkbox || !fields) return;
  if (typeof forceState === "boolean") checkbox.checked = forceState;
  fields.style.display = checkbox.checked ? "block" : "none";
}

function loadSampleProfile() {
  document.getElementById("teacherName").value = "Prof. Agnaldo Fernandes";
  document.getElementById("teacherRole").value = "Revezamento Semanal (1x1 — Alterna cada domingo)";
  document.getElementById("className").value = "Adultos";
  coTeachers = [
    { id: "ct_sample_1", name: "Profa. Patrícia Rosa", role: "Revezamento Semanal (1x1 — Alterna cada domingo)" }
  ];
  hasUnsavedEdits = true;
  renderCoTeachersList();
  toggleContinuingStudyFields(true);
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
  const depth = document.querySelector("input[name='depthLevel']:checked")?.value || "equilibrado";
  const continuingEnabled = Boolean(document.getElementById("continuePreviousYearStudies")?.checked);
  const continuingBook = continuingEnabled ? document.getElementById("continuingBook").value.trim() : "";
  const continuingSundayCount = continuingEnabled ? Math.max(0, parseInt(document.getElementById("continuingLessons")?.value, 10) || 0) : 0;
  const sliderEl = document.getElementById("theoryDevotionalSlider");
  const theoryPct = sliderEl ? parseInt(sliderEl.value, 10) : 60;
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
              : "Data fora do período selecionado"
        });
      }
      if (!exactDateTopicsBySunday[ct.sundayNum]) {
        exactDateTopicsBySunday[ct.sundayNum] = [];
      }
      exactDateTopicsBySunday[ct.sundayNum].push(ct);
    }
  });

  // Reserva primeiro as vagas letivas iniciais para continuidade. Domingos sem aula
  // nunca consomem a reserva, e temas com data fixa (sunday) mantêm precedência.
  const allAvailableScopedSundays = getAvailableScopedSundays();
  const continuitySundayNums = new Set();
  if (gradeBuildMode === "automatica" && continuingBook && continuingSundayCount > 0) {
    allAvailableScopedSundays
      .filter(s => !exactDateTopicsBySunday[s.num])
      .slice(0, continuingSundayCount)
      .forEach(s => continuitySundayNums.add(s.num));
  }

  // A divisão proporcional considera somente as vagas restantes após a reserva
  // de continuidade e as datas ocupadas por temas fixos.
  const autoDividedTopicBySunday = {};
  if (gradeBuildMode === "automatica") {
    const flexibleTopics = customTeacherTopics.filter(ct => !ct.sundayNum && (ct.placement === "auto_divide" || ct.placement === undefined));
    const remainingSundays = allAvailableScopedSundays.filter(s =>
      !exactDateTopicsBySunday[s.num] && !continuitySundayNums.has(s.num)
    );
    if (flexibleTopics.length > 0 && remainingSundays.length > 0) {
      const totalSlots = remainingSundays.length;
      const totalTopics = flexibleTopics.length;
      remainingSundays.forEach((sun, idx) => {
        const topicIdx = Math.min(totalTopics - 1, Math.floor((idx * totalTopics) / totalSlots));
        const chosenTopic = flexibleTopics[topicIdx];
        // Calcula qual aula dentro do bloco deste tema (ex.: Parte 1/4)
        const blockStart = Math.ceil((topicIdx * totalSlots) / totalTopics);
        const blockEnd = Math.ceil(((topicIdx + 1) * totalSlots) / totalTopics) - 1;
        const partCount = Math.max(1, blockEnd - blockStart + 1);
        const partNum = idx - blockStart + 1;
        autoDividedTopicBySunday[sun.num] = { topic: chosenTopic, partNum, partCount };
      });
    }
  }

  let activeLessonSeq = 0;
  let continuingSundaysReserved = 0;
  const allRows = [];

  for (let qIdx = 0; qIdx < 4; qIdx++) {
    const qSundays = scopedSundays.filter(s => s.q === qIdx);
    if (!qSundays.length) continue;

    const baseQueue = [...quarters[qIdx].lessons];

    const quarterOnlyTopics = customTeacherTopics.filter(ct => !ct.sundayNum && ct.placement === "quarter" && ct.q === qIdx);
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

        const manualEntry = gradeBuildMode === "manual" ? manualLessonsData[sun.num] : null;
        const pinnedList = exactDateTopicsBySunday[sun.num] || [];
        const autoDivEntry = autoDividedTopicBySunday[sun.num] || null;
        let item;
        if (gradeBuildMode === "manual") {
          const customTitle = manualEntry && manualEntry.title ? manualEntry.title.trim() : "";
          const customRef = manualEntry && manualEntry.ref ? manualEntry.ref.trim() : "";
          if (customTitle || customRef) {
            item = {
              title: customTitle || `Aula #${activeLessonSeq} — Tema a definir pelo professor`,
              ref: customRef || "Texto bíblico a definir",
              devotional: (manualEntry && manualEntry.devotional) || "Aplicação devocional e vivência em classe (editável)."
            };
          } else if (pinnedList.length > 0) {
            item = {
              title: pinnedList.map(p => p.title).join(" / "),
              ref: pinnedList.map(p => p.ref).join(" | "),
              devotional: pinnedList.map(p => p.devotional).join(" ")
            };
          } else {
            item = {
              title: `Aula #${activeLessonSeq} — Tema a definir pelo professor`,
              ref: "Texto bíblico a definir",
              devotional: "Aplicação devocional e vivência em classe (editável)."
            };
          }
        } else if (pinnedList.length > 0) {
          item = {
            title: pinnedList.map(p => `[Tema Agendado] ${p.title}`).join(" / "),
            ref: pinnedList.map(p => p.ref).join(" | "),
            devotional: pinnedList.map(p => p.devotional).join(" ")
          };
        } else if (autoDivEntry) {
          const partSuffix = autoDivEntry.partCount > 1 ? ` (Aula ${autoDivEntry.partNum}/${autoDivEntry.partCount})` : "";
          item = {
            title: `${autoDivEntry.topic.title}${partSuffix}`,
            ref: autoDivEntry.topic.ref,
            devotional: autoDivEntry.topic.devotional
          };
        } else {
          item = baseQueue[queueCursor] || {
            title: "Estudo Complementar e Revisão do Período",
            ref: "Textos do Trimestre",
            devotional: "Compartilhamento de testemunhos e oração em classe."
          };
          queueCursor++;
        }

        // A data fixa prevalece; as demais vagas previamente reservadas recebem continuidade.
        if (gradeBuildMode === "automatica" && continuitySundayNums.has(sun.num) && pinnedList.length === 0) {
          item = {
            title: `Continuidade: ${continuingBook} (${continuingSundaysReserved + 1}/${continuingSundayCount})`,
            ref: "Estudo iniciado em 2026 — conclusão",
            devotional: "Continuação do estudo do ano anterior."
          };
          continuingSundaysReserved++;
        } else if (gradeBuildMode !== "automatica" && continuingBook && continuingSundaysReserved < continuingSundayCount) {
          item = {
            title: `Continuidade: ${continuingBook} (${continuingSundaysReserved + 1}/${continuingSundayCount})`,
            ref: "Estudo iniciado em 2026 — conclusão",
            devotional: "Continuação do estudo do ano anterior."
          };
          continuingSundaysReserved++;
        }

        const assignedTeacher = (gradeBuildMode === "manual" && manualEntry && manualEntry.teacher && manualEntry.teacher.trim()) ? manualEntry.teacher.trim() : assignLessonTeacher(rotatingPool, teacherRole, activeLessonSeq - 1, qIdx, sun.month);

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

  const verifiedAvailableLessonCount = getAvailableScopedSundays().length;
  if (activeLessonSeq !== verifiedAvailableLessonCount) {
    showToast(
      `Divergência na quantidade de aulas: Etapa 2 indica ${verifiedAvailableLessonCount}, mas a grade preparou ${activeLessonSeq}. Revise o período letivo.`,
      "error"
    );
    return;
  }

  currentPlan = {
    id: `prof_${Date.now()}`,
    schemaSteps: 9,
    createdAt: new Date().toLocaleString("pt-BR"),
    updatedAt: new Date().toLocaleString("pt-BR"),
    teacherName,
    teacherRole,
    className,
    coTeachers: JSON.parse(JSON.stringify(coTeachers)),
    gradeBuildMode,
    manualYearDivision,
    manualLessonsData: JSON.parse(JSON.stringify(manualLessonsData)),
    planScopeMode,
    scopeStartNum,
    scopeEndNum,
    step4DatesExplicitlySet,
    scopeDescription: planScopeMode === "anual"
      ? "Anual Completo (03/01/2027 a 26/12/2027)"
      : `Período (${startSun ? startSun.date : ""} a ${endSun ? endSun.date : ""})`,
    division,
    depth,
    continuingBook,
    continuingStudiesEnabled: continuingEnabled,
    continuingLessons: document.getElementById("continuingLessons")?.value || "13",
    theoryPct,
    devPct,
    practices,
    focuses,
    selectedGapIds,
    customTeacherTopics: JSON.parse(JSON.stringify(customTeacherTopics)),
    unforeseenEvents: JSON.parse(JSON.stringify(unforeseenEvents)),
    sundaysSnapshot: JSON.parse(JSON.stringify(sundaysState)),
    availableClasses: [...availableClasses],
    totalActiveLessons: verifiedAvailableLessonCount,
    truncatedTopics,
    notes,
    quarterNames: quarters.map(q => q.name),
    lessons: allRows
  };

  updateTopbarNavState();
  renderReviewStep();
  if (!stayOnCurrentStep) {
    goToStep(6);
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

function updatePrintHeaderInfo() {
  const gradeBuildYearLabel = document.getElementById("gradeBuildYearLabel");
  if (gradeBuildYearLabel) {
    const planYear = (currentPlan && currentPlan.year) || 2027;
    gradeBuildYearLabel.textContent = String(planYear);
  }

  const classEl = document.getElementById("printClassName");
  const teachersEl = document.getElementById("printTeachersList");
  if (!classEl || !teachersEl) return;

  const className = (currentPlan && currentPlan.className)
    || (document.getElementById("className") && document.getElementById("className").value)
    || "—";

  const mainTeacher = (currentPlan && currentPlan.teacherName)
    || (document.getElementById("teacherName") && document.getElementById("teacherName").value.trim())
    || "Professor(a)";

  const extraList = (currentPlan && Array.isArray(currentPlan.coTeachers))
    ? currentPlan.coTeachers
    : (typeof coTeachers !== "undefined" ? coTeachers : []);

  const allNames = [mainTeacher, ...extraList.map(c => c.name)].filter(Boolean);
  // Inclui também qualquer professor atribuído individualmente em alguma aula da grade
  if (currentPlan && Array.isArray(currentPlan.lessons)) {
    currentPlan.lessons.forEach(l => {
      if (l.hasClass && l.teacher && l.teacher !== "—" && !allNames.includes(l.teacher)) {
        allNames.push(l.teacher);
      }
    });
  }

  classEl.textContent = className;
  teachersEl.textContent = allNames.join(" • ");
}

function renderReviewStep() {
  if (!currentPlan) return;
  updateStep8ActionButtonsState();
  updatePrintHeaderInfo();
  const coNames = (currentPlan.coTeachers && currentPlan.coTeachers.length)
    ? ` • Equipe: ${currentPlan.coTeachers.map(c => c.name).join(", ")}`
    : "";
  const reviewHeaderEl = document.getElementById("reviewTeacherHeader");
  if (reviewHeaderEl) {
    reviewHeaderEl.textContent = `${currentPlan.teacherName} (${currentPlan.className}${coNames})`;
    let reviewHeaderPrintEl = document.getElementById("reviewTeacherHeaderPrint");
    if (!reviewHeaderPrintEl) {
      reviewHeaderPrintEl = document.createElement("span");
      reviewHeaderPrintEl.id = "reviewTeacherHeaderPrint";
      reviewHeaderPrintEl.className = "print-only-teacher-header";
      reviewHeaderEl.insertAdjacentElement("afterend", reviewHeaderPrintEl);
    }
    reviewHeaderPrintEl.textContent = `${currentPlan.className} • Criado por: ${currentPlan.teacherName}`;
  }
  renderValidationBanner();
  render12MonthCalendar();

  document.getElementById("planSummaryBanner").innerHTML = `
    <div class="summary-item">
      <span>RESUMO:</span>
      <strong class="summary-grade-value">${currentPlan.scopeDescription} • ${currentPlan.totalActiveLessons} aula(s)</strong>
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
      const isContinuingStudy = /^Continuidade:/i.test(String(row.title || "").trim());

      let badgeHtml = "";
      if (row.calendarNote) {
        const cls = !row.hasClass ? "recess" : (row.calendarType === "pibji" ? "pibji" : "holiday");
        badgeHtml = `<div class="event-badge ${cls}">${escapeHtml(row.calendarNote)}</div>`;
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
          <tr class="row-no-class" data-association-status="no-class">
            <td><strong>Recesso</strong><br><small>Sem Aula</small></td>
            <td>
              <span class="date-pill editable-cell" contenteditable="true" style="background:#fee2e2;color:#be123c" onblur="updateLessonDate(${rowIdxInPlan}, this.innerText)">${row.date}</span>${badgeHtml ? `<br>${badgeHtml}` : ""}
              ${holidayActionHtml}
            </td>
            <td colspan="4"><em>${escapeHtml(row.title)}</em></td>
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
        `<option value="${escapeHtml(rt.name)}" ${rt.name === assignedName ? "selected" : ""}>👤 ${escapeHtml(rt.name)}</option>`
      ).join("") + `<option value="__custom__">✏️ Digitar outro nome...</option>`;

      return `
        <tr class="${hasCollision ? "row-conflict" : ""}">
          <td><strong>#${row.lessonInQ}</strong><br><small style="color:#64748b">Aula ${row.lessonSeq}</small></td>
          <td>
            <span class="date-pill editable-cell" contenteditable="true" title="Clique para editar a data" onblur="updateLessonDate(${rowIdxInPlan}, this.innerText)">${row.date}</span>${badgeHtml ? `<br>${badgeHtml}` : ""}
            ${holidayActionHtml}
          </td>
          <td>
            <select class="lesson-teacher-select" title="Selecione o(a) professor(a) que dará esta aula" onchange="handleLessonTeacherSelect(${rowIdxInPlan}, this)">
              ${teacherOptionsHtml}
            </select>
          </td>
          <td>
            <div class="editable-cell" contenteditable="true" style="${isContinuingStudy ? "background:#fff2b3 !important;" : ""}" onblur="updateLessonField(${rowIdxInPlan}, 'title', this.innerText)">${escapeHtml(row.title)}</div>
          </td>
          <td>
            <div class="editable-cell" contenteditable="true" onblur="updateLessonField(${rowIdxInPlan}, 'ref', this.innerText)"><strong>${escapeHtml(row.ref)}</strong></div>
          </td>
        </tr>
      `;
    }).join("");

    return `
      <div class="quarter-block" data-quarter-index="${qIdx}">
        <div class="quarter-block-header">
          <h3>${qIdx + 1}º Trimestre (${qRanges[qIdx]}) — ${escapeHtml(currentPlan.quarterNames[qIdx])}</h3>
          <span>${activeInQ} Aulas Confirmadas</span>
        </div>
        <div class="table-responsive">
          <table class="lessons-table">
            <thead>
              <tr>
                <th style="width:72px">Lição</th>
                <th style="width:175px">Domingo / Evento</th>
                <th style="width:135px">Professor</th>
                <th>Tema & Conteúdo Teórico (Editável)</th>
                <th style="width:135px">Texto Bíblico</th>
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

function sanitizeFilenamePart(str) {
  return (str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
}

function enforceEbdJsonFilename(filename) {
  let clean = (filename || "").trim().replace(/[\\/:*?"<>|]+/g, "_");
  if (!clean) return "";
  clean = clean.replace(/\.json$/i, "");
  clean = clean.replace(/^ebd_+/i, "");
  clean = clean.replace(/^_+|_+$/g, "");
  if (!clean) clean = "planejamento";
  return `ebd_${clean}.json`;
}

function isCompatibleEbdJsonFilename(filename) {
  const lower = (filename || "").trim().toLowerCase();
  return lower.startsWith("ebd_") && lower.endsWith(".json");
}

function buildTeacherBackupFilename(plan) {
  const rawName = (plan.teacherName || "professor").trim();
  // Ignora títulos como "Prof." ou "Profa." para pegar o primeiro nome próprio do usuário
  const tokens = rawName.split(/\s+/).filter(Boolean);
  const titleSet = new Set(["prof", "prof.", "profa", "profa.", "pr", "pr.", "pra", "pra.", "pastor", "pastora", "dr", "dr.", "dra", "dra."]);
  const firstProperName = tokens.find(tok => !titleSet.has(tok.toLowerCase())) || tokens[0] || "professor";

  const firstNameSlug = sanitizeFilenamePart(firstProperName) || "professor";
  const classSlug = sanitizeFilenamePart(plan.className || "sala") || "sala";

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  const dateSlug = `${dd}-${mm}-${yyyy}`;

  return enforceEbdJsonFilename(`${firstNameSlug}_${classSlug}_${dateSlug}`);
}

function ensureJsonExtension(filename) {
  return enforceEbdJsonFilename(filename);
}

function getCurrentProfessorSettings() {
  const teacherName = (document.getElementById("teacherName")?.value || currentPlan?.teacherName || "").trim();
  const teacherRole = document.getElementById("teacherRole")?.value || currentPlan?.teacherRole || "";
  const extras = Array.isArray(coTeachers) ? coTeachers : (Array.isArray(currentPlan?.coTeachers) ? currentPlan.coTeachers : []);
  return {
    professorPrincipal: { nome: teacherName, funcao: teacherRole },
    coTeachers: extras.map((item, index) => ({
      id: item.id || `co_teacher_${index + 1}`,
      name: String(item.name || item.nome || "").trim(),
      role: item.role || item.funcao || "Revezamento Semanal (1x1 — Alterna cada domingo)"
    })).filter(item => item.name),
    professores: [
      ...(teacherName ? [{ nome: teacherName, funcao: teacherRole, titular: true }] : []),
      ...extras.map(item => ({ nome: String(item.name || item.nome || "").trim(), funcao: item.role || item.funcao || "", titular: false })).filter(item => item.nome)
    ]
  };
}

function getCurrentPibjiEvents() {
  return sundaysState
    .filter(s => s.type === "pibji")
    .map(s => ({ sundayNum: s.num, date: s.date, title: s.note || "Evento PIBJI", hasClass: s.hasClass !== false }));
}

function persistPibjiEventsSettings() {
  safeLocalStorageSet(PIBJI_EVENTS_SETTINGS_STORAGE_KEY, JSON.stringify({
    ebdTipoArquivo: "eventos_pibji",
    versao: 1,
    ano: 2027,
    eventosPIBJI: getCurrentPibjiEvents()
  }));
}

function applyPibjiEventsToCalendar(events) {
  if (!Array.isArray(events)) throw new Error("A lista de eventos PIBJI é inválida.");

  // Remove somente os eventos PIBJI existentes; feriados e eventos não previstos são preservados.
  sundaysState.forEach(sun => {
    if (sun.type === "pibji") {
      sun.note = "";
      sun.type = "regular";
      sun.hasClass = true;
    }
  });

  events.forEach(event => {
    const requestedNum = Number(event.sundayNum ?? event.num);
    const target = sundaysState.find(sun =>
      Number.isFinite(requestedNum) && sun.num === requestedNum
    ) || sundaysState.find(sun => event.date && sun.date === event.date);
    const title = String(event.title || event.nome || event.note || "").trim();
    if (!target || !title) return;
    target.note = title;
    target.type = "pibji";
    target.hasClass = event.hasClass !== false;
  });
}

function loadPersistedSelectiveConfigurations() {
  try {
    const professorRaw = localStorage.getItem(PROFESSORS_SETTINGS_STORAGE_KEY);
    if (professorRaw) {
      const saved = JSON.parse(professorRaw);
      const main = saved.professorPrincipal || {};
      if (main.nome || main.name) {
        const nameEl = document.getElementById("teacherName");
        if (nameEl) nameEl.value = main.nome || main.name;
      }
      if (main.funcao || main.role) {
        const roleEl = document.getElementById("teacherRole");
        if (roleEl) roleEl.value = main.funcao || main.role;
      }
      if (Array.isArray(saved.coTeachers)) {
        coTeachers = saved.coTeachers.map((item, index) => ({
          id: item.id || `co_teacher_imported_${index + 1}`,
          name: String(item.name || item.nome || "").trim(),
          role: item.role || item.funcao || "Revezamento Semanal (1x1 — Alterna cada domingo)"
        })).filter(item => item.name);
      }
    }
  } catch (err) {
    console.warn("Não foi possível restaurar as configurações de professores:", err);
  }

  try {
    const eventsRaw = localStorage.getItem(PIBJI_EVENTS_SETTINGS_STORAGE_KEY);
    if (eventsRaw) {
      const saved = JSON.parse(eventsRaw);
      if (saved && Array.isArray(saved.eventosPIBJI)) {
        applyPibjiEventsToCalendar(saved.eventosPIBJI);
      }
    }
  } catch (err) {
    console.warn("Não foi possível restaurar os eventos PIBJI:", err);
  }
}

function openSaveConfigurationModal() {
  openModal("saveConfigurationModal");
}

function buildSelectiveSettingsFilename(category) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  return enforceEbdJsonFilename(`${category}_${stamp}`);
}

function exportSelectiveEbdSettings(category) {
  const common = {
    igreja: "Primeira Igreja Batista em Jardim das Imbuias (PIBJI)",
    ano: 2027,
    ebdTipoArquivo: category,
    versao: 1,
    exportadoEm: new Date().toISOString()
  };

  if (category === "professores") {
    const data = getCurrentProfessorSettings();
    if (!data.professorPrincipal.nome && !data.coTeachers.length) {
      showToast("Informe o professor titular ou cadastre ao menos um professor antes de exportar.", "error");
      return;
    }
    const payload = { ...common, ...data };
    safeLocalStorageSet(PROFESSORS_SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    downloadJson(payload, buildSelectiveSettingsFilename("professores"));
    showToast("Configurações de professores exportadas em JSON.");
    return;
  }

  if (category === "classes") {
    const classes = (Array.isArray(availableClasses) && availableClasses.length)
      ? [...availableClasses]
      : loadStoredClasses();
    const payload = { ...common, classes };
    downloadJson(payload, buildSelectiveSettingsFilename("classes"));
    showToast("Lista de classes exportada em JSON.");
    return;
  }

  if (category === "eventos_pibji") {
    const payload = { ...common, eventosPIBJI: getCurrentPibjiEvents() };
    safeLocalStorageSet(PIBJI_EVENTS_SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    downloadJson(payload, buildSelectiveSettingsFilename("eventos_pibji"));
    showToast("Eventos PIBJI exportados em JSON.");
    return;
  }

  showToast("Tipo de configuração não reconhecido.", "error");
}

function applyImportedSelectiveConfiguration(parsed, sourceFilename = "arquivo JSON") {
  const category = parsed && parsed.ebdTipoArquivo;
  if (!category) return false;

  if (category === "professores") {
    const principal = parsed.professorPrincipal || {};
    const listed = Array.isArray(parsed.professores) ? parsed.professores : [];
    const mainFromList = listed.find(item => item && item.titular) || listed[0] || {};
    const mainName = String(principal.nome || principal.name || mainFromList.nome || mainFromList.name || "").trim();
    const mainRole = principal.funcao || principal.role || mainFromList.funcao || mainFromList.role || "";
    const rawExtras = Array.isArray(parsed.coTeachers)
      ? parsed.coTeachers
      : listed.filter(item => item && item !== mainFromList && !item.titular);

    if (!mainName && !rawExtras.length) throw new Error("O arquivo não contém professores válidos.");

    const nameEl = document.getElementById("teacherName");
    const roleEl = document.getElementById("teacherRole");
    if (nameEl && mainName) nameEl.value = mainName;
    if (roleEl && mainRole) roleEl.value = mainRole;
    coTeachers = rawExtras.map((item, index) => ({
      id: item.id || `co_teacher_imported_${Date.now()}_${index}`,
      name: String(item.name || item.nome || "").trim(),
      role: item.role || item.funcao || "Revezamento Semanal (1x1 — Alterna cada domingo)"
    })).filter(item => item.name);
    renderCoTeachersList();

    const normalized = {
      ebdTipoArquivo: "professores",
      versao: 1,
      professorPrincipal: { nome: mainName, funcao: mainRole },
      coTeachers
    };
    safeLocalStorageSet(PROFESSORS_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    localStorage.removeItem(CLEAN_STATE_KEY);
    if (currentPlan) {
      if (mainName) currentPlan.teacherName = mainName;
      if (mainRole) currentPlan.teacherRole = mainRole;
      currentPlan.coTeachers = deepClone(coTeachers);
    }
    updateSavedTeachersUI();
    hasUnsavedEdits = true;
    updateStep8ActionButtonsState();
    showToast(`Configurações de professores importadas de "${sourceFilename}".`);
    return true;
  }

  if (category === "classes") {
    const classes = Array.isArray(parsed.classes) ? parsed.classes
      : (Array.isArray(parsed.availableClasses) ? parsed.availableClasses : null);
    const normalizedClasses = classes ? [...new Set(classes.map(c => String(c || "").trim()).filter(Boolean))] : [];
    if (!normalizedClasses.length) throw new Error("O arquivo não contém classes válidas.");
    const currentSelected = document.getElementById("className")?.value;
    saveStoredClasses(normalizedClasses);
    localStorage.removeItem(CLEAN_STATE_KEY);
    renderClassSelectOptions(normalizedClasses.includes(currentSelected) ? currentSelected : normalizedClasses[0]);
    renderClassManagerList();
    if (currentPlan) currentPlan.availableClasses = [...normalizedClasses];
    hasUnsavedEdits = true;
    updateStep8ActionButtonsState();
    showToast(`Lista de classes importada de "${sourceFilename}".`);
    return true;
  }

  if (category === "eventos_pibji") {
    const events = Array.isArray(parsed.eventosPIBJI) ? parsed.eventosPIBJI : null;
    if (!events) throw new Error("O arquivo não contém uma lista de eventos PIBJI válida.");
    applyPibjiEventsToCalendar(events);
    persistPibjiEventsSettings();
    localStorage.removeItem(CLEAN_STATE_KEY);
    if (currentPlan) {
      currentPlan.sundaysSnapshot = deepClone(sundaysState);
    }
    refreshConventionLists();
    updateGlobalCounters();
    render12MonthCalendar();
    hasUnsavedEdits = true;
    updateStep8ActionButtonsState();
    showToast(`${events.length} evento(s) PIBJI importado(s) de "${sourceFilename}".`);
    return true;
  }

  throw new Error(`Tipo de arquivo de configuração não reconhecido: ${category}`);
}

function resolveTargetSaveFilename(plan) {
  const remembered = importedJsonFilename || (plan && plan.importedFilename) || null;
  if (!remembered) {
    return buildTeacherBackupFilename(plan);
  }

  const keepSame = window.confirm(
    `Este planejamento foi importado do arquivo:\n"${remembered}"\n\nDeseja salvar mantendo o mesmo nome de arquivo?\n• OK = Manter "${remembered}"\n• Cancelar = Salvar com um nome diferente`
  );

  if (keepSame) {
    return ensureJsonExtension(remembered);
  }

  const suggestedNewName = buildTeacherBackupFilename(plan);
  const customInput = window.prompt(
    "Digite o novo nome para o arquivo (.json):",
    suggestedNewName
  );

  if (customInput === null) {
    return null; // Usuário cancelou
  }

  const finalCustom = ensureJsonExtension(customInput) || suggestedNewName;
  importedJsonFilename = finalCustom;
  if (plan) plan.importedFilename = finalCustom;
  return finalCustom;
}

function hasActiveCurriculumPlan() {
  return Boolean(
    currentPlan &&
    Array.isArray(currentPlan.lessons) &&
    currentPlan.lessons.length > 0
  );
}

function getMissingTeacherRequiredFields() {
  const missing = [];
  const teacherNameEl = document.getElementById("teacherName");
  const classNameEl = document.getElementById("className");

  const teacherNameVal = teacherNameEl ? teacherNameEl.value.trim() : "";
  const planTeacherName = currentPlan && typeof currentPlan.teacherName === "string"
    ? currentPlan.teacherName.trim()
    : "";
  const effectiveName = teacherNameVal || planTeacherName;

  if (!effectiveName) {
    missing.push("Nome do(a) Professor(a)");
  }

  const classNameVal = classNameEl ? String(classNameEl.value || "").trim() : "";
  const planClassName = currentPlan && typeof currentPlan.className === "string"
    ? currentPlan.className.trim()
    : "";
  const effectiveClass = classNameVal || planClassName;

  if (!effectiveClass) {
    missing.push("Sala / Classe");
  }

  return missing;
}

function saveCurrentTeacher(returnToInitialAfter) {
  if (!hasActiveCurriculumPlan()) {
    renderEmptyStep8State();
    showToast("Nenhuma Grade Curricular Carregada ou Gerada");
    return;
  }

  const missingFields = getMissingTeacherRequiredFields();
  if (missingFields.length > 0) {
    showToast(`Campos obrigatórios em branco: ${missingFields.join(" e ")}.`);
    return;
  }

  // Valida antes de salvar e alerta caso haja datas truncadas ou estudos coincidentes
  const issues = validatePlanSchedule(currentPlan);
  renderValidationBanner();

  if (issues.length > 0) {
    const detailsText = issues.map((i, idx) => `${idx + 1}. ${i.message}`).join("\n");
    const proceed = window.confirm(
      `⚠️ Atenção na Validação antes de Salvar:\n\n${detailsText}\n\nDeseja salvar o registro mesmo assim? (Clique em "Cancelar" para revisar e corrigir na grade)`
    );
    if (!proceed) {
      showToast("Salvamento cancelado para revisão das datas.");
      return;
    }
  }

  const jsonFilename = resolveTargetSaveFilename(currentPlan);
  if (!jsonFilename) {
    showToast("Salvamento cancelado.");
    return;
  }

  // Sincroniza todas as configurações atuais da interface no objeto salvo
  currentPlan.teacherName = (document.getElementById("teacherName")?.value.trim()) || currentPlan.teacherName;
  currentPlan.teacherRole = (document.getElementById("teacherRole")?.value) || currentPlan.teacherRole;
  currentPlan.className = (document.getElementById("className")?.value) || currentPlan.className;
  currentPlan.coTeachers = JSON.parse(JSON.stringify(coTeachers || []));
  currentPlan.gradeBuildMode = gradeBuildMode;
  currentPlan.manualYearDivision = manualYearDivision;
  currentPlan.manualLessonsData = JSON.parse(JSON.stringify(manualLessonsData || {}));
  currentPlan.planScopeMode = planScopeMode;
  currentPlan.scopeStartNum = scopeStartNum;
  currentPlan.scopeEndNum = scopeEndNum;
  currentPlan.step4DatesExplicitlySet = step4DatesExplicitlySet;
  const checkedDiv = document.querySelector("input[name='calendarDivision']:checked");
  if (checkedDiv) currentPlan.division = checkedDiv.value;
  const checkedDepth = document.querySelector("input[name='depthLevel']:checked");
  if (checkedDepth) currentPlan.depth = checkedDepth.value;
  const continueStudiesCheckbox = document.getElementById("continuePreviousYearStudies");
  currentPlan.continuingStudiesEnabled = Boolean(continueStudiesCheckbox?.checked);
  const contBookEl = document.getElementById("continuingBook");
  if (contBookEl) currentPlan.continuingBook = currentPlan.continuingStudiesEnabled ? contBookEl.value.trim() : "";
  const contLessonsEl = document.getElementById("continuingLessons");
  if (contLessonsEl) currentPlan.continuingLessons = contLessonsEl.value;
  currentPlan.practices = Array.from(document.querySelectorAll("#devotionalPractices input:checked")).map(i => i.value);
  currentPlan.focuses = Array.from(document.querySelectorAll("#curriculumFocus input:checked")).map(i => i.value);
  currentPlan.selectedGapIds = Array.from(document.querySelectorAll(".gap-card.selected")).map(c => c.dataset.topicId);
  currentPlan.quarterThemes = [
    document.getElementById("q1Theme")?.value,
    document.getElementById("q2Theme")?.value,
    document.getElementById("q3Theme")?.value,
    document.getElementById("q4Theme")?.value
  ].filter(Boolean);
  const notesEl = document.getElementById("teacherNotes");
  if (notesEl) currentPlan.notes = notesEl.value.trim();
  currentPlan.customTeacherTopics = JSON.parse(JSON.stringify(customTeacherTopics || []));
  currentPlan.unforeseenEvents = JSON.parse(JSON.stringify(unforeseenEvents || []));
  currentPlan.sundaysSnapshot = JSON.parse(JSON.stringify(sundaysState));
  currentPlan.availableClasses = [...availableClasses];
  currentPlan.importedFilename = jsonFilename;

  currentPlan.schemaSteps = 9;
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

  safeLocalStorageSet(STORAGE_KEY, JSON.stringify(list));
  localStorage.removeItem(CLEAN_STATE_KEY);
  hasUnsavedEdits = false;
  updateSavedTeachersUI();

  // Exporta o arquivo .json com o nome confirmado pelo usuário
  downloadJson(currentPlan, jsonFilename);

  const confirmBanner = document.getElementById("step8SaveConfirmationBanner");
  const confirmTitle = document.getElementById("step8SaveConfirmationTitle");
  const confirmDesc = document.getElementById("step8SaveConfirmationDesc");
  if (confirmBanner) {
    if (confirmTitle) {
      confirmTitle.textContent = `Registro de ${currentPlan.teacherName || "Professor(a)"} salvo com sucesso!`;
    }
    if (confirmDesc) {
      confirmDesc.textContent = `Sala: ${currentPlan.className || "—"} • Arquivo exportado: "${jsonFilename}" • Atualizado em ${nowStr}.`;
    }
    confirmBanner.style.display = "flex";
    confirmBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  showToast(`Arquivo salvo: "${jsonFilename}" (pasta Downloads do navegador) e nos Registros Salvos!`);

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
  updateCustomTopicsUI();
  unforeseenEvents = [];
  planScopeMode = "anual";
  scopeStartNum = 1;
  scopeEndNum = sundaysState.length;
  step4DatesExplicitlySet = false;
  refreshConventionLists();
  updateGlobalCounters();
  updateSavedTeachersUI();
  currentPlan = null;
  importedJsonFilename = null;
  hasUnsavedEdits = false;
  goToStep(1);
  showToast("Formulário limpo! Você voltou à tela inicial.");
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
        <strong>${escapeHtml(t.teacherName)}</strong> ${t.isCurrentTeacher ? `<span style="background:#1d4ed8;color:#fff;font-size:0.68rem;padding:2px 6px;border-radius:4px;margin-left:4px;">Ativo</span>` : ""} • <span style="color:#1d4ed8;font-weight:600">${escapeHtml(t.className)}</span>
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
  importedJsonFilename = currentPlan.importedFilename || null;
  document.getElementById("teacherName").value = currentPlan.teacherName || "";
  if (document.getElementById("teacherRole") && currentPlan.teacherRole) {
    document.getElementById("teacherRole").value = currentPlan.teacherRole;
  }
  ensureClassOptionExists(currentPlan.className || "Adultos");
  document.getElementById("className").value = currentPlan.className || "Adultos";
  if (Array.isArray(currentPlan.availableClasses) && currentPlan.availableClasses.length) {
    saveStoredClasses(currentPlan.availableClasses);
    renderClassSelectOptions(currentPlan.className || currentPlan.availableClasses[0]);
    renderClassManagerList();
  }
  if (currentPlan.sundaysSnapshot) {
    sundaysState = JSON.parse(JSON.stringify(currentPlan.sundaysSnapshot));
    persistPibjiEventsSettings();
  }
  coTeachers = Array.isArray(currentPlan.coTeachers) ? JSON.parse(JSON.stringify(currentPlan.coTeachers)) : [];
  renderCoTeachersList();
  if (currentPlan.customTeacherTopics) {
    customTeacherTopics = JSON.parse(JSON.stringify(currentPlan.customTeacherTopics));
  }
  updateCustomTopicsUI();
  unforeseenEvents = Array.isArray(currentPlan.unforeseenEvents)
    ? JSON.parse(JSON.stringify(currentPlan.unforeseenEvents))
    : [];
  gradeBuildMode = "manual";
  manualYearDivision = currentPlan.manualYearDivision || "bimestre";
  manualLessonsData = currentPlan.manualLessonsData ? JSON.parse(JSON.stringify(currentPlan.manualLessonsData)) : {};
  document.querySelectorAll("input[name='gradeBuildMode']").forEach(r => {
    const match = r.value === gradeBuildMode;
    r.checked = match;
    const card = r.closest(".option-card");
    if (card) card.classList.toggle("selected", match);
  });
  document.querySelectorAll("input[name='manualYearDivision']").forEach(r => {
    const match = r.value === manualYearDivision;
    r.checked = match;
    const card = r.closest(".option-card");
    if (card) card.classList.toggle("selected", match);
  });
  const manualPanelEl = document.getElementById("manualGradeModePanel");
  const autoPanelEl = document.getElementById("autoGradeModePanel");
  if (manualPanelEl && autoPanelEl) {
    manualPanelEl.style.display = gradeBuildMode === "manual" ? "block" : "none";
    autoPanelEl.style.display = gradeBuildMode === "manual" ? "none" : "block";
  }
  planScopeMode = currentPlan.planScopeMode || "anual";
  const hasImportedRange = Boolean(
    currentPlan.step4DatesExplicitlySet === true ||
    (typeof currentPlan.scopeStartNum === "number" && typeof currentPlan.scopeEndNum === "number" &&
     currentPlan.scopeStartNum >= 1 && currentPlan.scopeEndNum <= sundaysState.length)
  );
  step4DatesExplicitlySet = hasImportedRange;
  const rawStart = hasImportedRange ? Number(currentPlan.scopeStartNum) : 1;
  const rawEnd = hasImportedRange ? Number(currentPlan.scopeEndNum) : sundaysState.length;
  scopeStartNum = Number.isInteger(rawStart) ? Math.min(Math.max(rawStart, 1), sundaysState.length) : 1;
  scopeEndNum = Number.isInteger(rawEnd) ? Math.min(Math.max(rawEnd, scopeStartNum), sundaysState.length) : sundaysState.length;

  refreshConventionLists();
  updateGlobalCounters();
  updateSavedTeachersUI();
  closeModal("teachersModal");
  renderReviewStep();
  goToStep(6);
  showToast(`Planejamento de ${currentPlan.teacherName} carregado!`);
}

function deleteSavedTeacher(idx) {
  const list = getSavedTeachers();
  list.splice(idx, 1);
  safeLocalStorageSet(STORAGE_KEY, JSON.stringify(list));
  localStorage.removeItem(CLEAN_STATE_KEY);
  updateSavedTeachersUI();
  showToast("Registro removido.");
}


// =========================================================
// ENVIO DIRETO DA GRADE CURRICULAR VIA WHATSAPP (APP OU WEB)
// =========================================================
function buildCurriculumWhatsAppText(plan) {
  const qNames = ["1º Trimestre (Jan–Mar)", "2º Trimestre (Abr–Jun)", "3º Trimestre (Jul–Set)", "4º Trimestre (Out–Dez)"];
  const lines = [
    `*PLANEJAMENTO CURRICULAR EBD 2027 • PIBJI*`,
    `👤 *Professor(a):* ${plan.teacherName}`,
    `🏫 *Sala/Classe:* ${plan.className}`,
    `📅 *Escopo:* ${plan.scopeDescription} (${plan.totalActiveLessons} aulas)`,
    ``
  ];

  const presentQuarters = [...new Set(plan.lessons.map(l => l.q))];
  presentQuarters.forEach(qIdx => {
    const qRows = plan.lessons.filter(l => l.q === qIdx);
    if (!qRows.length) return;
    lines.push(`*${qNames[qIdx]} — ${plan.quarterNames[qIdx]}*`);
    qRows.forEach(r => {
      if (!r.hasClass) {
        lines.push(`• ${r.date} — _Sem aula (${r.calendarNote || "Recesso"})_`);
      } else {
        const profTag = r.teacher && r.teacher !== "—" ? ` [${r.teacher}]` : "";
        lines.push(`• *${r.date}* (#${r.lessonInQ}): ${r.title} (${r.ref})${profTag}`);
      }
    });
    lines.push(``);
  });

  return lines.join("\n").trim();
}

function isMobileDevice() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || "");
}

async function sendCurriculumViaWhatsAppDirect() {
  if (!currentPlan) {
    generateCurriculumPlan(true);
  }
  if (!currentPlan) return;

  const shareText = buildCurriculumWhatsAppText(currentPlan);
  const encodedText = encodeURIComponent(shareText);

  if (isMobileDevice()) {
    // No aparelho móvel: aciona diretamente o menu/app do WhatsApp sem abrir página intermediária
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Grade Curricular EBD 2027 • ${currentPlan.teacherName}`,
          text: shareText
        });
        showToast("Grade Curricular compartilhada!");
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    window.location.href = `whatsapp://send?text=${encodedText}`;
    return;
  }

  // No computador: abre diretamente o WhatsApp Web com a Grade Curricular preenchida, sem abrir página de opções
  window.open(`https://web.whatsapp.com/send?text=${encodedText}`, "_blank", "noopener,noreferrer");
  showToast("Abrindo WhatsApp Web com a Grade Curricular...");
}

function exportCurrentPlanJson() {
  if (!currentPlan) return;
  const slug = sanitizeFilenamePart(currentPlan.teacherName) || "professor";
  downloadJson(currentPlan, enforceEbdJsonFilename(`grade_2027_${slug}`));
}

function exportAllTeachersJson() {
  const list = getSavedTeachers();
  if (!list.length) {
    showToast("Salve pelo menos um professor antes de exportar.");
    return;
  }
  downloadJson(
    { igreja: "Primeira Igreja Batista em Jardim das Imbuias (PIBJI)", ano: 2027, availableClasses: [...availableClasses], totalRegistros: list.length, registros: list },
    enforceEbdJsonFilename("consolidado_2027_pibji")
  );
}

async function writeJsonIntoSelectedDirectory(directoryHandle, blob, filename) {
  let permission = await directoryHandle.queryPermission({ mode: "readwrite" });
  if (permission !== "granted") {
    permission = await directoryHandle.requestPermission({ mode: "readwrite" });
  }
  if (permission !== "granted") {
    throw new Error("Permissão de gravação na pasta não concedida.");
  }

  const dot = filename.lastIndexOf(".");
  const baseName = dot > 0 ? filename.slice(0, dot) : filename;
  const extension = dot > 0 ? filename.slice(dot) : ".json";
  let fileHandle = null;

  // Não sobrescreve exportações anteriores: acrescenta _2, _3 etc. quando necessário.
  for (let suffix = 1; suffix <= 100; suffix += 1) {
    const candidate = suffix === 1 ? `${baseName}${extension}` : `${baseName}_${suffix}${extension}`;
    try {
      await directoryHandle.getFileHandle(candidate, { create: false });
    } catch (err) {
      if (!err || err.name !== "NotFoundError") throw err;
      fileHandle = await directoryHandle.getFileHandle(candidate, { create: true });
      break;
    }
  }

  if (!fileHandle) throw new Error("Não foi possível reservar um nome de arquivo disponível.");

  const writable = await fileHandle.createWritable();
  try {
    await writable.write(blob);
    await writable.close();
  } catch (err) {
    if (typeof writable.abort === "function") {
      try { await writable.abort(); } catch (_) { /* ignora falha durante abort */ }
    }
    throw err;
  }
}

function downloadJson(obj, filename) {
  const finalFilename = enforceEbdJsonFilename(filename);
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });

  if (ebdExportDirectoryHandle) {
    const targetDirectory = ebdExportDirectoryHandle;
    writeJsonIntoSelectedDirectory(targetDirectory, blob, finalFilename)
      .then(() => showToast(`Arquivo ${finalFilename} salvo na pasta "${targetDirectory.name}".`))
      .catch(err => {
        console.error("Erro ao gravar JSON na pasta escolhida:", err);
        showToast(`Não foi possível gravar ${finalFilename} na pasta escolhida. Use "Pasta padrão" e tente novamente.`, "error");
      });
    return;
  }

  // Compatibilidade: navegadores sem acesso direto a pastas usam o download normal.
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = finalFilename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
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

  const printEventsEl = document.getElementById("printPibjiEventsList");
  if (printEventsEl) {
    const pibjiItems = (Array.isArray(sundaysState) ? sundaysState : [])
      .filter(s => s && s.type === "pibji")
      .sort((a, b) => (a.month - b.month) || (a.day - b.day));
    const extraItems = (Array.isArray(unforeseenEvents) ? unforeseenEvents : [])
      .map(ev => ({
        dateStr: ev.date || ev.dateStr || "",
        note: ev.title || ev.note || "Evento PIBJI",
        hasClass: ev.hasClass !== false
      }));

    const rowsHtml = [];
    pibjiItems.forEach(s => {
      const dd = String(s.day).padStart(2, "0");
      const mm = String(s.month + 1).padStart(2, "0");
      const statusTxt = s.hasClass ? "Com aula EBD" : "Sem aula EBD";
      rowsHtml.push(`<li><strong>${dd}/${mm}/2027</strong> — ${s.note || "Evento Interno PIBJI"} <span>(${statusTxt})</span></li>`);
    });
    extraItems.forEach(ev => {
      const statusTxt = ev.hasClass ? "Com aula EBD" : "Sem aula EBD";
      rowsHtml.push(`<li><strong>${ev.dateStr || "Data a confirmar"}</strong> — ${ev.note} <span>(${statusTxt})</span></li>`);
    });

    printEventsEl.innerHTML = rowsHtml.length
      ? `<h4>Eventos Internos da PIBJI • 2027</h4><ul>${rowsHtml.join("")}</ul>`
      : `<h4>Eventos Internos da PIBJI • 2027</h4><p>Nenhum evento interno cadastrado.</p>`;
  }
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = "";
  el.setAttribute("aria-hidden", "false");
  el.classList.add("open");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("open");
  el.setAttribute("aria-hidden", "true");
  el.style.display = "";
}

function showToast(msg) {
  updateStep8ActionButtonsState();
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3200);
}

function reapplyRotationIfNeeded() {
  if (!currentPlan) return;
  const mainName = (document.getElementById("teacherName")?.value.trim()) || currentPlan.teacherName;
  const mainRole = (document.getElementById("teacherRole")?.value) || currentPlan.teacherRole || "Titular Único (Todas as aulas)";
  const extras = (typeof coTeachers !== "undefined" && coTeachers.length) ? coTeachers : (currentPlan.coTeachers || []);
  currentPlan.teacherName = mainName;
  currentPlan.teacherRole = mainRole;
  currentPlan.coTeachers = JSON.parse(JSON.stringify(extras));
  const pool = getRotatingTeachersPool(mainName, mainRole, extras);
  let seq = 0;
  currentPlan.lessons.forEach(row => {
    if (row.hasClass) {
      const sunObj = sundaysState.find(s => s.num === row.sundayNum);
      const mIdx = sunObj ? sunObj.month : 0;
      row.teacher = assignLessonTeacher(pool, mainRole, seq, row.q, mIdx);
      seq++;
    }
  });
  renderLessonsTable(document.querySelector(".q-tab.active")?.dataset.q || "all");
}

window.addEventListener("beforeprint", () => {
  reapplyRotationIfNeeded();
  updatePrintHeaderInfo();
  render12MonthCalendar();
  document.querySelectorAll("#lessonsContainer .lesson-teacher-select").forEach(sel => {
    const td = sel.parentElement;
    if (!td || td.querySelector(".print-teacher-name")) return;
    const selectedOpt = sel.options[sel.selectedIndex];
    const cleanName = selectedOpt ? selectedOpt.textContent.replace(/^👤\s*/, "").trim() : "";
    const span = document.createElement("span");
    span.className = "print-teacher-name";
    span.textContent = cleanName;
    td.appendChild(span);
  });
});

window.addEventListener("afterprint", () => {
  document.querySelectorAll("#lessonsContainer .print-teacher-name").forEach(el => el.remove());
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
    const safeUrl = isSafeHttpUrl(link.url) ? escapeHtml(link.url) : "#";
    const safeFilename = escapeHtml(link.filename || "documento.pdf");
    const actionBtn = link.isPdfDownload
      ? `<a href="${safeUrl}" download="${safeFilename}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary" onclick="triggerDirectPdfDownload(event, '${safeUrl}', '${safeFilename}')">⬇️ Baixar PDF</a>`
      : `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-soft">Abrir ↗</a>`;

    return `
      <div class="useful-link-item">
        <div>
          <span class="link-cat-badge">${escapeHtml(link.category)}</span>
          <a href="${safeUrl}" ${link.isPdfDownload ? `download="${safeFilename}"` : ""} target="_blank" rel="noopener noreferrer" class="link-item-title">
            ${escapeHtml(link.title)} ↗
          </a>
          <p class="link-item-desc">${escapeHtml(link.desc)}</p>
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
function isRotationRole(roleStr) {
  const low = (roleStr || "").toLowerCase();
  return low.includes("revezamento");
}

function hydrateStep2FromExistingData() {
  const nameEl = document.getElementById("teacherName");
  const classEl = document.getElementById("className");
  const roleEl = document.getElementById("teacherRole");
  if (!nameEl) return;

  let sourcePlan = currentPlan;
  if (!sourcePlan) {
    const saved = getSavedTeachers();
    if (saved.length > 0) {
      sourcePlan = saved[saved.length - 1];
    }
  }

  if (sourcePlan) {
    if (!nameEl.value.trim() && sourcePlan.teacherName) {
      nameEl.value = sourcePlan.teacherName;
    }
    if (classEl && sourcePlan.className) {
      ensureClassOptionExists(sourcePlan.className);
      classEl.value = sourcePlan.className;
    }
    if (roleEl && sourcePlan.teacherRole) {
      roleEl.value = sourcePlan.teacherRole;
    }
    if ((!coTeachers || coTeachers.length === 0) && Array.isArray(sourcePlan.coTeachers) && sourcePlan.coTeachers.length > 0) {
      coTeachers = JSON.parse(JSON.stringify(sourcePlan.coTeachers));
    }
  }
}

function updateStep2UpdateBanner() {
  const banner = document.getElementById("step2UpdatePlanBanner");
  const descEl = document.getElementById("step2UpdatePlanDesc");
  if (!banner) return;

  const hasPlan = Boolean(currentPlan && Array.isArray(currentPlan.lessons) && currentPlan.lessons.length > 0);
  const savedList = getSavedTeachers();
  const hasSaved = savedList.length > 0;

  if (hasPlan || hasSaved) {
    banner.style.display = "flex";
    if (descEl) {
      const targetName = hasPlan
        ? `${currentPlan.teacherName} (${currentPlan.className})`
        : `${savedList[savedList.length - 1].teacherName} (${savedList[savedList.length - 1].className})`;
      descEl.textContent = `Cadastro ativo: ${targetName}. Após editar os dados acima ou a equipe, clique ao lado para atualizar a grade e o registro salvo.`;
    }
  } else {
    banner.style.display = "none";
  }
}

function syncMainTeacherAndClassIntoPlan() {
  const nameEl = document.getElementById("teacherName");
  const classEl = document.getElementById("className");
  const roleEl = document.getElementById("teacherRole");
  const newMainName = nameEl ? nameEl.value.trim() : "";
  const newClassName = classEl ? classEl.value : "Adultos";
  const newMainRole = roleEl ? roleEl.value : "Titular Único (Todas as aulas)";

  if (!newMainName) return false;

  if (!currentPlan) {
    const saved = getSavedTeachers();
    if (saved.length > 0) {
      currentPlan = JSON.parse(JSON.stringify(saved[saved.length - 1]));
    }
  }

  if (!currentPlan) return false;

  const oldMainName = currentPlan.teacherName;
  const oldClassName = currentPlan.className;

  currentPlan.teacherName = newMainName;
  currentPlan.className = newClassName;
  currentPlan.availableClasses = [...availableClasses];
  currentPlan.teacherRole = newMainRole;
  currentPlan.coTeachers = JSON.parse(JSON.stringify(coTeachers || []));
  currentPlan.updatedAt = new Date().toLocaleString("pt-BR");

  if (Array.isArray(currentPlan.lessons)) {
    const pool = getRotatingTeachersPool(newMainName, newMainRole, coTeachers);
    let seq = 0;
    currentPlan.lessons.forEach(row => {
      if (row.hasClass) {
        const sunObj = sundaysState.find(s => s.num === row.sundayNum);
        const mIdx = sunObj ? sunObj.month : 0;
        row.teacher = assignLessonTeacher(pool, newMainRole, seq, row.q, mIdx);
        seq++;
      }
    });
  }

  // Atualiza também no localStorage caso já exista registro salvo
  const list = getSavedTeachers();
  const matchIdx = list.findIndex(
    t => (t.id && currentPlan.id && t.id === currentPlan.id) ||
         (t.teacherName.toLowerCase() === (oldMainName || "").toLowerCase() && t.className === oldClassName)
  );
  if (matchIdx >= 0) {
    list[matchIdx] = JSON.parse(JSON.stringify(currentPlan));
    safeLocalStorageSet(STORAGE_KEY, JSON.stringify(list));
  }

  updateSavedTeachersUI();
  updateTopbarNavState();
  renderReviewStep();
  return true;
}

function applyStep2EditsAndUpdatePlan() {
  const nameEl = document.getElementById("teacherName");
  const newMainName = nameEl ? nameEl.value.trim() : "";
  if (!newMainName) {
    if (nameEl) nameEl.focus();
    showToast("Informe o nome do(a) Professor(a) para atualizar o planejamento.");
    return;
  }

  const pendingCoName = document.getElementById("coTeacherNameInput");
  if (pendingCoName && pendingCoName.value.trim()) {
    addCoTeacherFromInput();
  }

  const updated = syncMainTeacherAndClassIntoPlan();
  if (updated) {
    hasUnsavedEdits = false;
    goToStep(6);
    showToast(`Dados de ${newMainName} atualizados na Grade Curricular 2027!`);
  } else {
    generateCurriculumPlan(false);
  }
}

function startEditCoTeacher(id) {
  const item = coTeachers.find(ct => ct.id === id);
  if (!item) return;

  editingCoTeacherId = id;
  const nameEl = document.getElementById("coTeacherNameInput");
  const roleEl = document.getElementById("coTeacherRoleSelect");
  const titleEl = document.getElementById("coTeacherFormTitle");
  const addBtn = document.getElementById("btnAddCoTeacher");
  const cancelBtn = document.getElementById("btnCancelEditCoTeacher");

  if (nameEl) nameEl.value = item.name;
  if (roleEl) roleEl.value = item.role;
  if (titleEl) titleEl.textContent = "Editando Professor(a) da Sala *";
  if (addBtn) addBtn.textContent = "✔ Salvar Alteração";
  if (cancelBtn) cancelBtn.style.display = "inline-flex";

  renderCoTeachersList();
  if (nameEl && !isMobileDevice()) {
    nameEl.focus();
    nameEl.select();
  }
}

function cancelEditCoTeacher() {
  editingCoTeacherId = null;
  const nameEl = document.getElementById("coTeacherNameInput");
  const titleEl = document.getElementById("coTeacherFormTitle");
  const addBtn = document.getElementById("btnAddCoTeacher");
  const cancelBtn = document.getElementById("btnCancelEditCoTeacher");

  if (nameEl) nameEl.value = "";
  if (titleEl) titleEl.textContent = "Nome do(a) Professor(a) Adicional *";
  if (addBtn) addBtn.textContent = "+ Adicionar à Sala";
  if (cancelBtn) cancelBtn.style.display = "none";

  renderCoTeachersList();
}

function addCoTeacherFromInput() {
  const nameEl = document.getElementById("coTeacherNameInput");
  const roleEl = document.getElementById("coTeacherRoleSelect");
  const mainRoleEl = document.getElementById("teacherRole");
  const name = nameEl.value.trim();
  const role = roleEl.value;
  if (!name) {
    nameEl.focus();
    showToast("Informe o nome do(a) outro(a) professor(a) da sala.");
    return;
  }

  const normalizedName = name.toLowerCase();
  const mainTeacherName = (document.getElementById("teacherName")?.value || "").trim().toLowerCase();
  const isDuplicateCoTeacher = coTeachers.some(
    ct => ct.id !== editingCoTeacherId && (ct.name || "").trim().toLowerCase() === normalizedName
  );
  if (normalizedName === mainTeacherName || isDuplicateCoTeacher) {
    nameEl.focus();
    showToast("Este(a) professor(a) já está cadastrado(a) nesta sala.");
    return;
  }

  if (editingCoTeacherId) {
    const idx = coTeachers.findIndex(ct => ct.id === editingCoTeacherId);
    if (idx >= 0) {
      coTeachers[idx].name = name;
      coTeachers[idx].role = role;
    }
    if (mainRoleEl && isRotationRole(role)) {
      const currentMain = mainRoleEl.value || "";
      if (currentMain.toLowerCase().includes("único") || isRotationRole(currentMain)) {
        mainRoleEl.value = role;
      }
    }
    hasUnsavedEdits = true;
    cancelEditCoTeacher();
    syncMainTeacherAndClassIntoPlan();
    updateStep2UpdateBanner();
    showToast(`Dados de ${name} atualizados e aplicados à escala!`);
    return;
  }

  coTeachers.push({
    id: `coteacher_${Date.now()}`,
    name,
    role
  });

  if (mainRoleEl && isRotationRole(role)) {
    const currentMain = mainRoleEl.value || "";
    if (currentMain.toLowerCase().includes("único") || isRotationRole(currentMain)) {
      mainRoleEl.value = role;
    }
  }

  hasUnsavedEdits = true;
  nameEl.value = "";
  renderCoTeachersList();
  syncMainTeacherAndClassIntoPlan();
  updateStep2UpdateBanner();
  showToast(`${name} (${role}) adicionado(a) à escala da sala!`);
}

function removeCoTeacher(id) {
  if (editingCoTeacherId === id) {
    cancelEditCoTeacher();
  }
  coTeachers = coTeachers.filter(ct => ct.id !== id);
  hasUnsavedEdits = true;
  renderCoTeachersList();
  syncMainTeacherAndClassIntoPlan();
  updateStep2UpdateBanner();
  showToast("Professor(a) removido(a) da lista da sala.");
}

function renderCoTeachersList() {
  const container = document.getElementById("coTeachersList");
  const badge = document.getElementById("coTeachersCountBadge");
  const screenTotalEl = document.getElementById("coTeachersScreenTotal");
  if (!container) return;

  if (badge) badge.textContent = String(coTeachers.length);

  const mainTeacherName = (document.getElementById("teacherName")?.value || currentPlan?.teacherName || "").trim();
  const totalTeam = (mainTeacherName ? 1 : 0) + coTeachers.length;
  if (screenTotalEl) {
    screenTotalEl.textContent = totalTeam === 1 ? "1 professor(a)" : `${totalTeam} professores`;
  }

  const mainTeacherHtml = mainTeacherName ? `
    <div class="co-teacher-chip">
      <div class="co-teacher-chip-info">
        <strong>👤 ${escapeHtml(mainTeacherName)}</strong>
        <span class="co-teacher-role-pill">Professor(a) titular</span>
      </div>
    </div>
  ` : "";

  const additionalTeachersHtml = coTeachers.map(ct => `
    <div class="co-teacher-chip ${editingCoTeacherId === ct.id ? "is-editing" : ""}">
      <div class="co-teacher-chip-info">
        <strong>👤 ${escapeHtml(ct.name)}</strong>
        <span class="co-teacher-role-pill">${escapeHtml(ct.role)}</span>
      </div>
      <div class="co-teacher-chip-actions">
        <button type="button" class="btn-icon-edit" title="Editar professor(a)" onclick="startEditCoTeacher('${ct.id}')">✏️ Editar</button>
        <button type="button" class="btn-icon-del" title="Remover professor da sala" onclick="removeCoTeacher('${ct.id}')">✕</button>
      </div>
    </div>
  `).join("");

  container.innerHTML = mainTeacherHtml + additionalTeachersHtml || `<div style="padding:18px;text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;font-size:0.84rem;color:#64748b;">Nenhum professor cadastrado nesta sala ainda.</div>`;
}


const STEP_COMBO_TITLES = {
  1: "Boas-Vindas",
  2: "Professor & Sala",
  3: "Nosso Calendário",
  4: "Escopo & Perfil",
  5: "Criação da Grade e Temas",
  6: "Grade Curricular 2027 (Resumo)",
  7: "Links Úteis"
};

function initStepCombobox() {
  const combo = document.getElementById("stepCombobox");
  const trigger = document.getElementById("stepComboboxTrigger");
  const menu = document.getElementById("stepComboboxMenu");
  if (!combo || !trigger || !menu) return;

  const setOpen = (isOpen) => {
    combo.classList.toggle("open", isOpen);
    trigger.setAttribute("aria-expanded", String(isOpen));
  };

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(!combo.classList.contains("open"));
  });

  menu.querySelectorAll(".step-combo-option").forEach(opt => {
    opt.addEventListener("click", () => {
      const targetStep = parseInt(opt.dataset.step, 10);
      setOpen(false);
      goToStep(targetStep);
    });
  });

  document.addEventListener("click", (e) => {
    if (!combo.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && combo.classList.contains("open")) {
      setOpen(false);
      trigger.focus();
    }
  });

  syncStepComboboxUI(currentStep);
}

function syncStepComboboxUI(step) {
  const badgeEl = document.getElementById("stepComboBadge");
  const labelEl = document.getElementById("stepComboLabel");
  const eyebrowEl = document.querySelector(".step-combo-eyebrow");

  if (step === 1) {
    if (badgeEl) badgeEl.innerHTML = '<img src="icon-ebd.svg" alt="EBD" style="width:20px;height:20px;object-fit:contain;" />';
    if (eyebrowEl) eyebrowEl.textContent = "APRESENTAÇÃO";
  } else if (step === 7) {
    if (badgeEl) badgeEl.textContent = "🔗";
    if (eyebrowEl) eyebrowEl.textContent = "LINKS ÚTEIS";
  } else {
    const displayNum = step - 1;
    if (badgeEl) badgeEl.textContent = String(displayNum);
    if (eyebrowEl) eyebrowEl.textContent = `ETAPA ATUAL • ${displayNum} DE 5`;
  }
  if (labelEl) labelEl.textContent = STEP_COMBO_TITLES[step] || `Etapa ${step}`;

  document.querySelectorAll(".step-combo-option").forEach(opt => {
    const s = parseInt(opt.dataset.step, 10);
    const statusEl = opt.querySelector(".step-opt-status");
    opt.classList.remove("active", "done");
    opt.setAttribute("aria-selected", String(s === step));
    if (s === step) {
      opt.classList.add("active");
      if (statusEl) statusEl.textContent = "Atual";
    } else if (s < step) {
      opt.classList.add("done");
      if (statusEl) statusEl.textContent = "✓";
    } else {
      if (statusEl) statusEl.textContent = "";
    }
  });
}


function normalizeImportedPlanSchema(planObj) {
  if (!planObj || typeof planObj !== "object") return planObj;
  const normalized = { ...planObj };
  if (normalized.schemaSteps === 9 || !normalized.schemaSteps) {
    normalized.schemaSteps = 9;
  }
  if (!Array.isArray(normalized.coTeachers)) normalized.coTeachers = [];
  if (!Array.isArray(normalized.customTeacherTopics)) normalized.customTeacherTopics = [];
  if (!Array.isArray(normalized.unforeseenEvents)) normalized.unforeseenEvents = [];
  return normalized;
}

function applyImportedPlanObject(planObj, sourceFilename = null) {
  if (!planObj || !Array.isArray(planObj.lessons)) {
    throw new Error("Formato de grade inválido.");
  }
  try { localStorage.removeItem(CLEAN_STATE_KEY); } catch (e) {}
  currentPlan = normalizeImportedPlanSchema(planObj);
  if (sourceFilename) {
    importedJsonFilename = sourceFilename;
    currentPlan.importedFilename = sourceFilename;
  } else if (currentPlan.importedFilename) {
    importedJsonFilename = currentPlan.importedFilename;
  } else {
    importedJsonFilename = null;
  }
  document.getElementById("teacherName").value = currentPlan.teacherName || "";
  if (document.getElementById("teacherRole") && currentPlan.teacherRole) {
    document.getElementById("teacherRole").value = currentPlan.teacherRole;
  }
  if (currentPlan.className) {
    ensureClassOptionExists(currentPlan.className);
    document.getElementById("className").value = currentPlan.className;
  }
  toggleContinuingStudyFields(Boolean(currentPlan.continuingStudiesEnabled ?? currentPlan.continuingBook));
  if (document.getElementById("continuingBook") && typeof currentPlan.continuingBook === "string") {
    document.getElementById("continuingBook").value = currentPlan.continuingBook;
  }
  if (document.getElementById("continuingLessons") && currentPlan.continuingLessons !== undefined) {
    document.getElementById("continuingLessons").value = String(currentPlan.continuingLessons);
  }
  if (document.getElementById("teacherNotes") && typeof currentPlan.notes === "string") {
    document.getElementById("teacherNotes").value = currentPlan.notes;
  }
  if (Array.isArray(currentPlan.quarterThemes) && currentPlan.quarterThemes.length === 4) {
    ["q1Theme", "q2Theme", "q3Theme", "q4Theme"].forEach((id, i) => {
      const sel = document.getElementById(id);
      if (sel && currentPlan.quarterThemes[i]) sel.value = currentPlan.quarterThemes[i];
    });
  }
  if (Array.isArray(currentPlan.practices)) {
    document.querySelectorAll("#devotionalPractices .chip-card").forEach(card => {
      const cb = card.querySelector("input[type='checkbox']");
      if (cb) {
        cb.checked = currentPlan.practices.includes(cb.value);
        card.classList.toggle("selected", cb.checked);
      }
    });
  }
  if (Array.isArray(currentPlan.focuses)) {
    document.querySelectorAll("#curriculumFocus .chip-card").forEach(card => {
      const cb = card.querySelector("input[type='checkbox']");
      if (cb) {
        cb.checked = currentPlan.focuses.includes(cb.value);
        card.classList.toggle("selected", cb.checked);
      }
    });
  }
  if (Array.isArray(currentPlan.selectedGapIds)) {
    document.querySelectorAll(".gap-card").forEach(card => {
      card.classList.toggle("selected", currentPlan.selectedGapIds.includes(card.dataset.topicId));
    });
  }
  if (Array.isArray(currentPlan.availableClasses) && currentPlan.availableClasses.length) {
    saveStoredClasses(currentPlan.availableClasses);
    renderClassSelectOptions(currentPlan.className || currentPlan.availableClasses[0]);
  }
  if (Array.isArray(currentPlan.sundaysSnapshot)) {
    sundaysState = JSON.parse(JSON.stringify(currentPlan.sundaysSnapshot));
    persistPibjiEventsSettings();
  }
  coTeachers = Array.isArray(currentPlan.coTeachers) ? JSON.parse(JSON.stringify(currentPlan.coTeachers)) : [];
  renderCoTeachersList();
  customTeacherTopics = Array.isArray(currentPlan.customTeacherTopics)
    ? JSON.parse(JSON.stringify(currentPlan.customTeacherTopics))
    : [];
  updateCustomTopicsUI();
  unforeseenEvents = Array.isArray(currentPlan.unforeseenEvents)
    ? JSON.parse(JSON.stringify(currentPlan.unforeseenEvents))
    : [];
  gradeBuildMode = "manual";
  manualYearDivision = currentPlan.manualYearDivision || "bimestre";
  manualLessonsData = currentPlan.manualLessonsData ? JSON.parse(JSON.stringify(currentPlan.manualLessonsData)) : {};
  document.querySelectorAll("input[name='gradeBuildMode']").forEach(r => {
    const match = r.value === gradeBuildMode;
    r.checked = match;
    const card = r.closest(".option-card");
    if (card) card.classList.toggle("selected", match);
  });
  document.querySelectorAll("input[name='manualYearDivision']").forEach(r => {
    const match = r.value === manualYearDivision;
    r.checked = match;
    const card = r.closest(".option-card");
    if (card) card.classList.toggle("selected", match);
  });
  const manualPanelEl = document.getElementById("manualGradeModePanel");
  const autoPanelEl = document.getElementById("autoGradeModePanel");
  if (manualPanelEl && autoPanelEl) {
    manualPanelEl.style.display = gradeBuildMode === "manual" ? "block" : "none";
    autoPanelEl.style.display = gradeBuildMode === "manual" ? "none" : "block";
  }
  planScopeMode = currentPlan.planScopeMode || "anual";
  const hasImportedRange = Boolean(
    currentPlan.step4DatesExplicitlySet === true ||
    (typeof currentPlan.scopeStartNum === "number" && typeof currentPlan.scopeEndNum === "number" &&
     currentPlan.scopeStartNum >= 1 && currentPlan.scopeEndNum <= sundaysState.length)
  );
  step4DatesExplicitlySet = hasImportedRange;
  scopeStartNum = hasImportedRange ? currentPlan.scopeStartNum : 1;
  scopeEndNum = hasImportedRange ? currentPlan.scopeEndNum : sundaysState.length;

  refreshConventionLists();
  updateGlobalCounters();
  updateSavedTeachersUI();
  updateTopbarNavState();
  renderReviewStep();
  goToStep(6);
  showToast(`Grade de ${currentPlan.teacherName || "Professor(a)"} importada com sucesso!`);
}

function processEbdJsonImport(parsed, sourceFilename) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("O conteúdo do arquivo JSON é inválido.");
  }

  // Os arquivos seletivos são aplicados somente à categoria identificada no próprio JSON.
  if (parsed.ebdTipoArquivo) {
    const applied = applyImportedSelectiveConfiguration(parsed, sourceFilename);
    if (applied) return;
  }

  // Compatibilidade com o formato consolidado já utilizado pelo aplicativo.
  if (Array.isArray(parsed.registros)) {
    if (Array.isArray(parsed.availableClasses) && parsed.availableClasses.length) {
      saveStoredClasses(parsed.availableClasses);
      renderClassSelectOptions(parsed.availableClasses[0]);
      renderClassManagerList();
    }
    if (!parsed.registros.length) {
      showToast("O arquivo consolidado não possui grades salvas.");
      return;
    }
    const list = getSavedTeachers();
    parsed.registros.forEach(reg => {
      if (reg && Array.isArray(reg.lessons)) {
        const idx = list.findIndex(
          t => (t.teacherName || "").toLowerCase() === (reg.teacherName || "").toLowerCase() && t.className === reg.className
        );
        if (idx >= 0) list[idx] = reg;
        else list.push(reg);
      }
    });
    safeLocalStorageSet(STORAGE_KEY, JSON.stringify(list));
    localStorage.removeItem(CLEAN_STATE_KEY);
    updateSavedTeachersUI();
    if (parsed.registros.length === 1) {
      applyImportedPlanObject(parsed.registros[0], sourceFilename);
    } else {
      openModal("teachersModal");
      showToast(`${parsed.registros.length} grades importadas! Selecione qual deseja abrir.`);
    }
    return;
  }

  applyImportedPlanObject(parsed, sourceFilename);
}

function readEbdJsonFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = event => resolve(String(event.target.result || ""));
    reader.onerror = () => reject(new Error("Falha ao ler o arquivo."));
    reader.readAsText(file, "utf-8");
  });
}

async function importEbdJsonFiles(files, inputToReset = null) {
  const selectedFiles = Array.from(files || []).filter(file => file && /\.json$/i.test(file.name || ""));
  if (!selectedFiles.length) {
    showToast("Selecione um ou mais arquivos .json para importar.", "error");
    if (inputToReset) inputToReset.value = "";
    return;
  }

  closeModal("importPlansModal");
  const prepared = [];
  const failures = [];

  for (const file of selectedFiles) {
    try {
      const content = await readEbdJsonFile(file);
      prepared.push({ file, parsed: JSON.parse(content) });
    } catch (err) {
      failures.push(`${file.name}: ${err.message || "JSON inválido"}`);
    }
  }

  // Importa primeiro os registros completos e depois as categorias seletivas,
  // para que Professores, Classes e Eventos importados separadamente prevaleçam.
  prepared.sort((a, b) => Number(Boolean(a.parsed && a.parsed.ebdTipoArquivo)) - Number(Boolean(b.parsed && b.parsed.ebdTipoArquivo)));

  let imported = 0;
  for (const item of prepared) {
    try {
      processEbdJsonImport(item.parsed, item.file.name);
      imported += 1;
    } catch (err) {
      console.error(`Falha ao importar ${item.file.name}:`, err);
      failures.push(`${item.file.name}: ${err.message || "não foi possível importar"}`);
    }
  }

  if (inputToReset) inputToReset.value = "";
  if (imported && !failures.length) {
    showImportModalError("");
    showToast(`${imported} arquivo(s) importado(s) com sucesso.`);
  } else if (failures.length) {
    const failMsg = (imported ? `${imported} importado(s), ` : "") + `${failures.length} falha(s):\n` + failures.join("\n");
    openModal("importPlansModal");
    showImportModalError(failMsg);
  } else {
    showToast(`Nenhum arquivo foi importado. ${failures.join(" | ")}`, "error");
  }
}

function handleImportSavedPlanFile(e) {
  const files = Array.from(e.target.files || []).filter(file => isCompatibleEbdJsonFilename(file.name));
  if (!files.length) {
    showToast("Selecione ao menos um arquivo no formato ebd_*.json.", "error");
    e.target.value = "";
    return;
  }

  const firstRelativePath = files.find(file => file.webkitRelativePath)?.webkitRelativePath;
  updateSelectedImportDirectoryUI(firstRelativePath
    ? firstRelativePath.split("/").slice(0, -1).join("/")
    : `Seleção manual (${files.length} arquivo(s))`);
  listedDirectoryFiles = files.map(file => ({
    name: file.name,
    path: file.webkitRelativePath || file.name,
    size: file.size,
    lastModified: file.lastModified,
    file
  })).sort((a, b) => b.lastModified - a.lastModified);

  renderImportDirectoryScanResult(listedDirectoryFiles, selectedImportDirectoryLabel || "arquivos selecionados");
  showToast(`${listedDirectoryFiles.length} arquivo(s) pronto(s) para importação. Marque os desejados e clique em Importar selecionados.`);
  e.target.value = "";
}

function clearAllAppData() {
  const confirmed = window.confirm(
    "⚠️ ATENÇÃO: Limpar Tudo!\n\nEsta ação irá excluir permanentemente todos os registros salvos no aplicativo, limpar a grade atual, os professores, os eventos personalizados e redefinir o app para o estado inicial vazio.\n\nDeseja realmente continuar?"
  );
  if (!confirmed) {
    showToast("Operação cancelada. Nenhum dado foi excluído.");
    return;
  }

  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PROFESSORS_SETTINGS_STORAGE_KEY);
    // Mantém a configuração dos eventos internos PIBJI mesmo após "Limpar Tudo".
    sessionStorage.clear();
    safeLocalStorageSet(CLEAN_STATE_KEY, "true");
  } catch (e) {
    // ignora restrições de storage
  }

  // Zera estado em memória
  currentPlan = null;
  importedJsonFilename = null;
  hasUnsavedEdits = false;
  coTeachers = [];
  customTeacherTopics = [];
  manualLessonsData = {};
  gradeBuildMode = "manual";
  manualYearDivision = "bimestre";
  document.querySelectorAll("input[name='gradeBuildMode']").forEach(r => {
    const match = r.value === gradeBuildMode;
    r.checked = match;
    const card = r.closest(".option-card");
    if (card) card.classList.toggle("selected", match);
  });
  unforeseenEvents = [];
  sundaysState = JSON.parse(JSON.stringify(INITIAL_PIBJI_SUNDAYS_2027));
  // Reaplica os eventos internos salvos para que permaneçam visíveis após a limpeza.
  try {
    const savedPibjiEvents = JSON.parse(localStorage.getItem(PIBJI_EVENTS_SETTINGS_STORAGE_KEY) || "null");
    if (savedPibjiEvents && Array.isArray(savedPibjiEvents.eventosPIBJI)) {
      applyPibjiEventsToCalendar(savedPibjiEvents.eventosPIBJI);
    }
  } catch (err) {
    console.warn("Não foi possível restaurar os eventos PIBJI após a limpeza:", err);
  }
  planScopeMode = "anual";
  scopeStartNum = 1;
  scopeEndNum = sundaysState.length;
  step4DatesExplicitlySet = false;

  // Limpa campos de formulário na interface
  const nameInput = document.getElementById("teacherName");
  if (nameInput) nameInput.value = "";
  const classSel = document.getElementById("className");
  if (classSel) classSel.selectedIndex = 0;
  const roleSel = document.getElementById("teacherRole");
  if (roleSel) roleSel.value = "Revezamento Semanal (1x1 — Alterna cada domingo)";
  const coInput = document.getElementById("coTeacherNameInput");
  if (coInput) coInput.value = "";
  toggleContinuingStudyFields(false);
  const contBook = document.getElementById("continuingBook");
  if (contBook) contBook.value = "";
  const contLessons = document.getElementById("continuingLessons");
  if (contLessons) contLessons.value = "13";
  const notesEl = document.getElementById("teacherNotes");
  if (notesEl) notesEl.value = "";
  const newEpTitle = document.getElementById("newEpisodeTitle");
  if (newEpTitle) newEpTitle.value = "";
  const importInput = document.getElementById("importSavedPlanInput");
  if (importInput) importInput.value = "";

  // Desmarca cards do Radar de Temas Esquecidos
  document.querySelectorAll(".gap-card.selected").forEach(card => card.classList.remove("selected"));

  // Limpa todos os blocos visuais da etapa 8
  renderEmptyStep8State();

  renderCoTeachersList();
  refreshConventionLists();
  updateGlobalCounters();
  updateSavedTeachersUI();
  updateTopbarNavState();
  render12MonthCalendar();

  updateStep8ActionButtonsState();
  goToStep(1);
  showToast("Todos os dados foram excluídos e o aplicativo foi limpo!");
}


function renderEmptyStep8State() {
  updateStep8ActionButtonsState();
  const headerEl = document.getElementById("reviewTeacherHeader");
  if (headerEl) headerEl.textContent = "Nenhuma Grade Curricular Carregada ou Gerada";

  const valBox = document.getElementById("validationStatusBox");
  if (valBox) {
    valBox.className = "validation-panel warning";
    valBox.innerHTML = `
      <strong>⚠️ Nenhuma Grade Curricular Carregada ou Gerada:</strong> Gere uma grade curricular ou importe um arquivo (.JSON) antes de salvar o registro do professor.
    `;
  }

  const summaryBanner = document.getElementById("planSummaryBanner");
  if (summaryBanner) {
    summaryBanner.innerHTML = `
      <div class="summary-item">
        <span>Status do Aplicativo</span>
        <strong>Limpo • Sem dados importados ou gerados</strong>
      </div>
      <div class="summary-item">
        <span>Professor(a) / Sala</span>
        <strong>Não definido</strong>
      </div>
      <div class="summary-item">
        <span>Aulas na Grade</span>
        <strong>0 aulas</strong>
      </div>
    `;
  }

  const printClass = document.getElementById("printClassName");
  if (printClass) printClass.textContent = "—";
  const printTeachers = document.getElementById("printTeachersList");
  if (printTeachers) printTeachers.textContent = "—";

  const lessonsContainer = document.getElementById("lessonsContainer");
  if (lessonsContainer) {
    lessonsContainer.innerHTML = `
      <div style="text-align:center;padding:36px 20px;background:#f8fafc;border:1.5px dashed #cbd5e1;border-radius:14px;">
        <p style="font-size:1rem;font-weight:700;color:#1e3a8a;margin-bottom:6px;">Nenhuma grade curricular exibida no momento</p>
        <p style="font-size:0.86rem;color:#475569;margin-bottom:16px;">Todos os dados anteriores foram limpos. Inicie o preenchimento a partir da Etapa 2 para criar uma nova grade.</p>
        <button type="button" class="btn btn-primary" onclick="goToStep(1)">← Voltar ao início</button>
      </div>
    `;
  }
}


function hasAnyAppDataOrChanges() {
  if (currentPlan && Array.isArray(currentPlan.lessons) && currentPlan.lessons.length > 0) return true;
  if (hasUnsavedEdits) return true;
  const typedName = document.getElementById("teacherName") ? document.getElementById("teacherName").value.trim() : "";
  const contBook = document.getElementById("continuingBook") ? document.getElementById("continuingBook").value.trim() : "";
  const notesVal = document.getElementById("teacherNotes") ? document.getElementById("teacherNotes").value.trim() : "";
  if (typedName || contBook || notesVal) return true;
  if (Array.isArray(coTeachers) && coTeachers.length > 0) return true;
  if (Array.isArray(customTeacherTopics) && customTeacherTopics.length > 0) return true;
  if (Array.isArray(unforeseenEvents) && unforeseenEvents.length > 0) return true;
  if (document.querySelectorAll(".gap-card.selected").length > 0) return true;
  return false;
}

function updateStep8ActionButtonsState() {
  const warnEl = document.getElementById("step6EmptyPlanWarning");
  if (warnEl) {
    warnEl.style.display = currentPlan ? "none" : "block";
  }
  const hasData = hasAnyAppDataOrChanges();
  const idsToToggle = [
    "btnSaveTeacherProfile",
    "btnShareCurriculumWhatsApp",
    "btnOpenReportsModal",
    "btnViewAllScope",
    "btnSaveAndReturnHome",
    "btnPrintSelectedQuarterTable"
  ];
  idsToToggle.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.disabled = !hasData;
    }
  });
  document.querySelectorAll("#quarterTabs .q-tab").forEach(tab => {
    tab.disabled = !hasData;
  });
  if (typeof syncQuarterPrintButtonState === "function") {
    syncQuarterPrintButtonState();
  }
}


// =========================================================
// CENTRAL DE RELATÓRIOS & GERAÇÃO/ABERTURA AUTOMÁTICA DE PDF
// =========================================================
function openReportsCenterModal() {
  if (!currentPlan && !getSavedTeachers().length) {
    showToast("Gere ou carregue um planejamento antes de emitir relatórios.");
    return;
  }
  openModal("reportsModal");
}

function getAllRoomTeachersNames(plan) {
  const names = [plan.teacherName, ...(plan.coTeachers || []).map(c => c.name)].filter(Boolean);
  if (Array.isArray(plan.lessons)) {
    plan.lessons.forEach(l => {
      if (l.hasClass && l.teacher && l.teacher !== "—" && !names.includes(l.teacher)) {
        names.push(l.teacher);
      }
    });
  }
  return names;
}

function normalizePdfTables(root, pageContentWidth = 1034) {
  if (!root) return;

  root.style.boxSizing = "border-box";
  root.style.width = `${pageContentWidth + 28}px`;
  root.style.maxWidth = `${pageContentWidth + 28}px`;
  root.style.minWidth = "0";
  root.style.marginLeft = "0";
  root.style.marginRight = "0";
  root.style.transform = "none";
  root.style.overflow = "visible";

  root.querySelectorAll("*").forEach((el) => {
    el.style.transform = "none";
    el.style.left = "auto";
    el.style.right = "auto";
    el.style.boxSizing = "border-box";
  });

  root.querySelectorAll(".quarter-block, .lessons-container, .table-responsive, .report-container, .pdf-report-wrapper").forEach((el) => {
    el.style.boxSizing = "border-box";
    el.style.width = "100%";
    el.style.maxWidth = "100%";
    el.style.minWidth = "0";
    el.style.marginLeft = "0";
    el.style.marginRight = "0";
    el.style.paddingLeft = "0";
    el.style.paddingRight = "0";
    el.style.overflow = "visible";
    el.style.transform = "none";
    el.scrollLeft = 0;
  });

  root.querySelectorAll("table").forEach((table) => {
    const firstRow = table.querySelector("tr");
    if (!firstRow) return;
    const cells = Array.from(firstRow.children);
    const count = cells.length || 1;
    let widths;
    if (count === 5) widths = [10, 13, 27, 17, 33];
    else if (count === 6) widths = [7, 10, 25, 13, 20, 25];
    else if (count === 4) widths = [12, 18, 45, 25];
    else widths = Array(count).fill(100 / count);

    const oldColgroup = table.querySelector(":scope > colgroup");
    if (oldColgroup) oldColgroup.remove();
    const colgroup = document.createElement("colgroup");
    widths.forEach((width) => {
      const col = document.createElement("col");
      col.style.width = `${width}%`;
      colgroup.appendChild(col);
    });
    table.insertBefore(colgroup, table.firstChild);

    table.style.display = "table";
    table.style.boxSizing = "border-box";
    table.style.width = "100%";
    table.style.minWidth = "0";
    table.style.maxWidth = "100%";
    table.style.tableLayout = "fixed";
    table.style.borderCollapse = "collapse";
    table.style.marginLeft = "0";
    table.style.marginRight = "0";
    table.style.transform = "none";
    table.querySelectorAll("th, td").forEach((cell) => {
      cell.style.boxSizing = "border-box";
      cell.style.minWidth = "0";
      cell.style.maxWidth = "none";
      cell.style.whiteSpace = "normal";
      cell.style.overflow = "visible";
      cell.style.overflowWrap = "anywhere";
      cell.style.wordBreak = "normal";
    });
  });
}

function buildReportContainerElement(reportType) {
  const wrapper = document.createElement("div");
  wrapper.style.background = "#ffffff";
  wrapper.style.padding = "14px";
  wrapper.style.color = "#0f172a";
  wrapper.style.fontFamily = "'Inter', Arial, sans-serif";
  wrapper.style.width = "1062px";
  wrapper.style.boxSizing = "border-box";

  const nowStr = new Date().toLocaleString("pt-BR");

  if (reportType === "consolidado_geral") {
    const saved = getSavedTeachers();
    const listToRender = saved.length ? saved : (currentPlan ? [currentPlan] : []);
    wrapper.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#eff6ff;border:1.5px solid #93c5fd;border-radius:8px;margin-bottom:14px;">
        <div>
          <strong style="font-size:1.05rem;color:#1e3a8a;">Relatório Consolidado EBD 2027 • PIBJI</strong>
          <div style="font-size:0.8rem;color:#475569;">Primeira Igreja Batista em Jardim das Imbuias • Emitido em ${nowStr}</div>
        </div>
        <div style="font-size:0.84rem;font-weight:700;color:#1e3a8a;">Total de Registros: ${listToRender.length}</div>
      </div>
      ${listToRender.map((p, idx) => {
        const profs = getAllRoomTeachersNames(p).join(" • ");
        const activeLessons = (p.lessons || []).filter(l => l.hasClass);
        return `
          <div style="border:1px solid #cbd5e1;border-radius:10px;margin-bottom:14px;overflow:hidden;page-break-inside:avoid;">
            <div style="background:#1e3a8a;color:#fff;padding:8px 12px;display:flex;justify-content:space-between;font-size:0.86rem;font-weight:700;">
              <span>${idx + 1}. Classe: ${p.className} — Professores: ${profs}</span>
              <span>${p.scopeDescription || "Anual"} (${activeLessons.length} aulas)</span>
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:0.74rem;">
              <thead>
                <tr style="background:#f1f5f9;text-align:left;color:#475569;">
                  <th style="padding:5px 8px;width:95px;">Data</th>
                  <th style="padding:5px 8px;width:160px;">Professor(a)</th>
                  <th style="padding:5px 8px;">Tema da Lição</th>
                  <th style="padding:5px 8px;width:140px;">Texto Bíblico</th>
                </tr>
              </thead>
              <tbody>
                ${activeLessons.map(l => `
                  <tr style="border-top:1px solid #e2e8f0;">
                    <td style="padding:4px 8px;font-weight:700;color:#1e3a8a;">${l.date}</td>
                    <td style="padding:4px 8px;font-weight:600;">${l.teacher || p.teacherName}</td>
                    <td style="padding:4px 8px;">${l.title}</td>
                    <td style="padding:4px 8px;font-weight:600;">${l.ref}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;
      }).join("")}
    `;
    normalizePdfTables(wrapper, 1034);
    return wrapper;
  }

  const allProfsStr = getAllRoomTeachersNames(currentPlan).join(" • ");
  const headerBannerHtml = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding:10px 14px;margin-bottom:14px;background:#eff6ff;border:1.5px solid #93c5fd;border-radius:8px;color:#0f172a;">
      <div>
        <div style="font-size:1.02rem;font-weight:800;color:#1e3a8a;">Planejamento Curricular EBD 2027 • PIBJI</div>
        <div style="font-size:0.76rem;color:#475569;">Primeira Igreja Batista em Jardim das Imbuias • Emitido em ${nowStr}</div>
      </div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.84rem;">
        <span><strong style="color:#1e3a8a;">Sala / Classe:</strong> ${currentPlan.className}</span>
        <span><strong style="color:#1e3a8a;">Professores:</strong> ${allProfsStr}</span>
      </div>
    </div>
  `;

  if (reportType === "escala_professores") {
    const qRanges = ["1º Trimestre (Jan–Mar)", "2º Trimestre (Abr–Jun)", "3º Trimestre (Jul–Set)", "4º Trimestre (Out–Dez)"];
    const presentQuarters = [...new Set(currentPlan.lessons.map(l => l.q))];
    const teacherCounts = {};
    currentPlan.lessons.filter(l => l.hasClass).forEach(l => {
      const t = l.teacher || currentPlan.teacherName;
      teacherCounts[t] = (teacherCounts[t] || 0) + 1;
    });

    const summaryBadges = Object.entries(teacherCounts)
      .map(([name, cnt]) => `<span style="background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:4px 10px;border-radius:999px;font-size:0.78rem;font-weight:700;">👤 ${name}: ${cnt} aula(s)</span>`)
      .join(" ");

    wrapper.innerHTML = `
      ${headerBannerHtml}
      <div style="margin-bottom:12px;">
        <h3 style="font-size:0.96rem;color:#1e3a8a;margin-bottom:6px;">Escala de Professores & Cronograma de Aulas (2027)</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">${summaryBadges}</div>
      </div>
      ${presentQuarters.map(qIdx => {
        const qRows = currentPlan.lessons.filter(l => l.q === qIdx);
        return `
          <div style="border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px;overflow:hidden;">
            <div style="background:#1e3a8a;color:#fff;padding:6px 10px;font-size:0.82rem;font-weight:700;">
              ${qRanges[qIdx]} — ${currentPlan.quarterNames[qIdx]}
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:0.75rem;">
              <thead>
                <tr style="background:#f1f5f9;text-align:left;color:#475569;">
                  <th style="padding:5px 8px;width:65px;">Aula</th>
                  <th style="padding:5px 8px;width:95px;">Data</th>
                  <th style="padding:5px 8px;width:190px;">Professor(a)</th>
                  <th style="padding:5px 8px;">Tema & Texto Bíblico</th>
                </tr>
              </thead>
              <tbody>
                ${qRows.map(r => !r.hasClass ? `
                  <tr style="background:#fff1f2;color:#881337;border-top:1px solid #fecdd3;">
                    <td style="padding:4px 8px;font-weight:700;">Recesso</td>
                    <td style="padding:4px 8px;font-weight:700;">${r.date}</td>
                    <td colspan="2" style="padding:4px 8px;"><em>${r.calendarNote || r.title}</em></td>
                  </tr>
                ` : `
                  <tr style="border-top:1px solid #e2e8f0;">
                    <td style="padding:4px 8px;font-weight:700;">#${r.lessonInQ}</td>
                    <td style="padding:4px 8px;font-weight:700;color:#1e3a8a;">${r.date}</td>
                    <td style="padding:4px 8px;font-weight:700;">${r.teacher || currentPlan.teacherName}</td>
                    <td style="padding:4px 8px;">${r.title} <strong style="color:#047857;">(${r.ref})</strong></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;
      }).join("")}
    `;
    normalizePdfTables(wrapper, 1034);
    return wrapper;
  }

  if (reportType === "calendario_eventos") {
    const specialSundays = sundaysState.filter(s => s.type === "pibji" || s.type === "holiday" || s.type === "unforeseen" || !s.hasClass);
    const calClone = document.getElementById("printCalendarSection").cloneNode(true);
    calClone.style.display = "block";

    wrapper.innerHTML = `
      ${headerBannerHtml}
      <div style="margin-bottom:14px;">
        <h3 style="font-size:0.96rem;color:#1e3a8a;margin-bottom:8px;">Datas Especiais, Eventos Internos PIBJI & Feriados 2027</h3>
        <table style="width:100%;border-collapse:collapse;font-size:0.75rem;border:1px solid #cbd5e1;">
          <thead>
            <tr style="background:#f1f5f9;text-align:left;color:#475569;">
              <th style="padding:5px 8px;width:95px;">Data</th>
              <th style="padding:5px 8px;width:95px;">Trimestre</th>
              <th style="padding:5px 8px;">Evento / Feriado</th>
              <th style="padding:5px 8px;width:140px;">Status EBD</th>
            </tr>
          </thead>
          <tbody>
            ${specialSundays.map(s => `
              <tr style="border-top:1px solid #e2e8f0;background:${!s.hasClass ? "#fff1f2" : "#ffffff"};">
                <td style="padding:4px 8px;font-weight:700;color:#1e3a8a;">${s.date}</td>
                <td style="padding:4px 8px;">${s.q + 1}º Trimestre</td>
                <td style="padding:4px 8px;font-weight:600;">${s.note || "Recesso EBD"}</td>
                <td style="padding:4px 8px;font-weight:700;color:${s.hasClass ? "#047857" : "#be123c"};">${s.hasClass ? "✅ Com Aula EBD" : "🚫 Sem Aula EBD"}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
    const calContainer = document.createElement("div");
    calContainer.style.pageBreakBefore = "always";
    calContainer.appendChild(calClone);
    wrapper.appendChild(calContainer);
    normalizePdfTables(wrapper, 1034);
    return wrapper;
  }

  if (reportType === "guia_devocional") {
    const gapTitles = (currentPlan.selectedGapIds || []).map(id => {
      const g = FORGOTTEN_TOPICS.find(item => item.id === id);
      return g ? `${g.title} (${g.tag})` : id;
    });

    wrapper.innerHTML = `
      ${headerBannerHtml}
      <h3 style="font-size:1rem;color:#1e3a8a;margin-bottom:10px;">Guia Pedagógico, Práticas Devocionais & Eixos Temáticos</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;font-size:0.82rem;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
          <strong style="color:#1e3a8a;display:block;margin-bottom:4px;">Escopo & Estrutura</strong>
          <div>• <strong>Horizonte:</strong> ${currentPlan.scopeDescription}</div>
          <div>• <strong>Aulas Confirmadas:</strong> ${currentPlan.totalActiveLessons} domingo(s)</div>
          <div>• <strong>Organização:</strong> ${currentPlan.division || "trimestral"} | <strong>Profundidade:</strong> ${currentPlan.depth || "equilibrado"}</div>
          ${currentPlan.continuingBook ? `<div>• <strong>Continuidade 2026:</strong> ${currentPlan.continuingBook}</div>` : ""}
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
          <strong style="color:#047857;display:block;margin-bottom:4px;">Práticas Devocionais Adotadas</strong>
          ${(currentPlan.practices && currentPlan.practices.length)
            ? currentPlan.practices.map(p => `<div>✓ ${p}</div>`).join("")
            : "<div>✓ Leitura bíblica e oração em classe</div>"}
        </div>
      </div>

      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;margin-bottom:14px;font-size:0.82rem;">
        <strong style="color:#1e3a8a;display:block;margin-bottom:6px;">Eixos Temáticos por Trimestre</strong>
        ${(currentPlan.quarterNames || []).map((qn, idx) => `<div><strong>${idx + 1}º Trimestre:</strong> ${qn}</div>`).join("")}
      </div>

      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;margin-bottom:14px;font-size:0.82rem;">
        <strong style="color:#b45309;display:block;margin-bottom:6px;">Temas Reforçados do Radar Pedagógico</strong>
        ${gapTitles.length ? gapTitles.map(t => `<div>• ${t}</div>`).join("") : "<div>Nenhum tema adicional selecionado no radar.</div>"}
      </div>

      ${currentPlan.notes ? `
        <div style="border:1px solid #93c5fd;border-radius:8px;padding:10px;background:#eff6ff;font-size:0.82rem;">
          <strong style="color:#1e3a8a;display:block;margin-bottom:4px;">Observações & Pedidos da Classe</strong>
          <div>${currentPlan.notes}</div>
        </div>
      ` : ""}
    `;
    normalizePdfTables(wrapper, 1034);
    return wrapper;
  }

  // Grade completa: montar uma versão editorial própria para PDF.
  // Não clonar a tabela responsiva da tela: seus wrappers/estilos de rolagem
  // causavam deslocamento horizontal e corte da primeira coluna na captura.
  const escapePdfText = (value) => String(value ?? "—").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

  wrapper.style.width = "1062px"; // 281 mm úteis em A4 paisagem (297 mm - 2 x 8 mm)
  wrapper.style.maxWidth = "1062px";
  wrapper.style.minWidth = "1062px";
  wrapper.style.padding = "0";
  wrapper.style.margin = "0";
  wrapper.style.boxSizing = "border-box";
  wrapper.style.position = "relative";
  wrapper.style.left = "0";
  wrapper.style.top = "0";
  wrapper.style.overflow = "visible";

  const header = document.createElement("div");
  header.style.cssText = "width:100%;box-sizing:border-box;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 12px;margin:0 0 12px;background:#eff6ff;border:1px solid #93c5fd;border-radius:7px;color:#0f172a;font-size:12px;";
  header.innerHTML = `<div><strong style="display:block;color:#1e3a8a;font-size:15px;">Planejamento Curricular EBD 2027 • PIBJI</strong><span style="color:#475569;">Primeira Igreja Batista em Jardim das Imbuias</span></div><div style="text-align:right;"><strong>Sala / Classe:</strong> ${escapePdfText(currentPlan.className)}<br><strong>Professores:</strong> ${escapePdfText(getAllRoomTeachersNames(currentPlan).join(" • "))}</div>`;
  wrapper.appendChild(header);

  const quarterRanges = ["Jan – Mar 2027", "Abr – Jun 2027", "Jul – Set 2027", "Out – Dez 2027"];
  const columnWidths = ["6%", "12%", "13%", "25%", "14%", "30%"];
  const quarters = [...new Set((currentPlan.lessons || []).map((lesson) => lesson.q))].sort((a, b) => a - b);

  quarters.forEach((qIdx) => {
    const rows = currentPlan.lessons.filter((lesson) => lesson.q === qIdx);
    if (!rows.length) return;
    const activeCount = rows.filter((lesson) => lesson.hasClass).length;
    const section = document.createElement("section");
    section.style.cssText = "width:100%;max-width:100%;box-sizing:border-box;margin:0 0 12px;padding:0;overflow:visible;break-inside:auto;page-break-inside:auto;";

    const sectionTitle = document.createElement("div");
    sectionTitle.style.cssText = "width:100%;box-sizing:border-box;background:#214bb8;color:#fff;padding:8px 11px;border-radius:5px 5px 0 0;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12px;font-weight:700;";
    sectionTitle.innerHTML = `<span>${qIdx + 1}º Trimestre (${quarterRanges[qIdx] || "2027"}) — ${escapePdfText((currentPlan.quarterNames || [])[qIdx] || "")}</span><span style="white-space:nowrap;">${activeCount} Aulas Confirmadas</span>`;
    section.appendChild(sectionTitle);

    const table = document.createElement("table");
    table.style.cssText = "display:table;width:100%;max-width:100%;min-width:0;table-layout:fixed;border-collapse:collapse;margin:0;box-sizing:border-box;font-family:Arial,sans-serif;font-size:9px;color:#1f2937;";
    const colgroup = document.createElement("colgroup");
    columnWidths.forEach((width) => {
      const col = document.createElement("col");
      col.style.width = width;
      colgroup.appendChild(col);
    });
    table.appendChild(colgroup);

    const thead = document.createElement("thead");
    thead.style.display = "table-header-group";
    const headerRow = document.createElement("tr");
    ["LIÇÃO", "DOMINGO / EVENTO", "PROFESSOR", "TEMA & CONTEÚDO TEÓRICO", "TEXTO BÍBLICO", "FOCO DEVOCIONAL & VIVÊNCIA"].forEach((label) => {
      const th = document.createElement("th");
      th.textContent = label;
      th.style.cssText = "padding:6px 5px;background:#eef2f7;color:#475569;text-align:left;font-size:8px;line-height:1.25;border:1px solid #d8e0e8;white-space:normal;overflow-wrap:anywhere;vertical-align:middle;";
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    rows.forEach((lesson) => {
      const tr = document.createElement("tr");
      tr.style.cssText = "break-inside:avoid;page-break-inside:avoid;";
      const values = lesson.hasClass
        ? [`#${lesson.lessonInQ ?? "—"}`, lesson.date, lesson.teacher || currentPlan.teacherName || "—", lesson.title, lesson.ref, lesson.devotional]
        : ["Recesso", lesson.date, "—", lesson.calendarNote || lesson.title || "Sem aula regular de EBD", "—", "—"];
      values.forEach((value, index) => {
        const td = document.createElement("td");
        td.textContent = String(value ?? "—");
        td.style.cssText = "padding:6px 5px;border:1px solid #e2e8f0;vertical-align:top;line-height:1.3;white-space:normal;overflow-wrap:anywhere;word-break:normal;box-sizing:border-box;";
        if (index === 0 || index === 1) td.style.fontWeight = "700";
        if (!lesson.hasClass) {
          td.style.background = "#fff7f7";
          td.style.color = "#881337";
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    section.appendChild(table);
    wrapper.appendChild(section);
  });

  const calSource = document.getElementById("printCalendarSection");
  if (calSource) {
    const calClone = calSource.cloneNode(true);
    calClone.style.display = "block";
    calClone.style.width = "100%";
    calClone.style.maxWidth = "100%";
    calClone.style.boxSizing = "border-box";
    calClone.style.marginTop = "0";
    calClone.style.pageBreakBefore = "always";
    calClone.style.breakBefore = "page";
    wrapper.appendChild(calClone);
  }
  return wrapper;
}

function isPdfPageBlank(pdfDoc, pageNumber = 1) {
  if (!pdfDoc || !pdfDoc.internal || !Array.isArray(pdfDoc.internal.pages)) {
    return false;
  }
  const pageChunks = pdfDoc.internal.pages[pageNumber];
  if (!pageChunks) {
    return true;
  }
  const rawStream = Array.isArray(pageChunks) ? pageChunks.join("\n") : String(pageChunks || "");
  const cleaned = rawStream.trim();
  if (!cleaned) {
    return true;
  }

  // Verifica se há desenho de imagem (XObject), texto ou traçado/preenchimento visível
  const hasImageDraw = /\/\S+\s+Do\b/.test(cleaned);
  const hasTextOperator = /\b(?:Tj|TJ|'|")\b/.test(cleaned);
  const hasPathDraw = /\b(?:re|m)\b[\s\S]{0,120}\b(?:S|s|B|b|f|F|f\*|B\*)\b/.test(cleaned);

  return !hasImageDraw && !hasTextOperator && !hasPathDraw;
}

function removeLeadingBlankPdfPages(pdfDoc) {
  if (!pdfDoc || !pdfDoc.internal || typeof pdfDoc.internal.getNumberOfPages !== "function" || typeof pdfDoc.deletePage !== "function") {
    return;
  }
  let safetyCounter = 0;
  while (pdfDoc.internal.getNumberOfPages() > 1 && isPdfPageBlank(pdfDoc, 1) && safetyCounter < 20) {
    pdfDoc.deletePage(1);
    safetyCounter += 1;
  }
}


async function generateReportPdf(reportType = "grade_completa") {
  closeModal("reportsModal");

  if (!currentPlan && reportType !== "consolidado_geral") {
    generateCurriculumPlan(true);
  }
  if (!currentPlan && reportType !== "consolidado_geral") {
    showToast("Gere uma grade curricular antes de exportar o PDF.");
    return;
  }

  if (currentPlan) {
    reapplyRotationIfNeeded();
    updatePrintHeaderInfo();
  }
  render12MonthCalendar();

  // Para grade_completa, usa o mesmo layout da grade impresso pelo botão Gerar PDF + calendário na próxima página
  if (reportType === "grade_completa") {
    const allBlocks = Array.from(document.querySelectorAll("#lessonsContainer .quarter-block"));
    const hiddenBlocks = [];
    allBlocks.forEach((blk) => {
      if (blk.style.display === "none") {
        hiddenBlocks.push({ el: blk, prevDisplay: blk.style.display });
        blk.style.display = "";
      }
    });

    document.body.classList.add("printing-center-grade-calendar");
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove("printing-center-grade-calendar");
      hiddenBlocks.forEach(({ el, prevDisplay }) => {
        el.style.display = prevDisplay;
      });
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1200);
    return;
  }

  const reportHost = document.createElement("div");
  reportHost.id = "printCenterReportHost";
  reportHost.className = "print-center-report-host";

  const exportWrapper = buildReportContainerElement(reportType);
  if (exportWrapper) {
    reportHost.appendChild(exportWrapper);
  }

  document.body.appendChild(reportHost);
  document.body.classList.add("printing-center-report");

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.body.classList.remove("printing-center-report");
    const host = document.getElementById("printCenterReportHost");
    if (host && host.parentNode) {
      host.parentNode.removeChild(host);
    }
    window.removeEventListener("afterprint", cleanup);
  };

  window.addEventListener("afterprint", cleanup);
  window.print();
  setTimeout(cleanup, 1200);
}

async function generateAndOpenCurriculumPdf() {
  return generateReportPdf("grade_completa");
}


// =========================================================
// NAVEGAÇÃO ENTRE SUBTELAS DA ETAPA 2 (TITULAR <-> DEMAIS PROFESSORES)
// =========================================================
function showStep2Subscreen(sub) {
  const mainScreen = document.getElementById("step2MainScreen");
  const coScreen = document.getElementById("step2CoTeachersScreen");
  if (!mainScreen || !coScreen) return;

  if (sub === "coteachers") {
    const nameInput = document.getElementById("teacherName");
    const mainName = nameInput ? nameInput.value.trim() : "";
    if (!mainName) {
      if (nameInput) nameInput.focus();
      showToast("Informe primeiro o seu nome (Professor(a) Titular) antes de cadastrar os demais.");
      return;
    }
    const classSel = document.getElementById("className");
    const classLabel = classSel ? classSel.value : "Adultos";
    const classTitleEl = document.getElementById("coTeachersClassTitle");
    if (classTitleEl) classTitleEl.textContent = classLabel;
    const mainLabelEl = document.getElementById("coTeachersMainTeacherLabel");
    if (mainLabelEl) mainLabelEl.textContent = mainName;

    mainScreen.style.display = "none";
    coScreen.style.display = "block";
    renderCoTeachersList();
    scrollToStepBoxTop(document.getElementById("step-2"));
    const coInput = document.getElementById("coTeacherNameInput");
    if (coInput && !isMobileDevice()) {
      setTimeout(() => coInput.focus(), 100);
    }
  } else {
    coScreen.style.display = "none";
    mainScreen.style.display = "block";
    renderCoTeachersList();
    scrollToStepBoxTop(document.getElementById("step-2"));
  }
}


// =========================================================
// ETAPA 7: GRADE MANUAL (TRIMESTRE/BIMESTRE/QUADRIMESTRE) VS GRADE AUTOMÁTICA
// =========================================================
function initStep7ModeControls() {
  const manualPanel = document.getElementById("manualGradeModePanel");
  const autoPanel = document.getElementById("autoGradeModePanel");
  if (!manualPanel || !autoPanel) return;

  const syncModeUI = () => {
    const selectedMode = document.querySelector("input[name='gradeBuildMode']:checked")?.value || "manual";
    gradeBuildMode = selectedMode;
    if (selectedMode === "manual") {
      manualPanel.style.display = "block";
      autoPanel.style.display = "none";
      renderManualModeDates();
    } else {
      manualPanel.style.display = "none";
      autoPanel.style.display = "block";
      updateGlobalCounters();
    }
  };

  document.querySelectorAll("input[name='gradeBuildMode']").forEach(r => {
    r.addEventListener("change", syncModeUI);
  });
  document.querySelectorAll("[data-radio-group='gradeBuildMode'] .option-card").forEach(card => {
    card.addEventListener("click", () => setTimeout(syncModeUI, 10));
  });

  const syncDivisionUI = () => {
    manualYearDivision = document.querySelector("input[name='manualYearDivision']:checked")?.value || "trimestre";
    renderManualModeDates();
  };

  document.querySelectorAll("input[name='manualYearDivision']").forEach(r => {
    r.addEventListener("change", syncDivisionUI);
  });
  document.querySelectorAll("[data-radio-group='manualYearDivision'] .option-card").forEach(card => {
    card.addEventListener("click", () => setTimeout(syncDivisionUI, 10));
  });

  syncModeUI();
}

function getManualDivisionGroupInfo(monthIdx, divisionType) {
  if (divisionType === "bimestre") {
    const bIdx = Math.floor(monthIdx / 2);
    const names = [
      "1º Bimestre (Jan – Fev 2027)",
      "2º Bimestre (Mar – Abr 2027)",
      "3º Bimestre (Mai – Jun 2027)",
      "4º Bimestre (Jul – Ago 2027)",
      "5º Bimestre (Set – Out 2027)",
      "6º Bimestre (Nov – Dez 2027)"
    ];
    return { index: bIdx, label: names[bIdx] || "Bimestre" };
  }
  if (divisionType === "quadrimestre") {
    const qdIdx = Math.floor(monthIdx / 4);
    const names = [
      "1º Quadrimestre (Jan – Abr 2027)",
      "2º Quadrimestre (Mai – Ago 2027)",
      "3º Quadrimestre (Set – Dez 2027)"
    ];
    return { index: qdIdx, label: names[qdIdx] || "Quadrimestre" };
  }
  if (divisionType === "semestre") {
    const sIdx = Math.floor(monthIdx / 6);
    const names = [
      "1º Semestre (Jan – Jun 2027)",
      "2º Semestre (Jul – Dez 2027)"
    ];
    return { index: sIdx, label: names[sIdx] || "Semestre" };
  }
  const tIdx = Math.floor(monthIdx / 3);
  const names = [
    "1º Trimestre (Jan – Mar 2027)",
    "2º Trimestre (Abr – Jun 2027)",
    "3º Trimestre (Jul – Set 2027)",
    "4º Trimestre (Out – Dez 2027)"
  ];
  return { index: tIdx, label: names[tIdx] || "Trimestre" };
}

function getManualRoomTeachersList() {
  const mainName = (document.getElementById("teacherName")?.value || "").trim() || (currentPlan && currentPlan.teacherName) || "Professor(a) Titular";
  const mainRole = document.getElementById("teacherRole")?.value || (currentPlan && currentPlan.teacherRole) || "Responsável";
  const list = [{ name: mainName, role: mainRole }];
  (coTeachers || []).forEach(ct => {
    if (ct && ct.name && !list.some(item => item.name === ct.name)) {
      list.push({ name: ct.name, role: ct.role || "Equipe" });
    }
  });
  return list;
}

function updateManualLessonEntry(sundayNum, field, value) {
  if (!manualLessonsData[sundayNum]) {
    manualLessonsData[sundayNum] = { title: "", ref: "", devotional: "", teacher: "" };
  }
  manualLessonsData[sundayNum][field] = value;
  hasUnsavedEdits = true;
  updateManualDatesSummaryBox();
}

function handleManualLessonTeacherSelect(sundayNum, selectEl) {
  if (!manualLessonsData[sundayNum]) {
    manualLessonsData[sundayNum] = { title: "", ref: "", devotional: "", teacher: "" };
  }
  let chosen = selectEl.value;
  if (chosen === "__custom__") {
    const customName = window.prompt("Digite o nome do(a) professor(a) que ministrará esta aula:", manualLessonsData[sundayNum].teacher || "");
    if (!customName || !customName.trim()) {
      renderManualModeDates();
      return;
    }
    chosen = customName.trim();
  }
  manualLessonsData[sundayNum].teacher = chosen;
  hasUnsavedEdits = true;
  renderManualModeDates();
  showToast(`Aula atribuída a ${chosen}.`);
}

function handleManualLessonTopicSelect(sundayNum, selectEl) {
  if (!manualLessonsData[sundayNum]) {
    manualLessonsData[sundayNum] = { title: "", ref: "", devotional: "", teacher: "" };
  }

  const chosen = selectEl.value;
  if (!chosen) return;

  if (chosen === "__custom__") {
    const currentTitle = manualLessonsData[sundayNum].title || "";
    const customTitle = window.prompt("Digite o tema e conteúdo teórico desta aula:", currentTitle);
    if (customTitle === null) {
      renderManualModeDates();
      return;
    }
    manualLessonsData[sundayNum].title = customTitle.trim();
    hasUnsavedEdits = true;
    renderManualModeDates();
    showToast("Tema da aula atualizado.");
    return;
  }

  const topic = customTeacherTopics.find(t => String(t.id) === String(chosen));
  if (!topic) return;
  manualLessonsData[sundayNum].title = topic.title;
  manualLessonsData[sundayNum].ref = topic.ref || manualLessonsData[sundayNum].ref || "";
  manualLessonsData[sundayNum].devotional = topic.devotional || "";
  hasUnsavedEdits = true;
  renderManualModeDates();
  showToast(`Tema "${topic.title}" aplicado à data selecionada!`);
}

function applyRegisteredTopicToManualDate(sundayNum, topicId) {
  handleManualLessonTopicSelect(sundayNum, { value: topicId });
}

function openManualDatesModal() {
  renderManualModeDates();
  openModal("manualDatesModal");
}

function updateManualAssociationStats() {
  const scoped = getScopedSundays();
  const availableSundays = scoped.filter(s => s.hasClass);
  const assignedCount = availableSundays.filter(s => {
    const entry = manualLessonsData[s.num];
    const hasCustom = customTeacherTopics.some(ct => ct.sundayNum === s.num);
    return (entry && ((entry.title && entry.title.trim()) || (entry.ref && entry.ref.trim()))) || hasCustom;
  }).length;

  const total = availableSundays.length;
  const pending = Math.max(0, total - assignedCount);
  const percent = total ? Math.round((assignedCount / total) * 100) : 0;

  const totalEl = document.getElementById("associationTotalDates");
  const assignedEl = document.getElementById("associationAssignedCount");
  const pendingEl = document.getElementById("associationPendingCount");
  const progressEl = document.getElementById("associationProgressPercent");

  if (totalEl) totalEl.textContent = String(total);
  if (assignedEl) assignedEl.textContent = String(assignedCount);
  if (pendingEl) pendingEl.textContent = String(pending);
  if (progressEl) progressEl.textContent = `${percent}%`;
}

function updateManualDatesSummaryBox() {
  // Mantém os indicadores da Associação Livre sincronizados com a grade atual.
  updateManualAssociationStats();
  const summaryBox = document.getElementById("manualDatesSummaryBox");
  const modalSummary = document.getElementById("manualModalPeriodSummary");
  const scoped = getScopedSundays();
  const availableSundays = scoped.filter(s => s.hasClass);
  const filledCount = availableSundays.filter(s => {
    const entry = manualLessonsData[s.num];
    const hasCustom = customTeacherTopics.some(ct => ct.sundayNum === s.num);
    return (entry && ((entry.title && entry.title.trim()) || (entry.ref && entry.ref.trim()))) || hasCustom;
  }).length;

  const divLabels = {
    trimestre: "Por Trimestre (4 ciclos)",
    bimestre: "Por Bimestre (6 ciclos)",
    quadrimestre: "Por Quadrimestre (3 ciclos)",
    semestre: "Por Semestre (2 ciclos)"
  };

  if (modalSummary) {
    modalSummary.textContent = `${divLabels[manualYearDivision] || "Bimestre"} • ${filledCount} de ${availableSundays.length} aula(s) preenchida(s)`;
  }

  if (summaryBox) {
    summaryBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <span>📋 <strong>Divisão escolhida:</strong> ${divLabels[manualYearDivision] || "Bimestre"} • <strong>${filledCount}</strong> de <strong>${availableSundays.length}</strong> data(s) já preenchida(s).</span>
        <span style="color:#1d4ed8;font-weight:700;">Use o botão acima para abrir a janela exclusiva de definição da grade.</span>
      </div>
    `;
  }
}

function renderManualModeDates() {
  const containers = document.querySelectorAll("#manualDatesPanelContainer, #manualDatesModalContainer");
  const badgeEl = document.getElementById("manualAvailableDatesBadge");
  if (!containers.length) return;

  const scoped = getScopedSundays();
  const availableSundays = scoped.filter(s => s.hasClass);

  if (badgeEl) {
    badgeEl.textContent = `${availableSundays.length} data(s) disponível(is)`;
  }

  updateManualDatesSummaryBox();

  if (!scoped.length) {
    const emptyState = `<div style="padding:18px;background:#fff1f2;border:1px solid #fecdd3;border-radius:10px;color:#be123c;font-size:0.86rem;">Nenhum domingo encontrado no período selecionado. Verifique as datas na Etapa 4 (Convenção & Eventos).</div>`;
    containers.forEach(container => { container.innerHTML = emptyState; });
    return;
  }

  const roomTeachers = getManualRoomTeachersList();
  const mainRole = document.getElementById("teacherRole")?.value || (currentPlan && currentPlan.teacherRole) || "Revezamento Semanal (1x1 — Alterna cada domingo)";
  const hasRegisteredTopics = Array.isArray(customTeacherTopics) && customTeacherTopics.length > 0;

  const groupsMap = new Map();
  const continuePrevious = Boolean(document.getElementById("continuePreviousYearStudies")?.checked);
  const continuingBook = (document.getElementById("continuingBook")?.value || "").trim();
  const continuingCount = continuePrevious
    ? Math.max(0, parseInt(document.getElementById("continuingLessons")?.value, 10) || 0)
    : 0;
  let reservedMarked = 0;
  let seqCounter = 0;

  scoped.forEach(sun => {
    const grp = getManualDivisionGroupInfo(sun.month, manualYearDivision);
    if (!groupsMap.has(grp.index)) {
      groupsMap.set(grp.index, { label: grp.label, items: [] });
    }
    if (sun.hasClass) {
      seqCounter++;
      const isContinuing = reservedMarked < continuingCount;
      if (isContinuing) reservedMarked++;
      groupsMap.get(grp.index).items.push({ sun, seq: seqCounter, isContinuing });
    } else {
      groupsMap.get(grp.index).items.push({ sun, seq: null });
    }
  });

  let html = "";
  groupsMap.forEach(group => {
    let lessonInGroup = 0;
    const activeInGroup = group.items.filter(it => it.sun.hasClass).length;

    const rowsHtml = group.items.map(({ sun, seq, isContinuing }) => {
      let badgeHtml = "";
      if (sun.note) {
        const cls = !sun.hasClass ? "recess" : (sun.type === "pibji" ? "pibji" : "holiday");
        badgeHtml = `<div class="event-badge ${cls}">${sun.note}</div>`;
      }

      if (!sun.hasClass) {
        return `
          <tr class="row-no-class" data-association-status="no-class">
            <td><strong>Recesso</strong><br><small>Sem Aula</small></td>
            <td>
              <span class="date-pill" style="background:#fee2e2;color:#be123c">${sun.date}</span>${badgeHtml ? `<br>${badgeHtml}` : ""}
            </td>
            <td colspan="3"><em>${sun.note || "Domingo sem aula regular da EBD"}</em></td>
          </tr>
        `;
      }

      lessonInGroup++;
      const savedEntry = manualLessonsData[sun.num] || { title: "", ref: "", devotional: "", teacher: "" };
      const defaultAssigned = assignLessonTeacher(roomTeachers, mainRole, seq - 1, sun.q, sun.month);
      const assignedName = (savedEntry.teacher && savedEntry.teacher.trim()) ? savedEntry.teacher.trim() : defaultAssigned;

      const teachersForSelect = [...roomTeachers];
      if (!teachersForSelect.some(rt => rt.name === assignedName)) {
        teachersForSelect.push({ name: assignedName, role: "Convidado(a)" });
      }

      const teacherOptionsHtml = teachersForSelect.map(rt =>
        `<option value="${rt.name.replace(/"/g, "&quot;")}" ${rt.name === assignedName ? "selected" : ""}>👤 ${rt.name}</option>`
      ).join("") + `<option value="__custom__">✏️ Digitar outro nome...</option>`;

      const selectedTopic = customTeacherTopics.find(ct => ct.title === savedEntry.title);
      const topicOptionsHtml = customTeacherTopics.map(ct =>
        `<option value="${ct.id}" ${selectedTopic && String(selectedTopic.id) === String(ct.id) ? "selected" : ""}>📚 ${escapeHtml(ct.title)}</option>`
      ).join("");
      const currentCustomOption = savedEntry.title && !selectedTopic
        ? `<option value="__current__" selected>${escapeHtml(savedEntry.title)}</option>`
        : "";
      const topicSelectHtml = `<select class="lesson-teacher-select lesson-topic-select" title="Selecione o tema e conteúdo teórico desta aula" onchange="handleManualLessonTopicSelect(${sun.num}, this)">
        <option value="" ${!savedEntry.title ? "selected" : ""}>📚 Selecionar tema e conteúdo...</option>
        ${currentCustomOption}
        ${topicOptionsHtml}
        <option value="__custom__">✏️ Digitar outro tema...</option>
      </select>`;
      const refDisplay = savedEntry.ref || "";
      const devDisplay = savedEntry.devotional || "";
      const reservedRowClass = "";
      const isAssigned = Boolean((savedEntry.title && savedEntry.title.trim()) || (savedEntry.ref && savedEntry.ref.trim()) || customTeacherTopics.some(ct => ct.sundayNum === sun.num));

      return `
        <tr class="${reservedRowClass}" data-association-status="${isAssigned ? "assigned" : "pending"}">
          <td><strong>#${lessonInGroup}</strong><br><small style="color:#64748b">Aula ${seq}</small></td>
          <td>
            <span class="date-pill">${sun.date}</span>${badgeHtml ? `<br>${badgeHtml}` : ""}
          </td>
          <td>
            <select class="lesson-teacher-select" title="Selecione o(a) professor(a) que dará esta aula" onchange="handleManualLessonTeacherSelect(${sun.num}, this)">
              ${teacherOptionsHtml}
            </select>
          </td>
          <td>
            ${topicSelectHtml}
          </td>
          <td>
            <div class="editable-cell" contenteditable="true" data-placeholder="Ex.: Gn 1.1-31" onblur="updateManualLessonEntry(${sun.num}, 'ref', this.innerText)"><strong>${refDisplay}</strong></div>
          </td>
        </tr>
      `;
    }).join("");

    html += `
      <div class="quarter-block" style="margin-bottom:18px;">
        <div class="quarter-block-header">
          <h3>${group.label}</h3>
          <span>${activeInGroup} Aulas Confirmadas</span>
        </div>
        <div class="table-responsive">
          <table class="lessons-table">
            <thead>
              <tr>
                <th style="width:72px">Lição</th>
                <th style="width:175px">Domingo / Evento</th>
                <th style="width:135px">Professor</th>
                <th>Tema & Conteúdo Teórico (Editável)</th>
                <th style="width:135px">Texto Bíblico</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  });

  containers.forEach(container => { container.innerHTML = html; });
  bindManualAssociationFilters();
  filterManualAssociations();
}

// Filtra as linhas da Associação Livre pelo conteúdo efetivamente selecionado/editado.
// Não usa row.textContent diretamente porque ele inclui todas as opções dos <select>,
// inclusive professores e temas que não foram escolhidos.
function filterManualAssociations() {
  const searchEl = document.getElementById("associationSearch");
  const statusEl = document.getElementById("associationStatusFilter");
  const query = normalizeAssociationSearch(searchEl?.value || "");
  const status = statusEl?.value || "all";

  // O painel e o modal exibem a mesma grade; filtre cada cópia sem depender
  // de qual delas está aberta.
  ["manualDatesPanelContainer", "manualDatesModalContainer"].forEach(id => {
    const container = document.getElementById(id);
    if (!container) return;

    container.querySelectorAll(".quarter-block").forEach(block => {
      let visibleRows = 0;
      block.querySelectorAll("tbody tr").forEach(row => {
        const rowStatus = row.dataset.associationStatus || "pending";
        const statusMatches = status === "all" || rowStatus === status;
        const parts = [];
        parts.push(row.querySelector("td:nth-child(1)")?.innerText || "");
        parts.push(row.querySelector("td:nth-child(2)")?.innerText || "");
        row.querySelectorAll("select").forEach(select => {
          const selected = select.options?.[select.selectedIndex];
          parts.push(selected?.textContent || select.value || "");
        });
        row.querySelectorAll("input:not([type=hidden]), textarea, [contenteditable='true']").forEach(el => {
          parts.push("value" in el ? el.value : (el.innerText || el.textContent || ""));
        });
        const searchable = normalizeAssociationSearch(parts.join(" "));
        const show = statusMatches && (!query || searchable.includes(query));
        row.hidden = !show;
        row.style.display = show ? "" : "none";
        if (show) visibleRows++;
      });
      block.hidden = visibleRows === 0;
      block.style.display = visibleRows ? "" : "none";
    });
  });
}

function normalizeAssociationSearch(value) {
  return String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR").trim();
}

// Garante que a busca e o filtro continuem ligados mesmo após re-renderizações
// do painel/modal. Os handlers inline existentes permanecem compatíveis.
function bindManualAssociationFilters() {
  const searchEl = document.getElementById("associationSearch");
  const statusEl = document.getElementById("associationStatusFilter");
  const buttonEl = document.getElementById("associationSearchButton");

  if (buttonEl && !buttonEl.dataset.filterBound) {
    buttonEl.addEventListener("click", filterManualAssociations);
    buttonEl.dataset.filterBound = "true";
  }
  if (searchEl && !searchEl.dataset.filterBound) {
    // Ao apagar todo o texto, remove imediatamente o filtro de busca e
    // restaura as linhas, respeitando o filtro de situação ainda selecionado.
    searchEl.addEventListener("input", () => {
      if (!searchEl.value.trim()) filterManualAssociations();
    });
    searchEl.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        filterManualAssociations();
      }
    });
    searchEl.dataset.filterBound = "true";
  }
  if (statusEl && !statusEl.dataset.filterBound) {
    statusEl.addEventListener("change", filterManualAssociations);
    statusEl.dataset.filterBound = "true";
  }
}

// Disponibiliza a função para os controles e para chamadas de compatibilidade.
window.filterManualAssociations = filterManualAssociations;


// =========================================================
// JANELA MODAL PARA CADASTRAR TEMAS QUE SERÃO ABORDADOS (ETAPA 7)
// =========================================================
function initCustomTopicsModal() {
  const form = document.getElementById("customTopicModalForm");
  const placementSel = document.getElementById("modalTopicPlacement");
  const quarterWrap = document.getElementById("modalTopicQuarterWrap");
  const sundayWrap = document.getElementById("modalTopicSundayWrap");
  const autoInfoWrap = document.getElementById("modalTopicAutoInfoWrap");

  const syncPlacementUI = () => {
    if (!placementSel) return;
    const val = placementSel.value;
    if (quarterWrap) quarterWrap.style.display = val === "quarter" ? "flex" : "none";
    if (sundayWrap) sundayWrap.style.display = val === "sunday" ? "flex" : "none";
    if (autoInfoWrap) autoInfoWrap.style.display = val === "auto_divide" ? "flex" : "none";
  };

  if (placementSel) {
    placementSel.addEventListener("change", syncPlacementUI);
    syncPlacementUI();
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const titleEl = document.getElementById("modalTopicTitle");
      const refEl = document.getElementById("modalTopicRef");
      const devEl = document.getElementById("modalTopicDevotional");
      const qSel = document.getElementById("modalTopicQuarter");
      const sunSel = document.getElementById("modalTopicSunday");

      const title = titleEl.value.trim();
      const ref = refEl.value.trim();
      const devotional = (devEl ? devEl.value.trim() : "") || "Aplicação prática e oração em classe sobre o tema estudado.";
      if (!title) {
        showToast("Preencha o título do tema.");
        return;
      }

      const placement = placementSel ? placementSel.value : "auto_divide";
      let q = parseInt(qSel ? qSel.value : "0", 10);
      let sundayNum = null;

      if (placement === "sunday" && sunSel) {
        sundayNum = parseInt(sunSel.value, 10);
        const sunObj = sundaysState.find(s => s.num === sundayNum);
        if (sunObj) {
          q = sunObj.q;
        }
        if (!manualLessonsData[sundayNum]) {
          manualLessonsData[sundayNum] = { title: "", ref: "", devotional: "" };
        }
        manualLessonsData[sundayNum].title = title;
        manualLessonsData[sundayNum].ref = ref;
        manualLessonsData[sundayNum].devotional = devotional;
      }

      customTeacherTopics.push({
        id: `topic_${Date.now()}`,
        title,
        ref,
        devotional,
        placement,
        q,
        sundayNum
      });

      hasUnsavedEdits = true;
      titleEl.value = "";
      refEl.value = "";
      if (devEl) devEl.value = "";
      updateCustomTopicsUI();
      if (gradeBuildMode === "manual") {
        renderManualModeDates();
      }
      showToast(`Tema "${title}" cadastrado!`);
      if (!isMobileDevice()) {
        titleEl.focus();
      }
    });
  }

  updateCustomTopicsUI();
}

function populateModalTopicSundays() {
  const sunSel = document.getElementById("modalTopicSunday");
  if (!sunSel) return;
  const scoped = getScopedSundays();
  sunSel.innerHTML = scoped.map(s => {
    const statusTag = s.hasClass ? "" : " [Sem Aula/Recesso]";
    const noteTag = s.note ? ` — ${s.note}` : "";
    return `<option value="${s.num}">📅 ${s.date} (${s.q + 1}º Trim.)${noteTag}${statusTag}</option>`;
  }).join("");
}

function openCustomTopicsModal() {
  populateModalTopicSundays();
  const placementSel = document.getElementById("modalTopicPlacement");
  if (placementSel) {
    placementSel.value = gradeBuildMode === "manual" ? "sunday" : "auto_divide";
    placementSel.dispatchEvent(new Event("change"));
  }
  updateCustomTopicsUI();
  openModal("customTopicsModal");
  const titleEl = document.getElementById("modalTopicTitle");
  if (titleEl && !isMobileDevice()) {
    setTimeout(() => titleEl.focus(), 80);
  }
}

function removeCustomTopicById(topicId) {
  const target = customTeacherTopics.find(t => t.id === topicId);
  customTeacherTopics = customTeacherTopics.filter(t => t.id !== topicId);
  hasUnsavedEdits = true;
  updateCustomTopicsUI();
  if (gradeBuildMode === "manual") {
    renderManualModeDates();
  }
  if (target) {
    showToast(`Tema "${target.title}" removido.`);
  }
}

function updateCustomTopicsUI() {
  const badge = document.getElementById("customTopicsCountBadge");
  const inlineBadge = document.getElementById("autoThemesInlineCount");
  const totalEl = document.getElementById("modalCustomTopicsTotal");
  const listEl = document.getElementById("modalCustomTopicsList");
  const previewListEl = document.getElementById("step7ThemesPreviewList");

  if (badge) badge.textContent = String(customTeacherTopics.length);
  if (inlineBadge) inlineBadge.textContent = String(customTeacherTopics.length);
  if (totalEl) totalEl.textContent = String(customTeacherTopics.length);

  const availableCount = getAvailableScopedSundays().length;
  const autoInfoEl = document.getElementById("autoAvailableLessonsInfo");
  if (autoInfoEl) autoInfoEl.textContent = String(availableCount);

  const qNames = ["1º Trimestre (Jan–Mar)", "2º Trimestre (Abr–Jun)", "3º Trimestre (Jul–Set)", "4º Trimestre (Out–Dez)"];

  const renderBadgeCard = (ct) => {
    const sunObj = ct.sundayNum ? sundaysState.find(s => s.num === ct.sundayNum) : null;
    const whereBadge = sunObj
      ? `📅 Data informada: ${sunObj.date}`
      : (ct.placement === "quarter"
          ? `🗓️ ${qNames[ct.q] || "Trimestre"}`
          : `✨ Divisão automática nas ${availableCount} aulas`);

    return `
      <div class="custom-topic-badge">
        <div style="flex:1;min-width:220px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
            <strong style="color:#0f172a;">📖 ${escapeHtml(ct.title)}</strong>
            <span style="background:#dbeafe;color:#1e40af;font-size:0.74rem;font-weight:700;padding:2px 8px;border-radius:999px;">${escapeHtml(ct.ref)}</span>
            <span style="background:#ecfdf5;color:#065f46;font-size:0.74rem;font-weight:700;padding:2px 8px;border-radius:999px;">${escapeHtml(whereBadge)}</span>
          </div>
          <div style="font-size:0.78rem;color:#475569;">${escapeHtml(ct.devotional)}</div>
        </div>
        <div class="custom-topic-actions">
          <button type="button" class="btn-icon-del" title="Remover tema" onclick="removeCustomTopicById('${ct.id}')">✕</button>
        </div>
      </div>
    `;
  };

  if (previewListEl) {
    if (!customTeacherTopics.length) {
      previewListEl.innerHTML = `<div style="padding:14px;text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;font-size:0.83rem;color:#64748b;">Nenhum tema específico cadastrado ainda. Clique em <strong>"+ Cadastrar / Gerenciar Temas"</strong> para adicionar os temas que serão divididos nas aulas disponíveis, ou utilize os eixos trimestrais abaixo.</div>`;
    } else {
      previewListEl.innerHTML = customTeacherTopics.map(renderBadgeCard).join("");
    }
  }

  if (!listEl) return;

  if (!customTeacherTopics.length) {
    listEl.innerHTML = `<div style="padding:18px;text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;font-size:0.84rem;color:#64748b;">Nenhum tema cadastrado ainda. Preencha o formulário acima e clique em <strong>"+ Adicionar Tema à Lista"</strong>.</div>`;
    return;
  }

  listEl.innerHTML = customTeacherTopics.map(renderBadgeCard).join("");
}

// =========================================================
// CADASTRO E EDIÇÃO DE NOMES DAS CLASSES / SALAS (INTEGRADO AO JSON DO PLANEJADOR)
// =========================================================
function loadStoredClasses() {
  try {
    const raw = localStorage.getItem(CLASSES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(c => typeof c === "string" && c.trim());
      }
    }
  } catch (e) {}
  return [...DEFAULT_EBD_CLASSES];
}

function syncClassesIntoPlanAndStorage(list) {
  availableClasses = list;
  try {
    safeLocalStorageSet(CLASSES_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {}

  if (currentPlan) {
    currentPlan.availableClasses = [...list];
  }

  try {
    const savedList = getSavedTeachers();
    if (Array.isArray(savedList) && savedList.length > 0) {
      savedList.forEach(item => {
        item.availableClasses = [...list];
      });
      safeLocalStorageSet(STORAGE_KEY, JSON.stringify(savedList));
    }
  } catch (e) {}
}

function saveStoredClasses(list) {
  syncClassesIntoPlanAndStorage(list);
}

function renderClassSelectOptions(selectedValue) {
  const selectEl = document.getElementById("className");
  if (!selectEl) return;
  const prevVal = selectedValue || selectEl.value || availableClasses[0] || "Adultos";
  selectEl.innerHTML = availableClasses.map(cls => {
    const safe = cls.replace(/"/g, "&quot;");
    return `<option value="${safe}">${cls}</option>`;
  }).join("");
  if (availableClasses.includes(prevVal)) {
    selectEl.value = prevVal;
  } else if (availableClasses.length > 0) {
    selectEl.value = availableClasses[0];
  }
}

function ensureClassOptionExists(className) {
  const clean = (className || "").trim();
  if (!clean) return;
  if (!availableClasses.length) {
    availableClasses = loadStoredClasses();
  }
  const exists = availableClasses.some(c => c.toLowerCase() === clean.toLowerCase());
  if (!exists) {
    availableClasses.push(clean);
    saveStoredClasses(availableClasses);
  }
  renderClassSelectOptions(clean);
  renderClassManagerList();
}

function renderClassManagerList() {
  const container = document.getElementById("classManagerList");
  const selectEl = document.getElementById("className");
  if (!container) return;
  const currentSelected = selectEl ? selectEl.value : "";

  container.innerHTML = availableClasses.map((cls, idx) => {
    const isSel = cls === currentSelected;
    return `
      <div class="class-manager-item ${isSel ? "is-selected" : ""}">
        <span class="class-manager-item-name" title="Clique para selecionar esta classe" style="cursor:pointer;" onclick="selectClassFromManager(${idx})">
          ${isSel ? "✅ " : ""}${escapeHtml(cls)}
        </span>
        <div class="class-manager-item-actions">
          <button type="button" class="btn-icon-edit" title="Alterar nome desta classe" onclick="renameClassItem(${idx})">✏️</button>
          ${availableClasses.length > 1 ? `<button type="button" class="btn-icon-del" title="Remover classe da lista" onclick="deleteClassItem(${idx})">✕</button>` : ""}
        </div>
      </div>
    `;
  }).join("");
}

function selectClassFromManager(idx) {
  const cls = availableClasses[idx];
  if (!cls) return;
  const selectEl = document.getElementById("className");
  if (selectEl) {
    selectEl.value = cls;
    hasUnsavedEdits = true;
    syncMainTeacherAndClassIntoPlan();
    updateStep2UpdateBanner();
  }
  renderClassManagerList();
  showToast(`Classe "${cls}" selecionada.`);
}

function addNewClassItem() {
  const input = document.getElementById("newClassNameInput");
  if (!input) return;
  const name = input.value.trim();
  if (!name) {
    input.focus();
    showToast("Digite o nome da nova classe para cadastrar.");
    return;
  }
  const existingIdx = availableClasses.findIndex(c => c.toLowerCase() === name.toLowerCase());
  if (existingIdx >= 0) {
    const existingName = availableClasses[existingIdx];
    renderClassSelectOptions(existingName);
    renderClassManagerList();
    input.value = "";
    showToast(`A classe "${existingName}" já existe e foi selecionada.`);
    return;
  }

  availableClasses.push(name);
  saveStoredClasses(availableClasses);
  renderClassSelectOptions(name);
  renderClassManagerList();
  input.value = "";
  hasUnsavedEdits = true;
  syncMainTeacherAndClassIntoPlan();
  updateStep2UpdateBanner();
  showToast(`Classe "${name}" cadastrada! Será salva junto com o planejador na Etapa 8.`);
}

function renameClassItem(idx) {
  const oldName = availableClasses[idx];
  if (!oldName) return;

  const newRaw = window.prompt(`Alterar o nome da classe "${oldName}" para:`, oldName);
  if (newRaw === null) return;
  const newName = newRaw.trim();
  if (!newName || newName === oldName) return;

  const duplicate = availableClasses.some((c, i) => i !== idx && c.toLowerCase() === newName.toLowerCase());
  if (duplicate) {
    showToast(`Já existe uma classe cadastrada com o nome "${newName}".`);
    return;
  }

  const selectEl = document.getElementById("className");
  const wasSelected = selectEl && selectEl.value === oldName;

  availableClasses[idx] = newName;
  saveStoredClasses(availableClasses);
  renderClassSelectOptions(wasSelected ? newName : (selectEl ? selectEl.value : newName));
  renderClassManagerList();

  if (currentPlan && currentPlan.className === oldName) {
    currentPlan.className = newName;
  }
  const savedList = getSavedTeachers();
  let updatedSaved = false;
  savedList.forEach(item => {
    if (item.className === oldName) {
      item.className = newName;
      updatedSaved = true;
    }
  });
  if (updatedSaved) {
    safeLocalStorageSet(STORAGE_KEY, JSON.stringify(savedList));
  }

  hasUnsavedEdits = true;
  syncMainTeacherAndClassIntoPlan();
  updateSavedTeachersUI();
  updateStep2UpdateBanner();
  showToast(`Classe renomeada para "${newName}"!`);
}

function deleteClassItem(idx) {
  if (availableClasses.length <= 1) {
    showToast("É necessário manter pelo menos uma classe cadastrada.");
    return;
  }
  const target = availableClasses[idx];
  if (!target) return;

  const confirmed = window.confirm(`Deseja remover a classe "${target}" da lista de seleção?`);
  if (!confirmed) return;

  const selectEl = document.getElementById("className");
  const wasSelected = selectEl && selectEl.value === target;

  availableClasses.splice(idx, 1);
  saveStoredClasses(availableClasses);
  const nextSelected = wasSelected ? availableClasses[0] : (selectEl ? selectEl.value : availableClasses[0]);
  renderClassSelectOptions(nextSelected);
  renderClassManagerList();

  if (wasSelected) {
    hasUnsavedEdits = true;
    syncMainTeacherAndClassIntoPlan();
    updateStep2UpdateBanner();
  }
  showToast(`Classe "${target}" removida.`);
}

function resetDefaultClassesList() {
  const confirmed = window.confirm("Deseja restaurar a lista padrão de classes da EBD?");
  if (!confirmed) return;
  const selectEl = document.getElementById("className");
  const currentVal = selectEl ? selectEl.value : "Adultos";
  availableClasses = [...DEFAULT_EBD_CLASSES];
  saveStoredClasses(availableClasses);
  renderClassSelectOptions(availableClasses.includes(currentVal) ? currentVal : availableClasses[0]);
  renderClassManagerList();
  showToast("Lista padrão de classes restaurada!");
}

function openClassManagerModal() {
  renderClassManagerList();
  openModal("classManagerModal");
  const inputNew = document.getElementById("newClassNameInput");
  if (inputNew && !isMobileDevice()) {
    setTimeout(() => inputNew.focus(), 80);
  }
}

function initClassesManager() {
  availableClasses = loadStoredClasses();
  renderClassSelectOptions(availableClasses[0]);
  renderClassManagerList();

  const btnToggle = document.getElementById("btnToggleClassManager");
  const btnAdd = document.getElementById("btnAddClassName");
  const inputNew = document.getElementById("newClassNameInput");
  const btnReset = document.getElementById("btnResetDefaultClasses");
  const classSel = document.getElementById("className");

  if (btnToggle) {
    btnToggle.addEventListener("click", openClassManagerModal);
  }

  if (btnAdd) {
    btnAdd.addEventListener("click", addNewClassItem);
  }

  if (inputNew) {
    inputNew.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addNewClassItem();
      }
    });
  }

  if (btnReset) {
    btnReset.addEventListener("click", resetDefaultClassesList);
  }

  if (classSel) {
    classSel.addEventListener("change", () => {
      renderClassManagerList();
      syncMainTeacherAndClassIntoPlan();
      updateStep2UpdateBanner();
    });
  }
}


function printSelectedQuarterTable() {
  const activeTab = document.querySelector("#quarterTabs .q-tab.active");
  const selectedQ = activeTab ? activeTab.getAttribute("data-q") : "all";
  const allBlocks = Array.from(document.querySelectorAll("#lessonsContainer .quarter-block"));

  if (!allBlocks.length) {
    if (typeof showToast === "function") {
      showToast("Nenhuma tabela de grade disponível para impressão.");
    }
    return;
  }

  let targetBlocks = allBlocks;
  if (selectedQ && selectedQ !== "all") {
    const matched = allBlocks.filter((blk) => String(blk.dataset.quarterIndex) === String(selectedQ));
    if (matched.length > 0) {
      targetBlocks = matched;
    }
  }

  const hiddenBlocks = [];
  allBlocks.forEach((blk) => {
    const shouldShow = targetBlocks.includes(blk);
    if (!shouldShow) {
      hiddenBlocks.push({ el: blk, prevDisplay: blk.style.display });
      blk.style.display = "none";
    }
  });

  const calendarSection = document.getElementById("printCalendarSection");
  const prevCalendarDisplay = calendarSection ? calendarSection.style.display : null;
  if (calendarSection) {
    calendarSection.style.display = "none";
  }

  const restoreAfterPrint = () => {
    hiddenBlocks.forEach(({ el, prevDisplay }) => {
      el.style.display = prevDisplay;
    });
    if (calendarSection && prevCalendarDisplay !== null) {
      calendarSection.style.display = prevCalendarDisplay;
    }
    window.removeEventListener("afterprint", restoreAfterPrint);
  };

  window.addEventListener("afterprint", restoreAfterPrint);
  window.print();
  setTimeout(restoreAfterPrint, 600);
}


function syncQuarterPrintButtonState() {
  const printBtn = document.getElementById("btnPrintSelectedQuarterTable");
  if (!printBtn) return;
  const hasPlanData = typeof hasAnyAppDataOrChanges === "function" ? hasAnyAppDataOrChanges() : Boolean(currentPlan);
  const hasVisibleBlock = Array.from(document.querySelectorAll("#lessonsContainer .quarter-block")).some(
    (blk) => blk.offsetParent !== null || blk.style.display !== "none"
  );
  printBtn.disabled = !(hasPlanData || hasVisibleBlock);
}


function printCalendarOnly() {
  if (typeof render12MonthCalendar === "function") {
    render12MonthCalendar();
  }
  const calendarSection = document.getElementById("printCalendarSection");
  if (!calendarSection) {
    window.print();
    return;
  }
  document.body.classList.add("printing-calendar-only");
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.body.classList.remove("printing-calendar-only");
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.print();
  setTimeout(cleanup, 1200);
}

async function generateSelectedQuarterPdf() {
  if (typeof printSelectedQuarterTable === "function") {
    printSelectedQuarterTable();
  } else {
    window.print();
  }
}

// =========================================================
// INSTALAÇÃO DO APLICATIVO (PWA / ATALHO NA TELA INICIAL)
// =========================================================
let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btnInstall = document.getElementById("btnInstallApp");
  const hintEl = document.getElementById("welcomeInstallHint");
  if (btnInstall) {
    btnInstall.style.display = "inline-flex";
  }
  if (hintEl) {
    hintEl.textContent = "Clique acima para instalar o Planejador EBD 2027 diretamente no seu aparelho.";
  }
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  const btnInstall = document.getElementById("btnInstallApp");
  const hintEl = document.getElementById("welcomeInstallHint");
  if (btnInstall) {
    btnInstall.innerHTML = `<span class="install-btn-icon" aria-hidden="true">✅</span><span>Aplicativo Instalado</span>`;
    btnInstall.disabled = true;
  }
  if (hintEl) {
    hintEl.textContent = "O Planejador Curricular EBD 2027 já está instalado no seu dispositivo.";
  }
  if (typeof showToast === "function") {
    showToast("Aplicativo instalado com sucesso!");
  }
});

function initAppInstallButton() {
  const btnInstall = document.getElementById("btnInstallApp");
  const hintEl = document.getElementById("welcomeInstallHint");
  if (!btnInstall) return;

  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (isStandalone) {
    btnInstall.innerHTML = `<span class="install-btn-icon" aria-hidden="true">✅</span><span>Aplicativo Já Instalado</span>`;
    btnInstall.disabled = true;
    if (hintEl) {
      hintEl.textContent = "Você já está executando o Planejador Curricular EBD 2027 no modo aplicativo.";
    }
    return;
  }

  if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  btnInstall.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choiceResult = await deferredInstallPrompt.userChoice;
      if (choiceResult && choiceResult.outcome === "accepted") {
        deferredInstallPrompt = null;
      }
      return;
    }

    const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
    if (isIos) {
      alert(
        "Para instalar no iPhone ou iPad:\n\n" +
        "1. Toque no ícone de Compartilhar (quadrado com seta para cima) na barra do Safari.\n" +
        "2. Role as opções e toque em 'Adicionar à Tela de Início'.\n" +
        "3. Confirme tocando em 'Adicionar'."
      );
    } else {
      alert(
        "Como instalar o Planejador EBD 2027 como Aplicativo:\n\n" +
        "• No Chrome / Edge (Computador): Clique no ícone de instalação na barra de endereços (ou Menu ⋮ > Salvar e compartilhar > Instalar página como app).\n" +
        "• No Android (Chrome): Toque no menu ⋮ no canto superior direito e selecione 'Adicionar à tela inicial' ou 'Instalar aplicativo'."
      );
    }
  });
}

document.addEventListener("DOMContentLoaded", initAppInstallButton);


const btnDismissSaveConf = document.getElementById("btnDismissSaveConfirmation");
if (btnDismissSaveConf) {
  btnDismissSaveConf.addEventListener("click", () => {
    const b = document.getElementById("step8SaveConfirmationBanner");
    if (b) b.style.display = "none";
  });
}


// A pasta escolhida para importação fica lembrada entre sessões por IndexedDB.
// O navegador só permite reler seus arquivos automaticamente quando a permissão continua concedida.
const IMPORT_DIRECTORY_DB_NAME = "pibji_ebd_file_handles_v1";
const IMPORT_DIRECTORY_STORE_NAME = "directories";
const IMPORT_DIRECTORY_HANDLE_KEY = "ebd_import_directory";

function openImportDirectoryHandleDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("Armazenamento de permissões indisponível neste navegador."));
      return;
    }
    const request = window.indexedDB.open(IMPORT_DIRECTORY_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IMPORT_DIRECTORY_STORE_NAME)) {
        db.createObjectStore(IMPORT_DIRECTORY_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Não foi possível abrir o armazenamento de pastas."));
  });
}

async function persistImportDirectoryHandle(handle) {
  const db = await openImportDirectoryHandleDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IMPORT_DIRECTORY_STORE_NAME, "readwrite");
      tx.objectStore(IMPORT_DIRECTORY_STORE_NAME).put(handle, IMPORT_DIRECTORY_HANDLE_KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Não foi possível lembrar a pasta selecionada."));
      tx.onabort = () => reject(tx.error || new Error("Não foi possível lembrar a pasta selecionada."));
    });
  } finally {
    db.close();
  }
}

async function getPersistedImportDirectoryHandle() {
  const db = await openImportDirectoryHandleDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IMPORT_DIRECTORY_STORE_NAME, "readonly");
      const request = tx.objectStore(IMPORT_DIRECTORY_STORE_NAME).get(IMPORT_DIRECTORY_HANDLE_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Não foi possível recuperar a pasta lembrada."));
    });
  } finally {
    db.close();
  }
}

async function collectCompatibleEbdFilesFromDirectory(dirHandle, parentPath = "") {
  const found = [];
  for await (const entry of dirHandle.values()) {
    const relativePath = [parentPath, entry.name].filter(Boolean).join("/");
    if (entry.kind === "file" && isCompatibleEbdJsonFilename(entry.name)) {
      const fileObj = await entry.getFile();
      found.push({
        name: fileObj.name,
        path: relativePath,
        size: fileObj.size,
        lastModified: fileObj.lastModified,
        file: fileObj,
        handle: entry,
        parentDirHandle: dirHandle
      });
    } else if (entry.kind === "directory") {
      found.push(...await collectCompatibleEbdFilesFromDirectory(entry, relativePath));
    }
  }
  return found;
}

// =========================================================
// JANELA DE IMPORTAÇÃO DE ARQUIVOS COMPATÍVEIS (ebd_*.json)
// =========================================================
let listedDirectoryFiles = [];
let lastDirectoryHandle = null;
let selectedImportDirectoryLabel = "";

function updateSelectedImportDirectoryUI(dirPathLabel) {
  const dirLabel = document.getElementById("importSelectedDirName");
  const dirBox = document.getElementById("importSelectedDirBox");
  if (dirPathLabel) {
    selectedImportDirectoryLabel = dirPathLabel;
  }
  if (dirLabel) {
    dirLabel.textContent = selectedImportDirectoryLabel
      ? `📁 ${selectedImportDirectoryLabel}`
      : "Nenhum diretório selecionado";
  }
  if (dirBox) {
    dirBox.classList.toggle("has-directory", Boolean(selectedImportDirectoryLabel));
  }
}

function openImportPlansModal() {
  renderLocalPlansInImportModal();
  updateSelectedImportDirectoryUI(selectedImportDirectoryLabel);
  openModal("importPlansModal");

  // Sempre atualiza a lista ao abrir a janela usando a última pasta autorizada.
  // O modal aparece imediatamente; a leitura da pasta acontece em seguida.
  refreshRememberedImportDirectoryOnOpen();
}

async function refreshRememberedImportDirectoryOnOpen() {
  const emptyBox = document.getElementById("importEmptyMessageBox");
  const dirSection = document.getElementById("importDirectoryFilesSection");
  let dirHandle = lastDirectoryHandle;

  if (!dirHandle) {
    try {
      dirHandle = await getPersistedImportDirectoryHandle();
    } catch (err) {
      console.warn("Não foi possível recuperar a pasta de importação lembrada:", err);
    }
  }

  if (!dirHandle) {
    if (listedDirectoryFiles.length || getSavedTeachers().length) {
      if (emptyBox) emptyBox.style.display = "none";
      if (dirSection) dirSection.style.display = "block";
      renderDirectoryFilesList(listedDirectoryFiles);
    } else {
      if (dirSection) dirSection.style.display = "none";
      showImportEmptyState("Nenhuma pasta foi selecionada ainda. Selecione uma pasta ou escolha arquivos JSON para listar.");
    }
    return;
  }

  lastDirectoryHandle = dirHandle;
  updateSelectedImportDirectoryUI(dirHandle.name);

  try {
    const permission = await dirHandle.queryPermission({ mode: "read" });
    if (permission !== "granted") {
      listedDirectoryFiles = [];
      if (dirSection) dirSection.style.display = "none";
      showImportEmptyState(`A pasta <strong>"${escapeHtml(dirHandle.name)}"</strong> foi lembrada, mas o navegador precisa de autorização para reler seu conteúdo. Clique em <strong>Selecionar Pasta / Diretório</strong> e autorize o acesso.`);
      return;
    }

    const matchedFiles = await collectCompatibleEbdFilesFromDirectory(dirHandle, dirHandle.name);
    matchedFiles.sort((a, b) => b.lastModified - a.lastModified);
    listedDirectoryFiles = matchedFiles;
    renderImportDirectoryScanResult(matchedFiles, dirHandle.name);
  } catch (err) {
    console.warn("Falha ao atualizar automaticamente a pasta de importação:", err);
    listedDirectoryFiles = [];
    if (dirSection) dirSection.style.display = "none";
    showImportEmptyState(`Não foi possível atualizar a pasta <strong>"${escapeHtml(dirHandle.name)}"</strong>. Selecione a pasta novamente para conceder acesso.`);
  }
}

function showImportEmptyState(messageHtml) {
  const emptyBox = document.getElementById("importEmptyMessageBox");
  const detailEl = document.getElementById("importEmptyMessageDetail");
  if (emptyBox) emptyBox.style.display = "flex";
  if (detailEl) detailEl.innerHTML = messageHtml;
}

function renderImportDirectoryScanResult(files, directoryName) {
  const emptyBox = document.getElementById("importEmptyMessageBox");
  const dirSection = document.getElementById("importDirectoryFilesSection");
  const hasLocalPlans = getSavedTeachers().length > 0;
  if (!files.length && !hasLocalPlans) {
    if (dirSection) dirSection.style.display = "none";
    showImportEmptyState(`Nenhum arquivo compatível (<code>ebd_*.json</code>) foi encontrado em <strong>"${escapeHtml(directoryName)}"</strong>.`);
    return;
  }
  if (emptyBox) emptyBox.style.display = "none";
  if (dirSection) dirSection.style.display = "block";
  renderDirectoryFilesList(files);
}

function renderLocalPlansInImportModal() {
  // As grades salvas no navegador aparecem na mesma grade dos arquivos JSON.
  renderDirectoryFilesList(listedDirectoryFiles);
}

function importFromLocalSavedList(idx) {
  closeModal("importPlansModal");
  loadSavedTeacher(idx);
}

async function selectImportDirectoryAndListFiles() {
  const emptyBox = document.getElementById("importEmptyMessageBox");
  const emptyDetail = document.getElementById("importEmptyMessageDetail");
  const dirSection = document.getElementById("importDirectoryFilesSection");
  const dirLabel = document.getElementById("importSelectedDirName");

  if (typeof window.showDirectoryPicker === "function") {
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: "read" });
      lastDirectoryHandle = dirHandle;
      updateSelectedImportDirectoryUI(dirHandle.name);
      try {
        await persistImportDirectoryHandle(dirHandle);
      } catch (persistError) {
        console.warn("Não foi possível lembrar a pasta selecionada:", persistError);
      }

      const matchedFiles = await collectCompatibleEbdFilesFromDirectory(dirHandle, dirHandle.name);
      matchedFiles.sort((a, b) => b.lastModified - a.lastModified);
      listedDirectoryFiles = matchedFiles;
      renderImportDirectoryScanResult(matchedFiles, dirHandle.name);
      showToast(matchedFiles.length
        ? `${matchedFiles.length} arquivo(s) compatível(is) encontrado(s)!`
        : "Nenhum arquivo ebd_*.json foi encontrado nesta pasta.");
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }

  // Fallback para navegadores sem File System Access API
  const dirFallbackInput = document.getElementById("importDirectoryFallbackInput");
  if (dirFallbackInput) {
    dirFallbackInput.value = "";
    dirFallbackInput.click();
  }
}

function handleDirectoryFallbackFiles(e) {
  const files = Array.from(e.target.files || []);
  const emptyBox = document.getElementById("importEmptyMessageBox");
  const emptyDetail = document.getElementById("importEmptyMessageDetail");
  const dirSection = document.getElementById("importDirectoryFilesSection");
  const dirLabel = document.getElementById("importSelectedDirName");

  let folderName = "Diretório selecionado";
  if (files.length > 0 && files[0].webkitRelativePath) {
    const parts = files[0].webkitRelativePath.split("/");
    if (parts[0]) folderName = parts[0];
  }
  updateSelectedImportDirectoryUI(folderName);

  const matchedFiles = files
    .filter(f => isCompatibleEbdJsonFilename(f.name))
    .map(f => ({
      name: f.name,
      path: f.webkitRelativePath || f.name,
      size: f.size,
      lastModified: f.lastModified,
      file: f
    }))
    .sort((a, b) => b.lastModified - a.lastModified);

  listedDirectoryFiles = matchedFiles;

  if (matchedFiles.length === 0) {
    if (dirSection) dirSection.style.display = "none";
    if (emptyBox) {
      emptyBox.style.display = "flex";
      if (emptyDetail) {
        emptyDetail.innerHTML = `Nenhum arquivo compatível (<code>ebd_*.json</code>) foi encontrado no diretório <strong>"${folderName}"</strong>.`;
      }
    }
    showToast("Não existem nenhum arquivo criado ainda neste diretório.");
  } else {
    if (emptyBox) emptyBox.style.display = "none";
    if (dirSection) dirSection.style.display = "block";
    renderDirectoryFilesList(matchedFiles);
    showToast(`${matchedFiles.length} arquivo(s) compatível(is) encontrado(s)!`);
  }
}

function renderDirectoryFilesList(filesList) {
  const container = document.getElementById("importDirectoryFilesList");
  const countEl = document.getElementById("importDirFilesCount");
  const sectionEl = document.getElementById("importDirectoryFilesSection");
  if (!container) return;

  const files = Array.isArray(filesList) ? filesList : [];
  const localPlans = getSavedTeachers();
  if (countEl) countEl.textContent = String(files.length + localPlans.length);
  if (sectionEl) sectionEl.style.display = (files.length || localPlans.length) ? "block" : "none";

  const fileCards = files.map((item, idx) => {
    const dtStr = item.lastModified ? new Date(item.lastModified).toLocaleString("pt-BR") : "";
    const kbSize = Math.max(1, Math.round((item.size || 0) / 1024));
    const fullAvailablePath = item.path || item.name;
    return `
      <div class="teacher-item" style="border-color:#93c5fd;background:#eff6ff;">
        <label style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;cursor:pointer;">
          <input class="import-item-checkbox import-file-checkbox" type="checkbox" data-import-file-index="${idx}" style="margin-top:4px;width:17px;height:17px;flex:0 0 auto;"/>
          <span style="min-width:0;overflow-wrap:anywhere;">
            <strong>📄 ${escapeHtml(item.name)}</strong>
            <span style="display:block;font-size:0.78rem;color:#334155;overflow-wrap:anywhere;">Caminho: ${escapeHtml(fullAvailablePath)}</span>
            <span style="display:block;font-size:0.78rem;color:#64748b;">Tamanho: ${kbSize} KB${dtStr ? ` • Modificado em: ${dtStr}` : ""}</span>
          </span>
        </label>
        <div style="display:flex;align-items:center;gap:6px;flex:0 0 auto;margin-left:8px;">
          <button type="button" class="btn btn-sm btn-outline" style="color:#be123c;border-color:#fecdd3;background:#fff1f2;padding:6px 10px;" title="Excluir este arquivo da lista/pasta" onclick="event.stopPropagation(); deleteListedDirectoryFile(${idx});">🗑️ Excluir</button>
        </div>
      </div>
    `;
  }).join("");

  const localCards = localPlans.map((plan, idx) => {
    const fileLabel = enforceEbdJsonFilename(plan.importedFilename || buildTeacherBackupFilename(plan));
    const updatedAt = plan.updatedAt || plan.createdAt || "—";
    return `
      <div class="teacher-item" style="border-color:#93c5fd;background:#eff6ff;">
        <label style="display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1;cursor:pointer;">
          <input class="import-item-checkbox import-local-plan-checkbox" type="checkbox" data-local-plan-index="${idx}" style="margin-top:4px;width:17px;height:17px;flex:0 0 auto;"/>
          <span style="min-width:0;overflow-wrap:anywhere;">
            <strong>📄 ${escapeHtml(fileLabel)}</strong>
            <span style="display:block;font-size:0.82rem;color:#1e3a8a;font-weight:600;">${escapeHtml(plan.teacherName || "Professor(a) sem nome")} • ${escapeHtml(plan.className || "Classe não informada")}</span>
            <span style="display:block;font-size:0.78rem;color:#334155;">Origem: Histórico local do aplicativo</span>
            <span style="display:block;font-size:0.78rem;color:#64748b;">${escapeHtml(plan.scopeDescription || "Anual")} • ${Number(plan.totalActiveLessons) || 52} aula(s) • Atualizado em ${escapeHtml(updatedAt)}</span>
          </span>
        </label>
        <div style="display:flex;align-items:center;gap:6px;flex:0 0 auto;margin-left:8px;">
          <button type="button" class="btn btn-sm btn-outline" style="color:#be123c;border-color:#fecdd3;background:#fff1f2;padding:6px 10px;" title="Excluir esta grade salva do histórico local" onclick="event.stopPropagation(); deleteLocalPlanFromImportModal(${idx});">🗑️ Excluir</button>
        </div>
      </div>
    `;
  }).join("");

  container.innerHTML = fileCards + localCards;
  const selectAll = document.getElementById("importSelectAllDirectoryFiles");
  if (selectAll) {
    selectAll.checked = false;
    selectAll.indeterminate = false;
  }
  updateImportSelectedFilesControls();
}

function updateImportSelectedFilesControls() {
  const checkboxes = Array.from(document.querySelectorAll("#importDirectoryFilesList .import-item-checkbox"));
  const selectedCount = checkboxes.filter(box => box.checked).length;
  const button = document.getElementById("btnImportSelectedDirectoryFiles");
  if (button && selectedCount > 0) button.disabled = false;
  const selectAll = document.getElementById("importSelectAllDirectoryFiles");
  if (button) {
    button.disabled = selectedCount === 0;
    button.textContent = selectedCount ? `📥 Importar selecionados (${selectedCount})` : "📥 Importar selecionados";
  }
  if (selectAll) {
    selectAll.checked = checkboxes.length > 0 && selectedCount === checkboxes.length;
    selectAll.indeterminate = selectedCount > 0 && selectedCount < checkboxes.length;
  }
}

function showImportModalError(message) {
  const box = document.getElementById("importModalErrorBox");
  if (box) {
    if (message) {
      box.textContent = "⚠️ " + message;
      box.style.display = "block";
    } else {
      box.textContent = "";
      box.style.display = "none";
    }
  }
  if (message) {
    if (typeof showToast === "function") showToast(message, "error");
    console.error("[Importar selecionados]", message);
  }
}

async function importSelectedDirectoryFiles() {
  showImportModalError("");
  if (window.__isImportingSelectedFiles) return;

  try {
    const selectedFileIndexes = Array.from(document.querySelectorAll("#importDirectoryFilesList .import-file-checkbox:checked"))
      .map(box => Number(box.dataset.importFileIndex))
      .filter(Number.isInteger);
    const selectedLocalIndexes = Array.from(document.querySelectorAll("#importDirectoryFilesList .import-local-plan-checkbox:checked"))
      .map(box => Number(box.dataset.localPlanIndex))
      .filter(Number.isInteger);

    const files = [];
    const readErrors = [];
    for (const index of selectedFileIndexes) {
      const item = listedDirectoryFiles[index];
      if (!item) {
        readErrors.push(`Índice de arquivo não encontrado (${index}).`);
        continue;
      }
      if (item.file) {
        files.push(item.file);
      } else if (item.handle && typeof item.handle.getFile === "function") {
        try {
          const f = await item.handle.getFile();
          item.file = f;
          files.push(f);
        } catch (err) {
          readErrors.push(`${item.name || "arquivo"}: ${err && err.message ? err.message : "falha de permissão ao ler o arquivo"}`);
        }
      } else {
        readErrors.push(`${item.name || "arquivo"}: referência do arquivo indisponível. Selecione a pasta novamente.`);
      }
    }

    if (readErrors.length && !files.length) {
      showImportModalError("Não foi possível ler o(s) arquivo(s) selecionado(s):\n" + readErrors.join("\n"));
      return;
    }

    if (files.length && selectedLocalIndexes.length) {
      showImportModalError("Para evitar misturar a abertura de uma grade salva com a importação de arquivos, selecione os arquivos JSON ou uma grade do histórico por vez.");
      return;
    }

    if (files.length) {
      window.__isImportingSelectedFiles = true;
      try {
        await importEbdJsonFiles(files);
        if (readErrors.length) {
          showImportModalError("Alguns arquivos não puderam ser lidos:\n" + readErrors.join("\n"));
        }
      } finally {
        window.__isImportingSelectedFiles = false;
      }
      return;
    }

    if (selectedLocalIndexes.length > 1) {
      showImportModalError("Selecione apenas uma grade do histórico local por vez para abri-la.");
      return;
    }
    if (selectedLocalIndexes.length === 1) {
      closeModal("importPlansModal");
      loadSavedTeacher(selectedLocalIndexes[0]);
      return;
    }

    showImportModalError("Marque ao menos um arquivo ou uma grade para importar.");
  } catch (err) {
    window.__isImportingSelectedFiles = false;
    const msg = err && err.message ? err.message : String(err);
    showImportModalError("Erro inesperado ao importar: " + msg);
  }
}

function importListedDirectoryFile(idx) {
  const item = listedDirectoryFiles[idx];
  if (!item || !item.file) return;
  importEbdJsonFiles([item.file]);
}


// =========================================================
// COMBOBOX PERSONALIZADA PARA DATAS INICIAL E FINAL (ETAPA 2)
// =========================================================
function buildDateRangeComboMenuItems(selectId) {
  const placeholderLabel = "Selecione uma data";
  const items = [
    `<button type="button" class="date-combo-option" data-value="" role="option" aria-selected="false">
      <span class="date-combo-option-main">
        <span class="date-combo-num">—</span>
        <span class="date-combo-body">
          <span class="date-combo-date" style="font-weight:400;color:#64748b;">${placeholderLabel}</span>
          <span class="date-combo-sub">Nenhuma data selecionada</span>
        </span>
      </span>
    </button>`
  ];

  sundaysState.forEach(s => {
    const metaParts = [`${s.q + 1}º Trim.`];
    if (s.note) metaParts.push(s.note);
    if (!s.hasClass) metaParts.push("Sem aula");
    const subText = escapeHtml(metaParts.join(" • "));
    items.push(
      `<button type="button" class="date-combo-option" data-value="${s.num}" role="option" aria-selected="false">
        <span class="date-combo-option-main">
          <span class="date-combo-num">${s.num}</span>
          <span class="date-combo-body">
            <span class="date-combo-date">${escapeHtml(s.date)}</span>
            <span class="date-combo-sub">${subText}</span>
          </span>
        </span>
        <span class="date-combo-status"></span>
      </button>`
    );
  });

  return items.join("");
}

function syncDateRangeComboUI(selectEl) {
  if (!selectEl) return;
  const wrap = selectEl.closest(".date-combo-wrap");
  if (!wrap) return;
  const trigger = wrap.querySelector(".date-combo-trigger");
  const triggerText = wrap.querySelector(".date-combo-trigger-text");
  const menu = wrap.querySelector(".date-combo-menu");
  const val = String(selectEl.value || "");

  const isEmpty = val === "";
  if (trigger) {
    trigger.classList.toggle("date-not-configured", isEmpty && selectEl.dataset.userChanged !== "true");
  }

  if (triggerText) {
    if (isEmpty) {
      triggerText.innerHTML = `<span class="date-combo-meta">Selecione</span>`;
    } else {
      const sun = sundaysState.find(s => String(s.num) === val);
      if (sun) {
        const sub = `${sun.q + 1}º Trim.${sun.note ? " — " + escapeHtml(sun.note) : ""}`;
        triggerText.innerHTML = `<span class="date-combo-date">${escapeHtml(sun.date)}</span> <span class="date-combo-meta">(${sub})</span>`;
      } else {
        triggerText.textContent = "Selecione";
      }
    }
  }

  if (menu) {
    if (!menu.querySelector(".date-combo-option") && selectEl.id) {
      refreshDateRangeComboboxMenuItems(selectEl.id);
    }
    menu.querySelectorAll(".date-combo-option").forEach(opt => {
      const isSelected = String(opt.dataset.value || "") === val;
      opt.classList.toggle("active", isSelected);
      opt.setAttribute("aria-selected", String(isSelected));
      const statusEl = opt.querySelector(".date-combo-status");
      if (statusEl) {
        statusEl.innerHTML = isSelected
          ? `<span class="date-combo-badge">Atual</span>`
          : "";
      }
    });
  }
}

function setupDateRangeCombobox(selectId, headerTitle) {
  const selectEl = document.getElementById(selectId);
  if (!selectEl) return;

  let wrap = selectEl.closest(".date-combo-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "date-combo-wrap";
    selectEl.parentNode.insertBefore(wrap, selectEl);
    wrap.appendChild(selectEl);
    selectEl.classList.add("date-combo-native-hidden");

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "date-combo-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.innerHTML = `<span class="date-combo-trigger-text"></span><span class="date-combo-chevron" aria-hidden="true">▾</span>`;

    const menu = document.createElement("div");
    menu.className = "date-combo-menu";
    menu.setAttribute("role", "listbox");
    menu.innerHTML = `<div class="date-combo-menu-header">${escapeHtml(headerTitle)}</div><div class="date-combo-options"></div>`;

    wrap.appendChild(trigger);
    wrap.appendChild(menu);
    refreshDateRangeComboboxMenuItems(selectId);

    const closeThis = () => {
      wrap.classList.remove("open");
      trigger.setAttribute("aria-expanded", "false");
    };

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !wrap.classList.contains("open");
      document.querySelectorAll(".date-combo-wrap.open").forEach(other => {
        if (other !== wrap) {
          other.classList.remove("open");
          const ot = other.querySelector(".date-combo-trigger");
          if (ot) ot.setAttribute("aria-expanded", "false");
        }
      });
      wrap.classList.toggle("open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) {
        if (typeof refreshDateRangeComboboxMenuItems === "function") {
          refreshDateRangeComboboxMenuItems(selectId);
        }
        menu.style.width = "";
        menu.style.left = "";
        menu.style.top = "";
      }
      if (willOpen) {
        const activeOpt = menu.querySelector(".date-combo-option.active");
        if (activeOpt && typeof activeOpt.scrollIntoView === "function") {
          activeOpt.scrollIntoView({ block: "nearest" });
        }
      }
    });

    menu.addEventListener("click", (e) => {
      const opt = e.target.closest(".date-combo-option");
      if (!opt) return;
      e.stopPropagation();
      selectEl.value = opt.dataset.value;
      selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      closeThis();
    });

    document.addEventListener("click", (e) => {
      if (!wrap.contains(e.target)) closeThis();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && wrap.classList.contains("open")) {
        closeThis();
        trigger.focus();
      }
    });

    selectEl.addEventListener("change", () => syncDateRangeComboUI(selectEl));
  }

  const optionsContainer = wrap.querySelector(".date-combo-options");
  if (optionsContainer) {
    optionsContainer.innerHTML = buildDateRangeComboMenuItems(selectId);
  }
  syncDateRangeComboUI(selectEl);
}

function initAllDateRangeComboboxes() {
  setupDateRangeCombobox("firstClassSundaySelect", "Selecionar Data Inicial");
  setupDateRangeCombobox("lastClassSundaySelect", "Selecionar Data Final");
}


function handleStep2NextFallback() {
  const nameInput = document.getElementById("teacherName");
  const nameVal = nameInput ? nameInput.value.trim() : "";
  if (!nameVal) {
    if (nameInput && typeof nameInput.focus === "function") nameInput.focus();
    if (typeof showToast === "function") {
      showToast("Por favor, informe o nome do(a) Professor(a) para continuar.");
    }
    return;
  }
  const pendingCoName = document.getElementById("coTeacherNameInput");
  if (pendingCoName && pendingCoName.value.trim() && typeof addCoTeacherFromInput === "function") {
    addCoTeacherFromInput();
  }
  if (typeof syncMainTeacherAndClassIntoPlan === "function") syncMainTeacherAndClassIntoPlan();
  if (typeof updateSavedTeachersUI === "function") updateSavedTeachersUI();
  if (typeof goToStep === "function") goToStep(3);
}

function toggleAllImportFilesSelection(checked) {
  document.querySelectorAll("#importDirectoryFilesList .import-item-checkbox").forEach(box => {
    box.checked = Boolean(checked);
  });
  if (typeof updateImportSelectedFilesControls === "function") {
    updateImportSelectedFilesControls();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const modalEl = document.getElementById("importPlansModal");
  if (modalEl && !modalEl.dataset.delegationBound) {
    modalEl.dataset.delegationBound = "true";
    modalEl.addEventListener("change", (e) => {
      if (e.target && e.target.closest("#importDirectoryFilesList")) {
        updateImportSelectedFilesControls();
      }
    });
  }
});

async function deleteListedDirectoryFile(idx) {
  const item = listedDirectoryFiles[idx];
  if (!item) return;

  const canDeleteFromDisk = Boolean(item.parentDirHandle && typeof item.parentDirHandle.removeEntry === "function");
  const confirmMsg = canDeleteFromDisk
    ? `Deseja excluir o arquivo "${item.name}"?\n\n• Ele será removido da lista e o aplicativo tentará apagá-lo da pasta selecionada.`
    : `Deseja remover o arquivo "${item.name}" desta lista?`;

  if (!window.confirm(confirmMsg)) return;

  let diskDeleted = false;
  if (canDeleteFromDisk) {
    try {
      let permission = await item.parentDirHandle.queryPermission({ mode: "readwrite" });
      if (permission !== "granted") {
        permission = await item.parentDirHandle.requestPermission({ mode: "readwrite" });
      }
      if (permission === "granted") {
        await item.parentDirHandle.removeEntry(item.name);
        diskDeleted = true;
      } else {
        showImportModalError(`Sem permissão de escrita para apagar "${item.name}" da pasta. O item foi removido apenas da lista.`);
      }
    } catch (err) {
      showImportModalError(`Não foi possível apagar "${item.name}" da pasta: ${err && err.message ? err.message : "erro desconhecido"}. O item foi removido apenas da lista.`);
    }
  }

  listedDirectoryFiles.splice(idx, 1);
  renderDirectoryFilesList(listedDirectoryFiles);
  if (!listedDirectoryFiles.length && !getSavedTeachers().length) {
    const dirSection = document.getElementById("importDirectoryFilesSection");
    if (dirSection) dirSection.style.display = "none";
    showImportEmptyState("Nenhum arquivo compatível foi encontrado na lista.");
  }
  showToast(diskDeleted ? `Arquivo "${item.name}" excluído da pasta e da lista.` : `Arquivo "${item.name}" removido da lista.`);
}

function deleteLocalPlanFromImportModal(idx) {
  const list = getSavedTeachers();
  const plan = list[idx];
  if (!plan) return;
  const label = plan.teacherName || enforceEbdJsonFilename(plan.importedFilename || buildTeacherBackupFilename(plan));
  if (!window.confirm(`Deseja excluir a grade salva "${label}" do histórico local do aplicativo?`)) return;
  deleteSavedTeacher(idx);
  renderDirectoryFilesList(listedDirectoryFiles);
  if (!listedDirectoryFiles.length && !getSavedTeachers().length) {
    const dirSection = document.getElementById("importDirectoryFilesSection");
    if (dirSection) dirSection.style.display = "none";
    showImportEmptyState("Nenhum arquivo ou grade salva disponível.");
  }
}

document.addEventListener("click", (e) => {
  const closeBtn = e.target && e.target.closest ? e.target.closest("[data-close-modal]") : null;
  if (closeBtn) {
    const targetId = closeBtn.getAttribute("data-close-modal");
    if (targetId) {
      e.preventDefault();
      closeModal(targetId);
    }
  }
}, true);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".modal-backdrop.open").forEach(backdrop => {
      closeModal(backdrop.id);
    });
  }
});


function refreshDateRangeComboboxMenuItems(selectId) {
  const selectEl = document.getElementById(selectId);
  if (!selectEl) return;
  const wrap = selectEl.closest(".date-combo-wrap");
  if (!wrap) return;
  const menu = wrap.querySelector(".date-combo-menu");
  if (!menu) return;
  let optsContainer = menu.querySelector(".date-combo-options");
  if (!optsContainer) {
    optsContainer = document.createElement("div");
    optsContainer.className = "date-combo-options";
    menu.appendChild(optsContainer);
  }
  const currentVal = String(selectEl.value || "");
  const list = Array.isArray(sundaysState) ? sundaysState : [];
  const placeholderHtml = `
    <button type="button" class="date-combo-option ${currentVal === "" ? "active" : ""}" role="option" aria-selected="${currentVal === ""}" data-value="">
      <span><span class="date-combo-meta">Selecione</span></span>
      <span class="date-combo-status">${currentVal === "" ? `<span class="date-combo-badge">Atual</span>` : ""}</span>
    </button>
  `;
  const itemsHtml = list.map(s => {
    const val = String(s.num);
    const isSel = val === currentVal;
    const sub = `${(Number(s.q) || 0) + 1}º Trim.${s.note ? " — " + escapeHtml(s.note) : ""}`;
    return `
      <button type="button" class="date-combo-option ${isSel ? "active" : ""}" role="option" aria-selected="${isSel}" data-value="${escapeHtml(val)}">
        <span><strong>${escapeHtml(s.date)}</strong> <span class="date-combo-meta">(${sub})</span></span>
        <span class="date-combo-status">${isSel ? `<span class="date-combo-badge">Atual</span>` : ""}</span>
      </button>
    `;
  }).join("");
  optsContainer.innerHTML = placeholderHtml + itemsHtml;
}

document.addEventListener("DOMContentLoaded", () => {
  try {
    if (typeof initClassRangeControls === "function") initClassRangeControls();
    if (typeof refreshConventionLists === "function") refreshConventionLists();
    if (typeof updateGlobalCounters === "function") updateGlobalCounters();
  } catch (err) {
    console.warn("Aviso na inicialização do calendário:", err);
  }
});