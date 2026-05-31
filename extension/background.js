importScripts("config.js")

const SESSION_KEY = "tempo_session"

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

async function getSession() {
  const stored = await chrome.storage.local.get(SESSION_KEY)
  return stored[SESSION_KEY] || null
}

async function supabaseFetch(path, options = {}) {
  const session = await getSession()
  if (!session || !configReady()) throw new Error("Not signed in")

  const response = await fetch(`${self.TEMPO_SUPABASE.url}${path}`, {
    ...options,
    headers: {
      apikey: self.TEMPO_SUPABASE.anonKey,
      Authorization: `Bearer ${session.access_token}`,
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

async function refreshBadge() {
  try {
    const rows = await supabaseFetch(
      "/rest/v1/time_entries?select=id,started_at,seconds&is_running=eq.true&limit=1"
    )
    const running = rows?.[0]

    if (!running) {
      await chrome.action.setBadgeText({ text: "" })
      return
    }

    const elapsed =
      Number(running.seconds || 0) +
      Math.max(0, Math.floor((Date.now() - new Date(running.started_at).getTime()) / 1000))
    const hours = Math.floor(elapsed / 3600)
    const minutes = Math.floor((elapsed % 3600) / 60)
    await chrome.action.setBadgeBackgroundColor({ color: "#0ea5e9" })
    await chrome.action.setBadgeText({
      text: hours > 0 ? `${hours}h` : `${minutes}m`,
    })
  } catch {
    await chrome.action.setBadgeText({ text: "" })
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("tempo-badge", { periodInMinutes: 1 })
  refreshBadge()
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "tempo-badge") refreshBadge()
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "tempo-refresh-badge") {
    refreshBadge().then(() => sendResponse({ ok: true }))
    return true
  }
  return false
})
