const projectDashboard = { rows: [], channels: {}, lastRun: null, activeId: null, loaded: false, aiSettings: null, announcementTypes: {} };

function projectEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function projectStatusLabel(project) {
  if (project.status === "published_somewhere") return `已发布到 ${project.publications?.length || 0} 个服务器`;
  if (project.status === "fetch_failed") return "抓取失败";
  return "待校对";
}

function renderProjectList() {
  const list = $("projectList");
  $("projectCount").textContent = `${projectDashboard.rows.length} 条`;
  if (!projectDashboard.rows.length) {
    list.innerHTML = '<p class="empty-state">还没有项目记录。点击“立即抓取”检查 Gra-VT 项目列表。</p>';
    return;
  }
  list.innerHTML = projectDashboard.rows.map((project) => `
    <button type="button" class="project-row ${String(project.id) === String(projectDashboard.activeId) ? "active" : ""}" data-project-id="${project.id}">
      <span class="project-row-top"><strong>${projectEscape(project.draft_title || project.title || "未命名项目")}</strong><span class="project-status ${project.status === "published_somewhere" ? "published" : project.status === "fetch_failed" ? "failed" : ""}">${projectStatusLabel(project)}</span></span>
      <span class="project-row-description">${projectEscape(project.fetch_error || project.draft_body || project.description || project.url)}</span>
      <span class="project-row-meta">${projectEscape(project.draft_date || project.event_date || "日期待确认")} · ${projectEscape(project.first_seen_at ? new Date(project.first_seen_at).toLocaleString() : "")}</span>
    </button>`).join("");
  list.querySelectorAll("[data-project-id]").forEach((button) => button.addEventListener("click", () => selectProject(button.dataset.projectId)));
}

function selectedProject() {
  return projectDashboard.rows.find((project) => String(project.id) === String(projectDashboard.activeId));
}

function renderProjectPreview() {
  const title = $("projectDraftTitle").value.trim();
  const body = $("projectDraftBody").value.trim();
  const date = $("projectDraftDate").value.trim();
  const image = $("projectDraftImage").value.trim();
  const source = $("projectDraftSource").value.trim();
  const donation = $("projectDraftDonationUrl").value.trim();
  const imageMarkup = /^https?:\/\//i.test(image) ? `<img class="project-preview-image" src="${projectEscape(image)}" alt="项目预览图" />` : "";
  const titleMarkup = title ? `<a class="project-embed-title" href="${projectEscape(source || "#")}" target="_blank" rel="noopener">${projectEscape(title)}</a>` : "";
  const dateMarkup = date ? `<div class="project-embed-date"><strong>Date</strong>: ${projectEscape(date)}</div>` : "";
  const sourceMarkup = /^https?:\/\//i.test(source) ? `<a class="project-embed-link" href="${projectEscape(source)}" target="_blank" rel="noopener">View Gra-VT Project</a>` : "";
  const extraFields = [
    ["Artist", $("projectDraftIllustrator").value.trim()],
    ["Funding Goal", $("projectDraftFundingGoal").value.trim()],
    ["Minimum Donation", $("projectDraftMinimumDonation").value.trim()],
    ["Donation", donation],
  ].filter(([, value]) => value).map(([label, value]) => `<div class="project-preview-field"><strong>${label}</strong><span>${projectEscape(value)}</span></div>`).join("");
  const donationMarkup = /^https?:\/\//i.test(donation) ? `<a class="project-donation-link" href="${projectEscape(donation)}" target="_blank" rel="noopener">Donate</a>` : "";
  const rolePingMarkup = $("projectDraftRolePing").checked ? '<div class="discord-plain-content">&lt;@&amp;1515369580900388884&gt;</div>' : "";
  $("projectPreview").innerHTML = `<div class="discord-message-head"><img class="discord-avatar" src="./assets/bot-logo.jpg" alt=""/><div class="discord-message-meta"><strong>DC Bot</strong><span class="bot-tag">BOT</span><time>现在</time><small>Send project announcement</small></div></div>${rolePingMarkup}<div class="discord-embed project-discord-embed">${titleMarkup}<div class="embed-body">${projectEscape(body).replace(/\n/g, "<br>") || "Announcement preview"}</div>${dateMarkup}<div class="project-preview-fields">${extraFields}</div>${donationMarkup}${imageMarkup}${sourceMarkup}</div>`;
}

