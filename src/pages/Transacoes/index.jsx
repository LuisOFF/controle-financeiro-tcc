import { useState, useMemo } from 'react'
import {
  Plus, TrendingUp, TrendingDown, X, SquarePen, Trash2,
  ArrowUpDown, ArrowUp, ArrowDown, Calendar, RotateCcw
} from 'lucide-react'
import { useFinance } from '../../context/FinanceContext'
import { obterCategoriasDisponiveis } from '../../utils/categorias'
import SeletorCategoriaBusca from '../../components/SeletorCategoriaBusca'
import SeletorMes from '../../components/SeletorMes'
import './Transacoes.css'

function hojeLocalISO() {
  const d = new Date()
  const ano = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

function formatarMesInput(date) {
  const ano = date.getFullYear()
  const mes = String(date.getMonth() + 1).padStart(2, '0')
  return `${ano}-${mes}`
}

function obterIntervaloPadrao() {
  const hoje = new Date()
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1)
  return {
    inicio: formatarMesInput(inicio),
    fim: formatarMesInput(hoje),
  }
}

function normalizarAnoMes(dataStr) {
  if (!dataStr || typeof dataStr !== 'string') return null
  const match = dataStr.trim().match(/^(\d{2,4})-(\d{2})/)
  if (!match) return null

  let ano = Number(match[1])
  const mes = Number(match[2])
  if (mes < 1 || mes > 12) return null

  if (ano < 100) ano += 2000
  if (ano < 1970 || ano > 2100) return null

  return `${ano}-${String(mes).padStart(2, '0')}`
}

function chaveDataOrdenacao(dataStr) {
  if (!dataStr || typeof dataStr !== 'string') return ''
  const isoMatch = dataStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`

  const brMatch = dataStr.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`

  return dataStr.trim()
}

function parsearValor(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : 0
  if (!valor) return 0

  const limpo = String(valor)
    .replace(/\s+/g, '')
    .replace(/^R\$/i, '')
    .trim()

  if (limpo.includes(',')) {
    const normalizado = limpo.replace(/\./g, '').replace(',', '.')
    const num = Number(normalizado)
    return Number.isFinite(num) ? num : 0
  }

  const num = Number(limpo)
  return Number.isFinite(num) ? num : 0
}

function criarVazio() {
  return {
    desc: '',
    tipo: 'despesa',
    categoria: 'Alimentação',
    novaCategoria: '',
    valor: '',
    data: hojeLocalISO(),
  }
}

