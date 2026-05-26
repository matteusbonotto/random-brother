const storageKey = "comunhao_semanal_pessoas";
const defaultPeople = window.defaultPeople || [];

const elements = {
  posterSheet: document.getElementById("poster-sheet"),
  groupDisplay: document.getElementById("group-display"),
  individualView: document.getElementById("individual-view"),
  singleGroupCard: document.getElementById("single-group-card"),
  groupCount: document.getElementById("group-count"),
  memberCount: document.getElementById("member-count"),
  selectedCount: document.getElementById("selected-count"),
  warning: document.getElementById("group-warning"),
  generateButton: document.getElementById("generate-button"),
  sameSexCheckbox: document.getElementById("same-sex-checkbox"),
  viewPills: document.querySelectorAll(".view-pill"),
  prevButton: document.getElementById("prev-group"),
  nextButton: document.getElementById("next-group"),
  individualLabel: document.getElementById("individual-label"),
  exportFullButton: document.getElementById("export-full"),
  exportCurrentButton: document.getElementById("export-current"),
  exportEachButton: document.getElementById("export-each"),
  manageButton: document.getElementById("manage-button"),
  modal: document.getElementById("manage-modal"),
  modalBackdrop: document.querySelector(".modal-backdrop"),
  restoreButton: document.getElementById("restore-button"),
  newPersonButton: document.getElementById("new-person-button"),
  peopleList: document.getElementById("people-list"),
  personForm: document.getElementById("person-form"),
  personId: document.getElementById("person-id"),
  personName: document.getElementById("person-name"),
  personRole: document.getElementById("person-role"),
  personGender: document.getElementById("person-gender"),
  personStatus: document.getElementById("person-status"),
  personImage: document.getElementById("person-image")
};

const state = {
  people: [],
  groups: [],
  viewMode: "all",
  currentIndex: 0,
  sameSexOnly: false,
  warningText: ""
};

function loadPeople() {
  const raw = localStorage.getItem(storageKey);
  if (!raw) {
    return defaultPeople.map((user) => ({ ...user }));
  }

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(normalizePerson);
    }
  } catch (error) {
    console.warn("Falha ao carregar pessoas do localStorage.", error);
  }

  return defaultPeople.map((user) => ({ ...user }));
}

function normalizePerson(person) {
  return {
    id: person.id,
    name: person.name || person.nome || "Sem nome",
    occupation: person.occupation || person.ocupacao || "Membro",
    status: person.status || "Ativo",
    gender: person.gender || person.sexo || "Feminino",
    imageUrl: person.imageUrl || person.image || person.imagem || ""
  };
}

function savePeople() {
  localStorage.setItem(storageKey, JSON.stringify(state.people));
}

function resetPeople() {
  state.people = defaultPeople.map((user) => ({ ...user }));
  savePeople();
  renderPeopleList();
  refreshDisplay();
}

function shuffleArray(items) {
  const clone = [...items];
  for (let i = clone.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [clone[i], clone[j]] = [clone[j], clone[i]];
  }
  return clone;
}

function createGroupsFromList(list) {
  const groups = [];
  const pool = shuffleArray(list);

  while (pool.length > 3) {
    groups.push(pool.splice(0, 2));
  }

  if (pool.length === 3) {
    groups.push(pool.splice(0, 3));
  } else if (pool.length === 2) {
    groups.push(pool.splice(0, 2));
  } else if (pool.length === 1) {
    const lastGroup = groups.pop();
    if (lastGroup) {
      groups.push([...lastGroup, pool.shift()]);
    } else {
      groups.push(pool.splice(0, 1));
    }
  }

  return groups;
}