function selectProject(projectId) {
  projectDashboard.activeId = String(projectId);
  const project = selectedProject();
  if (!project) return;
  $("projectEditorEmpty").classList.add("hidden");
  $("projectEditor").classList.remove("hidden");
  $("projectDraftTitle").value = project.draft_title || project.title || "";
  $("projectDraftBody").value = project.draft_body || project.description || "";
  $("projectAnnouncementType").value = project.announcement_type || "crowdfunding";
  $("projectDraftDate").value = project.draft_date || project.event_date || "";
  $("projectDraftImage").value = project.draft_image_url || project.image_url || "";
  $("projectDraftSource").value = project.draft_source_url || project.url || "";
  $("projectDraftIllustrator").value = project.draft_illustrator || project.illustrator || "";
  $("projectDraftFundingGoal").value = project.draft_funding_goal || project.funding_goal || "";
  $("projectDraftMinimumDonation").value = project.draft_minimum_donation || project.minimum_donation || "";
  $("projectDraftDonationUrl").value = project.draft_donation_url || project.donation_url || "";
  $("projectDraftRolePing").checked = project.draft_role_ping_enabled !== false && project.draft_role_ping_enabled !== 0;
  $("projectDraftStatus").textContent = projectStatusLabel(project);
  const aiMessage = project.ai_status === "failed" ? `AI 总结失败，已保留网页抓取内容：${project.ai_error || "未知错误"}` : project.ai_status === "summarized" ? "AI 已整理此项目；发布前请校对金额、链接和画师信息。" : "当前使用网页抓取内容，尚未调用 AI。";
  $("projectActionInfo").textContent = project.fetch_error ? `抓取失败：${project.fetch_error}。点击立即抓取可重试。` : aiMessage;
  const selectedGuildId = String($("projectGuild").value);
  const currentPublication = project.publications?.find((publication) => publication.guild_id === selectedGuildId);
  const alreadyPublished = Boolean(currentPublication);
  ["projectDraftTitle", "projectDraftBody", "projectDraftDate", "projectDraftImage", "projectDraftSource", "saveProjectDraftBtn"].forEach((id) => { $(id).disabled = false; });
  $("publishProjectBtn").disabled = Boolean(alreadyPublished);
  $("deleteProjectDraftBtn").disabled = Boolean(project.published_guilds?.length);
  $("deleteProjectDraftBtn").title = project.published_guilds?.length ? "已发布项目不能删除" : "删除这个草稿及抓取记录";
  $("deletePublishedProjectBtn").disabled = currentPublication?.status !== "published" || !currentPublication?.discord_message_id;
  $("deletePublishedProjectBtn").title = $("deletePublishedProjectBtn").disabled ? "此服务器没有可删除的已发布公告" : "同时删除 Discord 中的公告消息和本地发布记录";
  $("summarizeProjectBtn").disabled = !projectDashboard.aiSettings?.enabled || project.status === "fetch_failed";
  $("publishProjectBtn").textContent = alreadyPublished ? "已发布到此服务器" : "发布到 Discord";
  if (alreadyPublished) $("projectActionInfo").textContent = "此项目已发布到当前服务器。你仍可为其他服务器发布。";
  renderProjectPreview();
  renderProjectList();
}

