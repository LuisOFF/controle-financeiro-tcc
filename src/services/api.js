const BASE_URL = 'http://localhost:3333'

async function request(path, options = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const texto = await res.text()
  let data = null
  try {
    data = texto ? JSON.parse(texto) : null
  } catch {
    throw new Error(texto || `Erro HTTP ${res.status}`)
  }

  if (!res.ok) throw new Error(data?.erro || 'Erro na requisição')
  return data
}

export const api = {
  post:   (path, body) => request(path, { method: 'POST',   body: JSON.stringify(body) }),
  get:    (path)       => request(path, { method: 'GET' }),
  put:    (path, body) => request(path, { method: 'PUT',    body: JSON.stringify(body) }),
  delete: (path)       => request(path, { method: 'DELETE' }),
}