function buildSameSexGroups(list) {
  const men = shuffleArray(list.filter((person) => person.gender === "Masculino"));
  const women = shuffleArray(list.filter((person) => person.gender === "Feminino"));
  const groups = [];
  const leftovers = [];

  while (men.length >= 2) {
    groups.push(men.splice(0, 2));
  }
  while (women.length >= 2) {
    groups.push(women.splice(0, 2));
  }

  if (men.length > 0) leftovers.push(...men);
  if (women.length > 0) leftovers.push(...women);

  let warning = "";

  if (leftovers.length === 1) {
    const lone = leftovers[0];
    const donorIndex = groups.findIndex((group) => group[0].gender === lone.gender);
    const donor = donorIndex >= 0 ? groups.splice(donorIndex, 1)[0] : groups.shift();

    if (donor) {
      groups.push([...donor, lone]);
      warning = "Nem todos os grupos puderam ser 100% do mesmo sexo. Um trio foi criado para evitar sobras.";
    } else {
      groups.push([lone]);
      warning = "Ficou um participante sem par, pois não havia grupo suficiente. Atualize a lista de pessoas.";
    }
  } else if (leftovers.length === 2) {
    groups.push(leftovers);
    if (leftovers[0].gender !== leftovers[1].gender) {
      warning = "Apenas o último grupo contém pessoas de sexos diferentes para evitar sobras.";
    }
  } else if (leftovers.length === 3) {
    groups.push(leftovers);
  }

  return { groups: shuffleArray(groups), warning };
}

function buildGroups() {
  const activeList = state.people.filter((person) => person.status === "Ativo");
  if (activeList.length === 0) {
    return { groups: [], warning: "Nenhuma pessoa ativa encontrada." };
  }

  if (!state.sameSexOnly) {
    return { groups: createGroupsFromList(activeList), warning: "" };
  }

  return buildSameSexGroups(activeList);
}

function applyViewMode(groups) {
  if (state.viewMode === "all" || state.viewMode === "individual") {
    return groups;
  }

  const activeList = state.people.filter((person) => person.status === "Ativo");

  if (state.viewMode === "men") {
    return createGroupsFromList(activeList.filter((person) => person.gender === "Masculino"));
  }

  if (state.viewMode === "women") {
    return createGroupsFromList(activeList.filter((person) => person.gender === "Feminino"));
  }

  if (state.viewMode === "mixed") {
    return groups.filter(
      (group) => group.some((person) => person.gender === "Masculino") && group.some((person) => person.gender === "Feminino")
    );
  }

  return groups;
}

function setViewMode(mode) {
  state.viewMode = mode;
  state.currentIndex = 0;
  elements.viewPills.forEach((button) => button.classList.toggle("active", button.dataset.view === mode));
}

function getLayoutClass(count) {
  if (count === 1) return "layout-single";
  if (count <= 2) return "layout-large";
  if (count <= 6) return "layout-medium";
  if (count <= 12) return "layout-compact";
  return "layout-dense";
}

function renderGroupCard(group, index) {
  const uniqueGenders = [...new Set(group.map((person) => person.gender))];
  const composition = uniqueGenders
    .map((gender) => `<span class="gender-tag ${gender === "Feminino" ? "female" : "male"}">${gender === "Feminino" ? "F" : "M"}</span>`)
    .join(" / ");

  return `
    <article class="group-card" data-members="${group.length}" aria-label="Grupo ${index + 1}">
      <div class="group-card-header">
        <div>
          <p class="group-card-title">Grupo ${index + 1}</p>
          <p class="group-card-meta">${group.length} - ${composition}</p>
        </div>
      </div>
      <div class="member-grid">
        ${group
          .map(
            (person) => `
          <div class="member-tile ${person.gender === "Feminino" ? "female" : "male"}">
            <div class="member-avatar">
              ${person.imageUrl ? `<img src="${person.imageUrl}" alt="${person.name}" />` : `<i class="fa-solid fa-user"></i>`}
              <span class="gender-badge ${person.gender === "Feminino" ? "female" : "male"}">${person.gender === "Feminino" ? "F" : "M"}</span>
            </div>
            <div class="member-name">${person.name}</div>
            <div class="member-role">${person.occupation}</div>
          </div>
        `
          )
          .join("")}
      </div>
    </article>
  `;
}

function renderPeopleList() {
  const items = state.people
    .map(
      (person) => `
      <div class="person-entry-row">
        <div class="person-row-info">
          <div class="person-row-name">${person.name}</div>
          <div class="person-row-meta">${person.occupation} - ${person.gender} - ${person.status}</div>
        </div>
        <div class="person-row-actions">
          <button type="button" class="btn btn-secondary" data-action="edit-person" data-id="${person.id}">Editar</button>
          <button type="button" class="btn btn-ghost" data-action="toggle-status" data-id="${person.id}">${person.status === "Ativo" ? "Inativar" : "Ativar"}</button>
          <button type="button" class="btn btn-ghost" data-action="delete-person" data-id="${person.id}">Excluir</button>
        </div>
      </div>
    `
    )
    .join("");

  elements.peopleList.innerHTML = items || "<p>Nenhuma pessoa encontrada.</p>";
}