export default function Transacoes() {
  const finance = useFinance()
  const {
    transacoes, orcamentos, adicionarTransacao, atualizarTransacao, removerTransacao,
    loading
  } = finance

  const padrao = useMemo(() => obterIntervaloPadrao(), [])
  const [filtro, setFiltro]           = useState('todas')
  const [preset, setPreset]           = useState('6m')
  const [mesInicio, setMesInicio]     = useState(padrao.inicio)
  const [mesFim, setMesFim]           = useState(padrao.fim)
  const [ordenarPor, setOrdenarPor]     = useState('data')
  const [ordemDirecao, setOrdemDirecao] = useState('desc')
  const [modalAberto, setModalAberto] = useState(false)
  const [modoModal, setModoModal]     = useState('form') // 'form' | 'excluir'
  const [editandoId, setEditandoId]   = useState(null)
  const [itemExcluir, setItemExcluir] = useState(null)
  const [form, setForm]               = useState(criarVazio)
  const [erro, setErro]               = useState('')
  const [salvando, setSalvando]       = useState(false)

  const categoriasDisponiveis = useMemo(
    () => obterCategoriasDisponiveis(orcamentos, [form.categoria]),
    [orcamentos, form.categoria]
  )

  const categoriasComOrcamento = useMemo(
    () => (orcamentos || []).map(o => o.categoria).filter(Boolean),
    [orcamentos]
  )

  const transacoesNoPeriodo = useMemo(() => {
    return transacoes.filter(t => {
      const anoMes = normalizarAnoMes(t.data)
      if (!anoMes) return false
      if (mesInicio && anoMes < mesInicio) return false
      if (mesFim && anoMes > mesFim) return false
      return true
    })
  }, [transacoes, mesInicio, mesFim])

  const receitasPeriodo = useMemo(() => {
    return transacoesNoPeriodo
      .filter(t => t.tipo === 'receita')
      .reduce((acc, t) => acc + parsearValor(t.valor), 0)
  }, [transacoesNoPeriodo])

  const despesasPeriodo = useMemo(() => {
    return transacoesNoPeriodo
      .filter(t => t.tipo === 'despesa')
      .reduce((acc, t) => acc + parsearValor(t.valor), 0)
  }, [transacoesNoPeriodo])

  const saldoPeriodo = useMemo(() => {
    if (transacoesNoPeriodo.length === 0) return 0
    return receitasPeriodo - despesasPeriodo
  }, [transacoesNoPeriodo.length, receitasPeriodo, despesasPeriodo])

  const transacoesFiltradas = useMemo(() => {
    const base = filtro === 'todas'
      ? transacoesNoPeriodo
      : transacoesNoPeriodo.filter(t => t.tipo === filtro)

    const fator = ordemDirecao === 'asc' ? 1 : -1

    return [...base].sort((a, b) => {
      let comparacao = 0

      if (ordenarPor === 'valor') {
        comparacao = Math.abs(parsearValor(a.valor)) - Math.abs(parsearValor(b.valor))
      } else if (ordenarPor === 'data') {
        comparacao = chaveDataOrdenacao(a.data).localeCompare(chaveDataOrdenacao(b.data))
      } else {
        const strA = String(a[ordenarPor] || '').toLowerCase()
        const strB = String(b[ordenarPor] || '').toLowerCase()
        comparacao = strA.localeCompare(strB, 'pt-BR')
      }

      if (comparacao !== 0) return comparacao * fator
      return Number(b.id || 0) - Number(a.id || 0)
    })
  }, [transacoesNoPeriodo, filtro, ordenarPor, ordemDirecao])

  if (loading) {
    return (
      <div className="transacoes-page" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Carregando transações...
      </div>
    )
  }

  function handleOrdenarColuna(coluna) {
    if (ordenarPor === coluna) {
      setOrdemDirecao(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setOrdenarPor(coluna)
      setOrdemDirecao(coluna === 'data' || coluna === 'valor' ? 'desc' : 'asc')
    }
  }

  function renderIconeOrdenacao(coluna) {
    if (ordenarPor !== coluna) {
      return <ArrowUpDown size={13} style={{ opacity: 0.55, flexShrink: 0 }} />
    }
    return ordemDirecao === 'asc'
      ? <ArrowUp size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />
      : <ArrowDown size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />
  }

  function aplicarPreset(tipo) {
    const hoje = new Date()
    setPreset(tipo)

    if (tipo === '6m') {
      const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1)
      setMesInicio(formatarMesInput(inicio))
      setMesFim(formatarMesInput(hoje))
    } else if (tipo === '12m') {
      const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - 11, 1)
      setMesInicio(formatarMesInput(inicio))
      setMesFim(formatarMesInput(hoje))
    }
  }

  function handleAlterarInicio(valor) {
    setPreset('personalizado')
    setMesInicio(valor)
    if (valor && mesFim && valor > mesFim) {
      setMesFim(valor)
    }
  }

  function handleAlterarFim(valor) {
    setPreset('personalizado')
    setMesFim(valor)
    if (valor && mesInicio && valor < mesInicio) {
      setMesInicio(valor)
    }
  }

  function abrirModalNova() {
    setModoModal('form')
    setEditandoId(null)
    setItemExcluir(null)
    setForm(criarVazio())
    setErro('')
    setModalAberto(true)
  }

  function abrirModalEditar(t) {
    setModoModal('form')
    setEditandoId(t.id)
    setItemExcluir(null)
    setForm({
      desc: t.desc || '',
      tipo: t.tipo || 'despesa',
      categoria: t.categoria || 'Outros',
      novaCategoria: '',
      valor: String(t.valor ?? ''),
      data: t.data ? t.data.slice(0, 10) : hojeLocalISO(),
    })
    setErro('')
    setModalAberto(true)
  }

  function abrirModalExcluir(t) {
    setModoModal('excluir')
    setEditandoId(null)
    setItemExcluir(t)
    setErro('')
    setModalAberto(true)
  }

  function fecharModal() {
    setModalAberto(false)
    setModoModal('form')
    setEditandoId(null)
    setItemExcluir(null)
    setForm(criarVazio())
    setErro('')
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErro('')
  }

  async function criarOrcamentoSeNecessario(categoriaNome, valorNum, tipoTransacao) {
    if (tipoTransacao !== 'despesa') return
    const jaExiste = (orcamentos || []).some(
      o => String(o?.categoria || '').trim().toLowerCase() === categoriaNome.trim().toLowerCase()
    )
    if (jaExiste) return

    const criarFn = finance.adicionarOrcamento || finance.criarOrcamento || finance.salvarOrcamento
    if (typeof criarFn === 'function') {
      await criarFn({
        categoria: categoriaNome,
        limite: valorNum,
        valor: valorNum,
        mes: form.data ? form.data.slice(0, 7) : undefined,
      })
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const ehOutros = String(form.categoria || '').trim().toLowerCase() === 'outros'
    const categoriaFinal = ehOutros ? form.novaCategoria.trim() : form.categoria

    if (!form.desc || !form.valor || !form.data) {
      setErro('Preencha todos os campos com uma data válida.')
      return
    }
    if (ehOutros && !categoriaFinal) {
      setErro('Informe a descrição/nome da categoria para "Outros".')
      return
    }

    const valorNum = parseFloat(form.valor)
    const payload = {
      desc: form.desc,
      tipo: form.tipo,
      categoria: categoriaFinal,
      valor: valorNum,
      data: form.data,
    }

    try {
      setSalvando(true)
      if (ehOutros) {
        await criarOrcamentoSeNecessario(categoriaFinal, valorNum, form.tipo)
      }
      if (editandoId) {
        await atualizarTransacao(editandoId, payload)
      } else {
        await adicionarTransacao(payload)
      }
      fecharModal()
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  async function handleConfirmarExclusao() {
    if (!itemExcluir) return
    try {
      setSalvando(true)
      setErro('')
      await removerTransacao(itemExcluir.id)
      fecharModal()
    } catch (err) {
      setErro(err.message || 'Erro ao excluir transação.')
    } finally {
      setSalvando(false)
    }
  }

  function formatarValor(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  function formatarData(data) {
    if (!data) return ''
    return data.split('-').reverse().join('/')
  }

  const estiloColunaBtn = {
    background: 'none',
    border: 'none',
    padding: 0,
    font: 'inherit',
    color: 'inherit',
    textTransform: 'inherit',
    letterSpacing: 'inherit',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    cursor: 'pointer',
  }

  const ehOutrosSelecionado = String(form.categoria || '').trim().toLowerCase() === 'outros'

  return (
    <div className="transacoes-page">
      <div className="resumo-grid">
        <div className="resumo-card green">
          <TrendingUp size={20} />
          <div>
            <span>Receitas</span>
            <strong>{formatarValor(receitasPeriodo)}</strong>
          </div>
        </div>
        <div className="resumo-card red">
          <TrendingDown size={20} />
          <div>
            <span>Despesas</span>
            <strong>{formatarValor(despesasPeriodo)}</strong>
          </div>
        </div>
        <div className={`resumo-card ${saldoPeriodo >= 0 ? 'blue' : 'red'}`}>
          <div>
            <span>Saldo</span>
            <strong>{formatarValor(saldoPeriodo)}</strong>
          </div>
        </div>
      </div>

      <div
        className="transacoes-filtro-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          background: 'var(--bg-card)',
          borderRadius: 12,
          padding: '12px 16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`filtro-btn ${preset === '6m' ? 'ativo' : ''}`}
            onClick={() => aplicarPreset('6m')}
          >
            Últimos 6 meses
          </button>
          <button
            type="button"
            className={`filtro-btn ${preset === '12m' ? 'ativo' : ''}`}
            onClick={() => aplicarPreset('12m')}
          >
            Últimos 12 meses
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <Calendar size={15} style={{ color: 'var(--text-muted)' }} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
            <span>De</span>
            <SeletorMes
              value={mesInicio}
              max={mesFim || undefined}
              onChange={handleAlterarInicio}
              ariaLabel="Mês inicial"
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
            <span>Até</span>
            <SeletorMes
              value={mesFim}
              min={mesInicio || undefined}
              onChange={handleAlterarFim}
              ariaLabel="Mês final"
            />
          </label>
          {preset !== '6m' && (
            <button
              type="button"
              className="filtro-btn"
              onClick={() => aplicarPreset('6m')}
              title="Voltar para os últimos 6 meses"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <RotateCcw size={14} />
              Resetar
            </button>
          )}
        </div>
      </div>

      <div className="acoes-bar">
        <div className="filtros">
          {['todas', 'receita', 'despesa'].map(f => (
            <button
              key={f}
              type="button"
              className={`filtro-btn ${filtro === f ? 'ativo' : ''}`}
              onClick={() => setFiltro(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <button type="button" className="btn-nova" onClick={abrirModalNova}>
          <Plus size={18} />
          Nova transação
        </button>
      </div>

      <div className="tabela-card">
        <div className="tabela-header">
          <button type="button" style={estiloColunaBtn} onClick={() => handleOrdenarColuna('desc')}>
            <span>Descrição</span>
            {renderIconeOrdenacao('desc')}
          </button>
          <button type="button" style={estiloColunaBtn} onClick={() => handleOrdenarColuna('categoria')}>
            <span>Categoria</span>
            {renderIconeOrdenacao('categoria')}
          </button>
          <button type="button" style={estiloColunaBtn} onClick={() => handleOrdenarColuna('data')}>
            <span>Data</span>
            {renderIconeOrdenacao('data')}
          </button>
          <button type="button" style={estiloColunaBtn} onClick={() => handleOrdenarColuna('valor')}>
            <span>Valor</span>
            {renderIconeOrdenacao('valor')}
          </button>
          <span></span>
        </div>
        {transacoesFiltradas.length === 0 ? (
          <div className="tabela-vazia">Nenhuma transação encontrada.</div>
        ) : (
          transacoesFiltradas.map(t => (
            <div key={t.id} className="tabela-row">
              <span className="t-desc">
                <div className={`tipo-dot ${t.tipo}`} />
                {t.desc}
              </span>
              <span className="t-cat">{t.categoria}</span>
              <span className="t-data">{formatarData(t.data)}</span>
              <span className={`t-valor ${t.tipo}`}>
                {t.tipo === 'receita' ? '+' : '-'}{formatarValor(t.valor)}
              </span>
              <div className="tx-acoes-row">
                <button
                  type="button"
                  className="btn-editar-tx"
                  onClick={() => abrirModalEditar(t)}
                  title="Editar transação"
                >
                  <SquarePen size={15} />
                </button>
                <button
                  type="button"
                  className="btn-remover"
                  onClick={() => abrirModalExcluir(t)}
                  title="Excluir transação"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {modalAberto && (
        <div className="modal-overlay" onClick={fecharModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {modoModal === 'excluir'
                  ? 'Excluir transação'
                  : editandoId
                    ? 'Editar transação'
                    : 'Nova transação'}
              </h3>
              <button type="button" className="modal-fechar" onClick={fecharModal}>
                <X size={20} />
              </button>
            </div>

            {modoModal === 'excluir' ? (
              <div className="modal-form">
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Tem certeza que deseja excluir esta transação? Essa ação não poderá ser desfeita.
                </p>
                {itemExcluir && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 8,
                      background: 'var(--bg-muted)',
                      border: '1px solid var(--border-color)',
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                    }}
                  >
                    {itemExcluir.desc} — {formatarValor(Number(itemExcluir.valor || 0))}
                  </div>
                )}

                {erro && <div className="form-erro">{erro}</div>}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <button
                    type="button"
                    className="tipo-btn"
                    onClick={fecharModal}
                    disabled={salvando}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn-salvar"
                    style={{ background: '#ef4444', color: '#ffffff' }}
                    onClick={handleConfirmarExclusao}
                    disabled={salvando}
                  >
                    {salvando ? 'Excluindo...' : 'Excluir'}
                  </button>
                </div>
              </div>
            ) : (
              <form className="modal-form" onSubmit={handleSubmit}>
                <div className="tipo-toggle">
                  <button
                    type="button"
                    className={`tipo-btn ${form.tipo === 'despesa' ? 'ativo-red' : ''}`}
                    onClick={() => setForm({ ...form, tipo: 'despesa' })}
                  >
                    <TrendingDown size={16} /> Despesa
                  </button>
                  <button
                    type="button"
                    className={`tipo-btn ${form.tipo === 'receita' ? 'ativo-green' : ''}`}
                    onClick={() => setForm({ ...form, tipo: 'receita' })}
                  >
                    <TrendingUp size={16} /> Receita
                  </button>
                </div>
                <div className="form-group">
                  <label>Descrição</label>
                  <input name="desc" placeholder="Ex: Supermercado" value={form.desc} onChange={handleChange} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Valor (R$)</label>
                    <input name="valor" type="number" placeholder="0,00" min="0" step="0.01" value={form.valor} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label>Data</label>
                    <SeletorMes
                      modo="dia"
                      value={form.data}
                      onChange={(novaData) => {
                        setForm({ ...form, data: novaData })
                        setErro('')
                      }}
                      ariaLabel="Data da transação"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Categoria</label>
                  <SeletorCategoriaBusca
                    value={form.categoria}
                    onChange={(cat) => {
                      setForm({
                        ...form,
                        categoria: cat,
                        novaCategoria: String(cat).trim().toLowerCase() === 'outros' ? form.novaCategoria : '',
                      })
                      setErro('')
                    }}
                    categorias={categoriasDisponiveis}
                    categoriasComOrcamento={categoriasComOrcamento}
                  />
                </div>
                {ehOutrosSelecionado && (
                  <div className="form-group">
                    <label>Descrição da categoria (Outros)</label>
                    <input
                      name="novaCategoria"
                      placeholder="Ex: Veterinário, Peças, Assinaturas..."
                      value={form.novaCategoria}
                      onChange={handleChange}
                    />
                    {form.tipo === 'despesa' && (
                      <small style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        Será criado um orçamento com limite igual ao valor da despesa (100%).
                      </small>
                    )}
                  </div>
                )}
                {erro && <div className="form-erro">{erro}</div>}
                <button type="submit" className="btn-salvar" disabled={salvando}>
                  {salvando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Salvar transação'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}