function renderProjectRun() {
  const run = projectDashboard.lastRun;
  if (!run) return;
  $("projectScrapeStatus").textContent = run.error ? "抓取未完成" : `检查完成 · 新增 ${run.added} 个项目`;
  const timestamp = run.finished_at ? new Date(run.finished_at).toLocaleString() : "";
  $("projectScrapeMeta").textContent = run.error
    ? `${timestamp} · ${run.error}`
    : `${timestamp} · 列表发现 ${run.found} 个项目，新增 ${run.added} 个，详情抓取失败 ${run.failed} 个。`;
}

async function loadProjectAnnouncements() {
  const [result, typeResult] = await Promise.all([
    api("/api/projects"),
    api("/api/projects/types"),
  ]);
  projectDashboard.announcementTypes = typeResult.types || {};
  const typeSelect = $("projectAnnouncementType");
  typeSelect.innerHTML = Object.entries(projectDashboard.announcementTypes)
    .map(([key, type]) => `<option value="${projectEscape(key)}">${projectEscape(type.label || key)}</option>`)
    .join("");
  projectDashboard.rows = result.projects || [];
  projectDashboard.channels = result.channels || {};
  projectDashboard.lastRun = result.last_run || null;
  projectDashboard.loaded = true;
  await loadProjectAISettings();
  renderProjectRun();
  renderProjectList();
  if (state.guilds.length) {
    fillSelect($("projectGuild"), state.guilds, (guild) => guild.name, (guild) => guild.id);
    const currentGuild = $("projectGuild").value || state.guilds[0]?.id || "";
    $("projectGuild").value = currentGuild;
    await loadProjectChannels(currentGuild);
  } else {
    fillSelectMessage($("projectGuild"), "没有可用服务器");
    fillSelectMessage($("projectChannel"), "先将 bot 加入服务器");
  }
  if (projectDashboard.activeId && selectedProject()) selectProject(projectDashboard.activeId);
  else {
    projectDashboard.activeId = null;
    $("projectEditor").classList.add("hidden");
    $("projectEditorEmpty").classList.remove("hidden");
  }
}

function renderProjectRefreshOptions(projects) {
  const list = $("projectRefreshList");
  if (!projects.length) {
    list.innerHTML = '<p class="empty-state">网站列表中没有项目。</p>';
    return;
  }
  list.innerHTML = projects.map((project, index) => `
    <label class="project-refresh-option">
      <input type="checkbox" data-refresh-index="${index}" ${project.known ? "" : "checked"} />
      <span><strong>${projectEscape(project.current_title || project.title || "新发现的项目")}</strong><small>${projectEscape(project.current_date || project.event_date || "日期待确认")} · ${project.known ? "已收录，默认跳过" : "新项目"}</small><small>${projectEscape(project.url)}</small></span>
    </label>`).join("");
}

async function openProjectRefreshDialog() {
  $("scrapeProjectsBtn").disabled = true;
  $("projectScrapeStatus").textContent = "正在检查 Gra-VT 项目列表…";
  try {
    const result = await api("/api/projects/discover");
    projectDashboard.discovered = result.projects || [];
    renderProjectRefreshOptions(projectDashboard.discovered);
    $("projectScrapeStatus").textContent = `发现 ${projectDashboard.discovered.length} 个项目`;
    $("projectScrapeMeta").textContent = "选择需要重新抓取详情的项目；未勾选项目不会更新。";
    $("projectRefreshDialog").showModal();
  } catch (error) {
    $("projectScrapeStatus").textContent = "检查项目列表失败";
    $("projectScrapeMeta").textContent = localizeErrorMessage(error.message);
    throw error;
  } finally {
    $("scrapeProjectsBtn").disabled = false;
  }
}

