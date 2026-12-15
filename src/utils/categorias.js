const CATEGORIAS_PADRAO = [
  'Alimentação',
  'Moradia',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
  'Salário',
  'Freelance',
  'Outros',
]

export function obterCategoriasDisponiveis(orcamentos = [], categoriasExtras = []) {
  const mapaNormalizado = new Map()

  const adicionar = (nome) => {
    if (!nome || typeof nome !== 'string') return
    const limpo = nome.trim()
    if (!limpo) return
    const chave = limpo.toLowerCase()
    if (!mapaNormalizado.has(chave)) {
      mapaNormalizado.set(chave, limpo)
    }
  }

  CATEGORIAS_PADRAO.forEach(adicionar)
  orcamentos.forEach((orc) => adicionar(orc?.categoria))
  categoriasExtras.forEach(adicionar)

  const todas = Array.from(mapaNormalizado.values())
  const semOutros = todas
    .filter((cat) => cat.toLowerCase() !== 'outros')
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }))

  const temOutros = todas.some((cat) => cat.toLowerCase() === 'outros')

  return temOutros ? [...semOutros, 'Outros'] : semOutros
}