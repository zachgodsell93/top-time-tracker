const SESSION_KEY = "tempo_session"
const state = {
  projectTasks: [],
  projects: [],
  running: null,
  session: null,
  tasks: [],
}

const $ = (id) => document.getElementById(id)

function configReady() {
  const config = self.TEMPO_SUPABASE
  return (
    config &&
    config.url &&
    config.anonKey &&
    !config.url.includes("REPLACE_WITH") &&
    !config.anonKey.includes("REPLACE_WITH")
  )
}

function setStatus(text) {
  $("status").textContent = text
}

function show(id, visible) {
  $(id).classList.toggle("hidden", !visible)
}

function clock(seconds) {
  const safe = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const remaining = safe % 60
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`
    : `${minutes}:${String(remaining).padStart(2, "0")}`
}

async function getStoredSession() {
  const stored = await chrome.storage.local.get(SESSION_KEY)
  state.session = stored[SESSION_KEY] || null
  return state.session
}

async function setStoredSession(session) {
  state.session = session
  await chrome.storage.local.set({ [SESSION_KEY]: session })
}

async function clearSession() {
  state.session = null
  await chrome.storage.local.remove(SESSION_KEY)
}

async function api(path, options = {}) {
  if (!state.session) throw new Error("Not signed in")
  const response = await fetch(`${self.TEMPO_SUPABASE.url}${path}`, {
    ...options,
    headers: {
      apikey: self.TEMPO_SUPABASE.anonKey,
      Authorization: `Bearer ${state.session.access_token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(options.headers || {}),
    },
  })

  if (!response.ok) {
    throw new Error(await response.text())
  }

  if (response.status === 204) return null
  return response.json()
}

async function login(email, password) {
  const response = await fetch(
    `${self.TEMPO_SUPABASE.url}/auth/v1/token?grant_type=password`,
    {
      body: JSON.stringify({ email, password }),
      headers: {
        apikey: self.TEMPO_SUPABASE.anonKey,
        "Content-Type": "application/json",
      },
      method: "POST",
    }
  )

  if (!response.ok) throw new Error("Sign in failed")
  await setStoredSession(await response.json())
}

async function loadData() {
  const [projects, projectTasks, runningRows] = await Promise.all([
    api("/rest/v1/projects?select=id,name,code,color,client_id,default_hourly_rate,billing_type,is_billable_default,clients(name)&archived=eq.false&order=name.asc"),
    api("/rest/v1/project_tasks?select=id,project_id,task_id,hourly_rate,is_billable,tasks(id,name,default_hourly_rate,is_billable_default)"),
    api("/rest/v1/time_entries?select=*,projects(name,code,clients(name)),tasks(name)&is_running=eq.true&limit=1"),
  ])

  state.projects = projects || []
  state.projectTasks = projectTasks || []
  state.running = runningRows?.[0] || null
  renderTimer()
}

function projectName(project) {
  const client = project.clients?.name ? `${project.clients.name} -> ` : ""
  const code = project.code ? `[${project.code}] ` : ""
  return `${client}${code}${project.name}`
}

function renderSelects() {
  const projectSelect = $("project-select")
  projectSelect.innerHTML = ""
  state.projects.forEach((project) => {
    const option = document.createElement("option")
    option.value = project.id
    option.textContent = projectName(project)
    projectSelect.append(option)
  })
  renderTaskSelect()
}

function renderTaskSelect() {
  const projectId = $("project-select").value
  const taskSelect = $("task-select")
  taskSelect.innerHTML = ""
  state.projectTasks
    .filter((link) => link.project_id === projectId && link.tasks)
    .forEach((link) => {
      const option = document.createElement("option")
      option.value = link.task_id
      option.textContent = link.tasks.name
      taskSelect.append(option)
    })
}

function runningElapsed() {
  if (!state.running?.started_at) return 0
  return (
    Number(state.running.seconds || 0) +
    Math.max(0, Math.floor((Date.now() - new Date(state.running.started_at).getTime()) / 1000))
  )
}