async function refreshSelectedProjects() {
  const selectedIds = [...$("projectRefreshList").querySelectorAll("input[data-refresh-index]:checked")]
    .map((input) => projectDashboard.discovered[Number(input.dataset.refreshIndex)])
    .filter((project) => project?.id)
    .map((project) => project.id);
  const newSelected = [...$("projectRefreshList").querySelectorAll("input[data-refresh-index]:checked")]
    .map((input) => projectDashboard.discovered[Number(input.dataset.refreshIndex)])
    .filter((project) => project && !project.id);
  $("confirmProjectRefreshBtn").disabled = true;
  $("projectScrapeStatus").textContent = "正在抓取选中的项目…";
  try {
    const result = await api("/api/projects/scrape", {
      method: "POST",
      body: JSON.stringify({ project_ids: selectedIds, new_urls: newSelected.map((project) => project.url) }),
    });
    $("projectRefreshDialog").close();
    projectDashboard.rows = result.projects || [];
    projectDashboard.channels = result.channels || {};
    projectDashboard.lastRun = result.last_run || null;
    projectDashboard.loaded = true;
    if (newSelected.length) {
      const addedRows = projectDashboard.rows.filter((row) => newSelected.some((item) => item.url === row.url));
      if (addedRows.length) projectDashboard.activeId = String(addedRows[0].id);
    }
    renderProjectRun();
    renderProjectList();
    if (projectDashboard.activeId && selectedProject()) selectProject(projectDashboard.activeId);
    else if (projectDashboard.rows.length) selectProject(projectDashboard.rows[0].id);
    toast(`完成：发现 ${result.found} 个项目，新增 ${result.added} 个，详情失败 ${result.failed} 个。`);
  } catch (error) {
    $("projectScrapeStatus").textContent = "更新项目失败";
    $("projectScrapeMeta").textContent = localizeErrorMessage(error.message);
    throw error;
  } finally {
    $("confirmProjectRefreshBtn").disabled = false;
  }
}

async function deleteProjectDraft() {
  const project = selectedProject();
  if (!project) return;
  if (!window.confirm(`确定删除「${project.draft_title || project.title || "此项目"}」及其本地草稿吗？`)) return;
  await api(`/api/projects/${project.id}`, { method: "DELETE" });
  projectDashboard.rows = projectDashboard.rows.filter((row) => row.id !== project.id);
  projectDashboard.activeId = null;
  $("projectEditor").classList.add("hidden");
  $("projectEditorEmpty").classList.remove("hidden");
  renderProjectList();
  toast("项目草稿已删除。");
}

async function deletePublishedProject() {
  const project = selectedProject();
  const guildId = String($("projectGuild").value);
  const publication = project?.publications?.find((item) => item.guild_id === guildId && item.status === "published");
  if (!project || !publication) return;
  const title = project.draft_title || project.title || "此项目";
  if (!window.confirm(`确定删除「${title}」在当前服务器已发布的 Discord 公告吗？此操作无法撤销。`)) return;
  const result = await api(`/api/projects/${project.id}/publications/${encodeURIComponent(guildId)}`, { method: "DELETE" });
  toast(result.discord_message_missing ? "Discord 公告已不存在，已清除旧发布记录，可以重新发布。" : "已删除 Discord 公告。");
  await loadProjectAnnouncements();
}

async function ensureProjectAnnouncementsLoaded() {
  if (projectDashboard.loaded) return;
  try {
    if (!state.guilds.length) await ensureGuildsLoaded();
    await loadProjectAnnouncements();
  } catch (error) {
    $("projectScrapeStatus").textContent = "无法读取项目公告数据";
    $("projectScrapeMeta").textContent = localizeErrorMessage(error.message);
  }
}

async function loadProjectChannels(guildId) {
  if (!guildId) {
    fillSelectMessage($("projectChannel"), "先选择服务器");
    return;
  }
  fillSelectMessage($("projectChannel"), "正在加载频道…");
  try {
    await fillChannelSelect("projectChannel", guildId);
    const configured = projectDashboard.channels[guildId];
    if (configured && [...$("projectChannel").options].some((option) => option.value === configured)) {
      $("projectChannel").value = configured;
    }
  } catch (error) {
    fillSelectMessage($("projectChannel"), `频道加载失败：${localizeErrorMessage(error.message)}`);
  }
}

