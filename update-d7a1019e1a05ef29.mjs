const current = document.querySelector('meta[name="app-release"]')?.content
const stateKey = 'forward-update-position'
export const appVersion = current || '开发预览'

export function resumeView() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(stateKey))
    if (saved?.target !== current || saved.hash !== location.hash) return
    sessionStorage.removeItem(stateKey)
    return saved.view
  } catch {}
}

export function watchRelease(capture, safe) {
  if (!current) return
  let checking = false
  let lastCheck = 0
  async function check() {
    if (document.hidden || checking || !safe() || Date.now() - lastCheck < 1500) return
    checking = true
    lastCheck = Date.now()
    const options = {cache:'no-store', credentials:'omit', redirect:'error', signal:AbortSignal.timeout(12000)}
    try {
      const response = await fetch('./release.json',options)
      if (!response.ok) return
      const release = await response.json()
      if (release.schema !== 1 || !/^[a-f0-9]{16}$/.test(release.id) || release.id === current) return
      if (sessionStorage.getItem('forward-attempt') === release.id) return
      const url = new URL(location.href)
      url.searchParams.set('release',release.id)
      const html = await fetch(url,options)
      if (!html.ok || !(await html.text()).includes('name="app-release" content="'+release.id+'"')) return
      if (!Array.isArray(release.files) || release.files.length < 4 || release.files.length > 15) return
      await Promise.all(release.files.map(async file => {
        if (!/^[a-z0-9.-]+$/.test(file.name) || !/^[a-f0-9]{64}$/.test(file.hash)) throw Error()
        const asset = await fetch('./'+file.name,options)
        if (!asset.ok) throw Error()
        const digest = await crypto.subtle.digest('SHA-256',await asset.arrayBuffer())
        if (Array.from(new Uint8Array(digest), b=>b.toString(16).padStart(2,'0')).join('') !== file.hash) throw Error()
      }))
      if (!safe() || document.hidden) return
      sessionStorage.setItem(stateKey,JSON.stringify({target:release.id,hash:location.hash,view:capture()}))
      sessionStorage.setItem('forward-attempt',release.id)
      location.replace(url)
    } catch {} finally { checking=false }
  }
  for (const event of ['pageshow','online','focus']) window.addEventListener(event,check)
  document.addEventListener('visibilitychange',check)
  document.addEventListener('focusout',()=>setTimeout(check,1800))
  setInterval(check,60000)
  check()
}