function updateCounts(groups) {
  const activeCount = state.people.filter((person) => person.status === "Ativo").length;
  elements.groupCount.textContent = `Grupos: ${groups.length} de ${state.groups.length}`;
  elements.memberCount.textContent = `Membros ativos: ${activeCount}`;
  const labelMap = {
    all: "Todos",
    men: "Só homens",
    women: "Só mulheres",
    mixed: "Misturados",
    individual: "Individual"
  };
  elements.selectedCount.textContent = `Modo: ${labelMap[state.viewMode] || "Todos"}`;
}

function updateWarning() {
  if (state.warningText) {
    elements.warning.textContent = state.warningText;
    elements.warning.classList.remove("hidden");
  } else {
    elements.warning.textContent = "";
    elements.warning.classList.add("hidden");
  }
}

function renderGroupDisplay(groups) {
  if (!groups.length) {
    elements.groupDisplay.innerHTML = `
      <div class="group-card">
        <div class="group-card-header">
          <p class="group-card-title">Nenhum grupo encontrado</p>
          <p class="group-card-meta">Altere o modo ou ative participações para ver os resultados.</p>
        </div>
      </div>
    `;
    elements.groupDisplay.className = "group-display layout-large";
    return;
  }

  elements.groupDisplay.innerHTML = groups.map((group, index) => renderGroupCard(group, index)).join("");
  elements.groupDisplay.className = `group-display ${getLayoutClass(groups.length)}`;
}

function renderIndividualGroup() {
  const groups = applyViewMode(state.groups);
  if (!groups.length) {
    elements.singleGroupCard.innerHTML = `<div class="group-card"><div class="group-card-header"><p class="group-card-title">Nenhum grupo disponível</p></div></div>`;
    elements.individualLabel.textContent = "Grupo 0 de 0";
    return;
  }

  state.currentIndex = Math.min(state.currentIndex, groups.length - 1);
  const currentGroup = groups[state.currentIndex];
  elements.singleGroupCard.innerHTML = renderGroupCard(currentGroup, state.currentIndex);
  elements.individualLabel.textContent = `Grupo ${state.currentIndex + 1} de ${groups.length}`;
}

function refreshDisplay() {
  const { groups, warning } = buildGroups();
  state.groups = groups;
  state.warningText = warning;
  updateWarning();
  const visibleGroups = applyViewMode(state.groups);
  updateCounts(visibleGroups);

  if (state.viewMode === "individual") {
    elements.groupDisplay.classList.add("hidden");
    elements.individualView.classList.remove("hidden");
    renderIndividualGroup();
  } else {
    elements.groupDisplay.classList.remove("hidden");
    elements.individualView.classList.add("hidden");
    renderGroupDisplay(visibleGroups);
  }
}

function exportNodeAsPng(node, filename) {
  return html2canvas(node, {
    backgroundColor: null,
    useCORS: true,
    scale: 2
  }).then((canvas) => {
    const link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/png");
    link.click();
  });
}