async function saveProjectDraft() {
  const project = selectedProject();
  if (!project) return;
  const updated = await api(`/api/projects/${project.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      announcement_type: $("projectAnnouncementType").value,
      draft_title: $("projectDraftTitle").value,
      draft_body: $("projectDraftBody").value,
      draft_date: $("projectDraftDate").value,
      draft_image_url: $("projectDraftImage").value,
      draft_source_url: $("projectDraftSource").value,
      draft_illustrator: $("projectDraftIllustrator").value,
      draft_funding_goal: $("projectDraftFundingGoal").value,
      draft_minimum_donation: $("projectDraftMinimumDonation").value,
      draft_donation_url: $("projectDraftDonationUrl").value,
      draft_role_ping_enabled: $("projectDraftRolePing").checked,
    }),
  });
  projectDashboard.rows = projectDashboard.rows.map((row) => row.id === updated.id ? updated : row);
  $("projectActionInfo").textContent = "草稿已保存。";
  toast("项目公告草稿已保存。");
  renderProjectList();
}

function applyProjectAnnouncementTemplate() {
  const type = projectDashboard.announcementTypes[$("projectAnnouncementType").value];
  if (!type?.template) throw new Error("所选公告类型没有可用模板。");
  $("projectDraftTitle").value = type.template.title || "";
  $("projectDraftBody").value = type.template.body || "";
  renderProjectPreview();
  $("projectActionInfo").textContent = "模板已套用；请替换花括号中的提示内容后保存。";
}

async function summarizeProjectDraft() {
  const project = selectedProject();
  if (!project) throw new Error("请先选择一个项目草稿。");
  await saveProjectDraft();
  const updated = await api(`/api/projects/${project.id}/summarize`, { method: "POST", body: "{}" });
  projectDashboard.rows = projectDashboard.rows.map((row) => row.id === updated.id ? updated : row);
  selectProject(updated.id);
  toast("AI 已整理项目资讯，请检查重点字段后再发布。");
}

async function loadProjectAISettings() {
  const settings = await api("/api/projects/ai-settings");
  projectDashboard.aiSettings = settings;
  $("projectAIEnabled").checked = Boolean(settings.enabled);
  $("projectAIBaseUrl").value = settings.base_url || "";
  $("projectAIModel").value = settings.model || "";
  $("projectAIKey").value = "";
  $("projectAISettingsStatus").textContent = `${settings.api_key_configured ? "服务器已保存 API Key。" : "尚未保存 API Key。"} ${settings.enabled ? "新抓取会调用 AI，总结可能产生 API 费用。" : "AI 总结已关闭，抓取只使用网页资料。"} API Key 只保存在服务器 .env 中，不会返回浏览器。`;
  if (projectDashboard.activeId && selectedProject()) {
    const button = $("summarizeProjectBtn");
    if (button) button.disabled = !settings.enabled;
  }
  return settings;
}

async function saveProjectAISettings(clearKey = false) {
  const payload = {
    enabled: clearKey ? false : $("projectAIEnabled").checked,
    base_url: $("projectAIBaseUrl").value.trim(),
    model: $("projectAIModel").value.trim(),
    api_key: clearKey ? "" : $("projectAIKey").value,
    clear_api_key: clearKey,
  };
  try {
    const result = await api("/api/projects/ai-settings", { method: "PUT", body: JSON.stringify(payload) });
    projectDashboard.aiSettings = result;
    $("projectAIKey").value = "";
    await loadProjectAISettings();
    if (projectDashboard.activeId && selectedProject()) selectProject(projectDashboard.activeId);
    toast(clearKey ? "已移除服务器上的 AI API Key。" : "AI API 设置已保存在服务器。" );
  } catch (error) {
    $("projectAISettingsStatus").textContent = `设置保存失败：${localizeErrorMessage(error.message)}`;
    throw error;
  }
}

async function publishProjectDraft() {
  const project = selectedProject();
  const guildId = $("projectGuild").value;
  const channelId = $("projectChannel").value;
  if (!project) throw new Error("请先选择一个项目草稿。");
  if (!guildId) throw new Error("请先选择 Discord 服务器。");
  if (!channelId) throw new Error("请先选择公告频道。");
  await saveProjectDraft();
  $("publishProjectBtn").disabled = true;
  $("projectActionInfo").textContent = "正在发送到 Discord…";
  try {
    await api(`/api/projects/${project.id}/publish`, {
      method: "POST",
      body: JSON.stringify({ guild_id: guildId, channel_id: channelId }),
    });
    toast("项目公告已发布到 Discord。");
    projectDashboard.activeId = String(project.id);
    await loadProjectAnnouncements();
  } finally {
    $("publishProjectBtn").disabled = false;
  }
}

function wireProjectAnnouncements() {
  $("scrapeProjectsBtn").addEventListener("click", () => runAction("检查 Gra-VT 项目", openProjectRefreshDialog));
  $("confirmProjectRefreshBtn").addEventListener("click", () => runAction("更新选中项目", refreshSelectedProjects));
  $("selectNewProjectsBtn").addEventListener("click", () => {
    $("projectRefreshList").querySelectorAll("input[data-refresh-index]").forEach((input) => {
      const project = projectDashboard.discovered[Number(input.dataset.refreshIndex)];
      input.checked = !project?.known;
    });
  });
  $("selectAllProjectsBtn").addEventListener("click", () => $("projectRefreshList").querySelectorAll("input[data-refresh-index]").forEach((input) => { input.checked = true; }));
  $("selectNoProjectsBtn").addEventListener("click", () => $("projectRefreshList").querySelectorAll("input[data-refresh-index]").forEach((input) => { input.checked = false; }));
  ["closeProjectRefreshBtn", "cancelProjectRefreshBtn"].forEach((id) => $(id).addEventListener("click", () => $("projectRefreshDialog").close()));
  $("projectGuild").addEventListener("change", async () => {
    await loadProjectChannels($("projectGuild").value);
    if (projectDashboard.activeId) selectProject(projectDashboard.activeId);
  });
  $("saveProjectChannelBtn").addEventListener("click", () => runAction("保存公告频道", async () => {
    const guildId = $("projectGuild").value;
    const channelId = $("projectChannel").value;
    if (!guildId || !channelId) throw new Error("请选择服务器和公告频道。");
    await api("/api/projects/settings/channel", { method: "PUT", body: JSON.stringify({ guild_id: guildId, channel_id: channelId }) });
    projectDashboard.channels[guildId] = channelId;
    toast("公告频道已保存。");
  }));
  $("saveProjectDraftBtn").addEventListener("click", () => runAction("保存草稿", saveProjectDraft));
  $("applyProjectTemplateBtn").addEventListener("click", () => runAction("套用公告模板", applyProjectAnnouncementTemplate));
  $("deleteProjectDraftBtn").addEventListener("click", () => runAction("删除项目草稿", deleteProjectDraft));
  $("deletePublishedProjectBtn").addEventListener("click", () => runAction("删除已发布公告", deletePublishedProject));
  $("summarizeProjectBtn").addEventListener("click", () => runAction("AI 整理", summarizeProjectDraft));
  $("publishProjectBtn").addEventListener("click", () => runAction("发布项目公告", publishProjectDraft));
  ["projectDraftTitle", "projectDraftBody", "projectDraftDate", "projectDraftImage", "projectDraftSource", "projectDraftIllustrator", "projectDraftFundingGoal", "projectDraftMinimumDonation", "projectDraftDonationUrl"].forEach((id) => $(id).addEventListener("input", renderProjectPreview));
  $("projectDraftRolePing").addEventListener("change", renderProjectPreview);
  $("saveProjectAISettingsBtn").addEventListener("click", () => runAction("保存 AI 设置", () => saveProjectAISettings(false)));
  $("clearProjectAIKeyBtn").addEventListener("click", () => runAction("移除 API Key", () => saveProjectAISettings(true)));
}
