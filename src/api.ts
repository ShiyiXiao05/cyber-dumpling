import type { Action } from './game'
export const api = import.meta.env.VITE_API_URL as string | undefined
export const loginEnabled = Boolean(api) && import.meta.env.VITE_GITHUB_LOGIN === 'true'
export type User = { login: string; id: number }
export type Row = User & { rank: number; score: number; count: number }
export type Board = { leaders: Row[]; me: Row | null }
export type Submission = { id: string; actions: Action[] }
export async function request<T>(path: string, data?: unknown): Promise<T> {
  if (!api) throw Error('线上服务尚未连接，暂时可以游客身份游玩。')
  const token = sessionStorage.getItem('session')
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (data) headers['Content-Type'] = 'application/json'
  const response = await fetch(api + path, {
    headers,
    method: data ? 'POST' : 'GET',
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  })
  if (response.status === 401) sessionStorage.removeItem('session')
  if (!response.ok)
    throw Error(
      response.status === 401
        ? '请重新登录'
        : response.status === 400
          ? '本局记录未通过校验'
          : '连接失败，请稍后重试',
    )
  return response.json()
}
export function login() {
  if (!api) return
  const state = crypto.randomUUID()
  sessionStorage.setItem('loginState', state)
  location.assign(api + '/login?state=' + state)
}
export function acceptLogin() {
  if (!location.hash) return
  const hash = new URLSearchParams(location.hash.slice(1))
  history.replaceState(null, '', location.pathname)
  if (
    hash.has('state') &&
    hash.get('state') === sessionStorage.getItem('loginState') &&
    hash.get('session')
  ) {
    sessionStorage.setItem('session', hash.get('session')!)
  }
  sessionStorage.removeItem('loginState')
}