function createExportClone(sourceNode) {
  const WIDTH = 1080;
  const HEIGHT = 768;

  const wrapper = document.createElement("div");
  wrapper.style.position = "absolute";
  wrapper.style.top = "-10000px";
  wrapper.style.left = "0";
  wrapper.style.width = `${WIDTH}px`;
  wrapper.style.height = `${HEIGHT}px`;
  wrapper.style.overflow = "hidden";
  wrapper.style.background = "#ffffff";
  wrapper.style.padding = "0";
  wrapper.style.margin = "0";
  wrapper.style.boxSizing = "border-box";
  wrapper.style.display = "flex";
  wrapper.style.alignItems = "flex-start";
  wrapper.style.justifyContent = "center";

  const clone = sourceNode.cloneNode(true);
  clone.style.width = `${WIDTH}px`;
  clone.style.minHeight = "auto";
  clone.style.maxHeight = "none";
  clone.style.boxSizing = "border-box";
  clone.style.position = "relative";
  clone.style.transformOrigin = "top left";
  clone.style.margin = "0";
  clone.style.padding = "0";

  clone.querySelectorAll(".controls-panel, .status-panel, .warning, .individual-controls").forEach((element) => {
    element.remove();
  });

  const exportGrid = clone.querySelector("#group-display");
  if (exportGrid) {
    exportGrid.classList.remove("hidden");
    exportGrid.style.width = "100%";
    exportGrid.style.maxWidth = "100%";
    exportGrid.style.margin = "0 auto";
  }

  const hiddenIndividual = clone.querySelector("#individual-view");
  if (hiddenIndividual) {
    hiddenIndividual.remove();
  }

  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  const naturalHeight = clone.offsetHeight;
  const scale = naturalHeight > HEIGHT ? HEIGHT / naturalHeight : 1;
  clone.style.transform = `scale(${scale})`;

  return wrapper;
}

function exportFullView() {
  const clone = createExportClone(elements.posterSheet);
  return exportNodeAsPng(clone, "comunhao-semanal-todos.png").finally(() => document.body.removeChild(clone));
}

function createIndividualExport(groupToExport, index) {
  const WIDTH = 1080;
  const wrapper = document.createElement("div");
  wrapper.style.position = "absolute";
  wrapper.style.top = "-10000px";
  wrapper.style.left = "0";
  wrapper.style.width = `${WIDTH}px`;
  wrapper.style.padding = "40px 40px";
  wrapper.style.background = "#ffffff";
  wrapper.style.boxSizing = "border-box";

  const header = document.createElement("div");
  header.style.display = "grid";
  header.style.gap = "8px";
  header.style.justifyItems = "center";
  header.style.textAlign = "center";
  header.innerHTML = `
    <img src="assets/images/logo.svg" alt="Logo Comunhão Semanal" style="width: 96px; height: auto; object-fit: contain;" />
    <h2 style="margin:0; font-size:32px; color:#9f1f2c; letter-spacing:0.02em;">COMUNHÃO SEMANAL</h2>
    <p style="margin:0; color:#4f6a69; font-size:16px;">CONFIRA O SEU IRMÃO DA SEMANA</p>
  `;

  const section = document.createElement("div");
  section.style.display = "flex";
  section.style.justifyContent = "center";
  section.style.marginTop = "24px";
  section.style.width = "100%";
  section.innerHTML = renderGroupCard(groupToExport, index);
  section.querySelector(".group-card").style.margin = "0 auto";
  section.querySelector(".group-card").style.maxWidth = "500px";

  wrapper.appendChild(header);
  wrapper.appendChild(section);
  document.body.appendChild(wrapper);

  return wrapper;
}

function exportCurrentGroup() {
  const groups = applyViewMode(state.groups);
  if (!groups.length) {
    alert("Não há grupos para exportar.");
    return;
  }

  const index = state.viewMode === "individual" ? state.currentIndex : 0;
  const groupToExport = groups[index];
  const wrapper = createIndividualExport(groupToExport, index);
  exportNodeAsPng(wrapper, `grupo-${String(index + 1).padStart(2, "0")}.png`).finally(() => document.body.removeChild(wrapper));
}

async function exportEachGroup() {
  const groups = applyViewMode(state.groups);
  if (!groups.length) {
    alert("Não há grupos para exportar.");
    return;
  }

  for (let index = 0; index < groups.length; index += 1) {
    const group = groups[index];
    const wrapper = document.createElement("div");
    wrapper.style.padding = "24px";
    wrapper.style.background = "#f8fafb";
    wrapper.style.display = "inline-block";
    wrapper.innerHTML = renderGroupCard(group, index);
    document.body.appendChild(wrapper);
    // eslint-disable-next-line no-await-in-loop
    await exportNodeAsPng(wrapper, `grupo-${String(index + 1).padStart(2, "0")}.png`);
    document.body.removeChild(wrapper);
  }
}

function openModal() {
  elements.modal.classList.remove("hidden");
  elements.modal.setAttribute("aria-hidden", "false");
  renderPeopleList();
  clearPersonForm();
}