function renderTimer() {
  const signedIn = Boolean(state.session)
  show("login-form", !signedIn)
  show("logout-button", signedIn)

  if (!signedIn) {
    show("timer-form", false)
    show("running-view", false)
    setStatus("Signed out")
    return
  }

  if (state.running) {
    show("timer-form", false)
    show("running-view", true)
    $("running-project").textContent = state.running.projects
      ? projectName(state.running.projects)
      : "Project"
    $("running-task").textContent = state.running.tasks?.name || "Task"
    $("running-clock").textContent = clock(runningElapsed())
    setStatus("Timer running")
    return
  }

  show("timer-form", true)
  show("running-view", false)
  renderSelects()
  setStatus("Ready")
}

async function resolveDefaults(projectId, taskId) {
  const project = state.projects.find((item) => item.id === projectId)
  const link = state.projectTasks.find(
    (item) => item.project_id === projectId && item.task_id === taskId
  )
  const task = link?.tasks
  const isBillable =
    project?.billing_type !== "non_billable" &&
    (link?.is_billable ?? task?.is_billable_default ?? project?.is_billable_default ?? true)
  const rate = isBillable
    ? Number(link?.hourly_rate ?? task?.default_hourly_rate ?? project?.default_hourly_rate ?? 0)
    : 0
  return { isBillable, rate }
}

async function startTimer() {
  const projectId = $("project-select").value
  const taskId = $("task-select").value
  if (!projectId || !taskId) return
  const defaults = await resolveDefaults(projectId, taskId)
  const today = new Date().toISOString().slice(0, 10)
  const startedAt = new Date().toISOString()

  const rows = await api("/rest/v1/time_entries", {
    body: JSON.stringify({
      hourly_rate_snapshot: defaults.rate,
      is_billable: defaults.isBillable,
      is_running: true,
      notes: $("notes").value || null,
      project_id: projectId,
      seconds: 0,
      spent_date: today,
      started_at: startedAt,
      task_id: taskId,
      user_id: state.session.user.id,
    }),
    method: "POST",
  })

  state.running = rows?.[0] || null
  await chrome.runtime.sendMessage({ type: "tempo-refresh-badge" })
  renderTimer()
}

async function stopTimer() {
  if (!state.running) return
  const elapsed = runningElapsed()
  await api(`/rest/v1/time_entries?id=eq.${state.running.id}`, {
    body: JSON.stringify({
      ended_at: new Date().toISOString(),
      is_running: false,
      seconds: elapsed,
    }),
    method: "PATCH",
  })
  state.running = null
  await chrome.runtime.sendMessage({ type: "tempo-refresh-badge" })
  renderTimer()
}

async function init() {
  if (!configReady()) {
    show("offline", true)
    show("login-form", false)
    setStatus("Configuration needed")
    return
  }

  await getStoredSession()
  if (state.session) {
    try {
      await loadData()
    } catch {
      await clearSession()
      renderTimer()
    }
  } else {
    renderTimer()
  }
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault()
  const data = new FormData(event.currentTarget)
  try {
    setStatus("Signing in")
    await login(data.get("email"), data.get("password"))
    await loadData()
  } catch (error) {
    setStatus(error.message || "Sign in failed")
  }
})

$("project-select").addEventListener("change", renderTaskSelect)
$("start-button").addEventListener("click", startTimer)
$("stop-button").addEventListener("click", stopTimer)
$("cancel-button").addEventListener("click", () => {
  $("notes").value = ""
})
$("logout-button").addEventListener("click", async () => {
  await clearSession()
  await chrome.runtime.sendMessage({ type: "tempo-refresh-badge" })
  renderTimer()
})

setInterval(() => {
  $("clock").textContent = "0:00"
  if (state.running) $("running-clock").textContent = clock(runningElapsed())
}, 1000)

init()