function closeModal() {
  elements.modal.classList.add("hidden");
  elements.modal.setAttribute("aria-hidden", "true");
}

function editPerson(id) {
  const person = state.people.find((item) => item.id === Number(id));
  if (!person) return;

  elements.personId.value = person.id;
  elements.personName.value = person.name;
  elements.personRole.value = person.occupation;
  elements.personGender.value = person.gender;
  elements.personStatus.value = person.status;
  elements.personImage.value = person.imageUrl;
}

function clearPersonForm() {
  elements.personForm.reset();
  elements.personId.value = "";
}

function deletePerson(id) {
  const owner = state.people.find((item) => item.id === Number(id));
  if (!owner) return;

  const confirmed = confirm(`Remover ${owner.name} da lista?`);
  if (!confirmed) return;

  state.people = state.people.filter((item) => item.id !== Number(id));
  savePeople();
  renderPeopleList();
  refreshDisplay();
}

function togglePersonStatus(id) {
  state.people = state.people.map((person) => {
    if (person.id !== Number(id)) return person;
    return {
      ...person,
      status: person.status === "Ativo" ? "Inativo" : "Ativo"
    };
  });
  savePeople();
  renderPeopleList();
  refreshDisplay();
}

function savePerson(event) {
  event.preventDefault();

  const id = elements.personId.value.trim();
  const newPerson = {
    id: id ? Number(id) : Math.max(0, ...state.people.map((person) => person.id)) + 1,
    name: elements.personName.value.trim() || "Sem nome",
    occupation: elements.personRole.value.trim() || "Membro",
    status: elements.personStatus.value,
    gender: elements.personGender.value,
    imageUrl: elements.personImage.value.trim()
  };

  if (id) {
    state.people = state.people.map((person) => (person.id === Number(id) ? newPerson : person));
  } else {
    state.people = [newPerson, ...state.people];
  }

  savePeople();
  renderPeopleList();
  refreshDisplay();
  clearPersonForm();
}

function handleModalClicks(event) {
  const action = event.target.closest("[data-action]")?.dataset.action;
  const id = event.target.closest("[data-id]")?.dataset.id;

  if (!action) return;

  if (action === "close-modal") {
    closeModal();
  }

  if (action === "edit-person" && id) {
    editPerson(id);
  }

  if (action === "delete-person" && id) {
    deletePerson(id);
  }

  if (action === "toggle-status" && id) {
    togglePersonStatus(id);
  }

  if (action === "clear-form") {
    clearPersonForm();
  }
}

function bindEvents() {
  elements.generateButton.addEventListener("click", refreshDisplay);
  elements.sameSexCheckbox.addEventListener("change", () => {
    state.sameSexOnly = elements.sameSexCheckbox.checked;
    refreshDisplay();
  });

  elements.viewPills.forEach((button) => {
    button.addEventListener("click", () => {
      setViewMode(button.dataset.view);
      refreshDisplay();
    });
  });

  elements.prevButton.addEventListener("click", () => {
    if (state.currentIndex > 0) {
      state.currentIndex -= 1;
      renderIndividualGroup();
    }
  });

  elements.nextButton.addEventListener("click", () => {
    const groups = applyViewMode(state.groups);
    if (state.currentIndex < groups.length - 1) {
      state.currentIndex += 1;
      renderIndividualGroup();
    }
  });

  elements.exportFullButton.addEventListener("click", exportFullView);
  elements.exportCurrentButton.addEventListener("click", exportCurrentGroup);
  elements.exportEachButton.addEventListener("click", exportEachGroup);
  elements.manageButton.addEventListener("click", openModal);
  elements.modalBackdrop.addEventListener("click", closeModal);
  elements.restoreButton.addEventListener("click", () => {
    const confirmed = confirm("Restaurar a lista original irá perder alterações atuais. Continuar?");
    if (confirmed) resetPeople();
  });
  elements.newPersonButton.addEventListener("click", clearPersonForm);
  elements.personForm.addEventListener("submit", savePerson);
  elements.modal.addEventListener("click", handleModalClicks);
}

function initialize() {
  state.people = loadPeople();
  bindEvents();
  setViewMode("all");
  renderPeopleList();
  refreshDisplay();
}

initialize();


