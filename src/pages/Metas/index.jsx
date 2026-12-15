import { useState } from 'react'
import { Plus, SquarePen, Target, Trash2, X } from 'lucide-react'
import { useFinance } from '../../context/FinanceContext'
import './Metas.css'

const icones  = ['🎯','✈️','🛡️','💻','📚','🏠','🚗','💍','🎓','💪','🎮','🌍']
const cores   = ['#4ade80','#60a5fa','#c084fc','#fb923c','#f472b6','#facc15','#f87171','#34d399']
const vazio   = { nome: '', objetivo: '', atual: '', icone: '🎯', cor: '#4ade80' }

export default function Metas() {
  const { metas, adicionarMeta, atualizarMeta, removerMeta, loading } = useFinance()
  const [modalAberto, setModalAberto]     = useState(false)
  const [editandoId, setEditandoId]       = useState(null)
  const [modalDeposito, setModalDeposito] = useState(null)
  const [metaExcluir, setMetaExcluir]     = useState(null)
  const [form, setForm]                   = useState(vazio)
  const [deposito, setDeposito]           = useState('')
  const [erro, setErro]                   = useState('')
  const [salvando, setSalvando]           = useState(false)
  const [excluindo, setExcluindo]         = useState(false)

  if (loading) {
    return (
      <div className="metas-page" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Carregando metas...
      </div>
    )
  }

  const totalObjetivo   = metas.reduce((acc, m) => acc + Number(m.objetivo || 0), 0)
  const totalAtual      = metas.reduce((acc, m) => acc + Number(m.atual || 0), 0)
  const metasConcluidas = metas.filter(m => Number(m.atual || 0) >= Number(m.objetivo || 0)).length

  function abrirNova() {
    setEditandoId(null)
    setForm(vazio)
    setErro('')
    setModalAberto(true)
  }

  function abrirEditar(meta) {
    setEditandoId(meta.id)
    setForm({
      nome: meta.nome || '',
      objetivo: String(meta.objetivo ?? ''),
      atual: String(meta.atual ?? ''),
      icone: meta.icone || '🎯',
      cor: meta.cor || '#4ade80',
    })
    setErro('')
    setModalAberto(true)
  }

  function fecharModal() {
    setModalAberto(false)
    setEditandoId(null)
    setForm(vazio)
    setErro('')
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErro('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.nome || !form.objetivo) {
      setErro('Preencha nome e valor objetivo.')
      return
    }
    try {
      setSalvando(true)
      setErro('')
      const payload = {
        nome: form.nome,
        objetivo: parseFloat(form.objetivo),
        atual: parseFloat(form.atual) || 0,
        icone: form.icone,
        cor: form.cor,
      }

      if (editandoId) {
        await atualizarMeta(editandoId, payload)
      } else {
        await adicionarMeta(payload)
      }
      fecharModal()
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  async function handleDeposito(e) {
    e.preventDefault()
    if (!modalDeposito || !deposito || parseFloat(deposito) <= 0) return
    try {
      setSalvando(true)
      setErro('')
      const novoAtual = Math.min(
        Number(modalDeposito.atual || 0) + parseFloat(deposito),
        Number(modalDeposito.objetivo || 0)
      )
      await atualizarMeta(modalDeposito.id, { atual: novoAtual })
      setDeposito('')
      setModalDeposito(null)
    } catch (err) {
      setErro(err.message || 'Erro ao depositar na meta.')
    } finally {
      setSalvando(false)
    }
  }

  async function handleConfirmarExclusao() {
    if (!metaExcluir || excluindo) return
    try {
      setExcluindo(true)
      setErro('')
      await removerMeta(metaExcluir.id)
      setMetaExcluir(null)
    } catch (err) {
      setErro(err.message || 'Erro ao excluir meta.')
    } finally {
      setExcluindo(false)
    }
  }

  function formatarValor(v) {
    return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  function calcularPorcentagem(atual, objetivo) {
    if (!objetivo || objetivo <= 0) return 0
    return Math.min(Math.round((Number(atual || 0) / Number(objetivo)) * 100), 100)
  }

  return (
    <div className="metas-page">
      <div className="metas-resumo">
        <div className="resumo-item">
          <span>Total de metas</span>
          <strong>{metas.length}</strong>
        </div>
        <div className="resumo-divider" />
        <div className="resumo-item">
          <span>Metas concluídas</span>
          <strong className="verde">{metasConcluidas}</strong>
        </div>
        <div className="resumo-divider" />
        <div className="resumo-item">
          <span>Total acumulado</span>
          <strong>{formatarValor(totalAtual)}</strong>
        </div>
        <div className="resumo-divider" />
        <div className="resumo-item">
          <span>Total objetivado</span>
          <strong>{formatarValor(totalObjetivo)}</strong>
        </div>
        <button className="btn-nova-meta" onClick={abrirNova}>
          <Plus size={18} />
          Nova meta
        </button>
      </div>

      {metas.length === 0 ? (
        <div className="metas-vazio">
          <Target size={48} />
          <p>Nenhuma meta cadastrada ainda.</p>
          <button onClick={abrirNova}>Criar primeira meta</button>
        </div>
      ) : (
        <div className="metas-grid">
          {metas.map(meta => {
            const pct = calcularPorcentagem(meta.atual, meta.objetivo)
            const concluida = Number(meta.atual || 0) >= Number(meta.objetivo || 0)
            return (
              <div key={meta.id} className={`meta-card ${concluida ? 'concluida' : ''}`}>
                <div className="meta-card-header">
                  <div className="meta-icone" style={{ background: meta.cor + '22', color: meta.cor }}>
                    {meta.icone}
                  </div>
                  <div className="meta-info">
                    <h3>{meta.nome}</h3>
                    {concluida && <span className="badge-concluida">Concluída</span>}
                  </div>
                  <div className="meta-acoes">
                    <button
                      type="button"
                      className="btn-editar-meta"
                      onClick={() => abrirEditar(meta)}
                      title="Editar meta"
                    >
                      <SquarePen size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-remover-meta"
                      onClick={() => { setErro(''); setMetaExcluir(meta) }}
                      title="Excluir meta"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <div className="meta-valores">
                  <span>{formatarValor(meta.atual)}</span>
                  <span className="meta-objetivo">de {formatarValor(meta.objetivo)}</span>
                </div>
                <div className="meta-barra-bg">
                  <div className="meta-barra" style={{ width: `${pct}%`, background: meta.cor }} />
                </div>
                <div className="meta-footer">
                  <span className="meta-pct" style={{ color: meta.cor }}>{pct}%</span>
                  {!concluida && (
                    <button
                      className="btn-depositar"
                      style={{ borderColor: meta.cor, color: meta.cor }}
                      onClick={() => { setErro(''); setModalDeposito(meta); setDeposito('') }}
                    >
                      + Depositar
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modalAberto && (
        <div className="modal-overlay" onClick={fecharModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editandoId ? 'Editar meta' : 'Nova meta'}</h3>
              <button type="button" className="modal-fechar" onClick={fecharModal}>
                <X size={20} />
              </button>
            </div>
            <form className="modal-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="meta-nome">Nome da meta</label>
                <input
                  id="meta-nome"
                  name="nome"
                  placeholder="Ex: Viagem para Europa"
                  value={form.nome}
                  onChange={handleChange}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="meta-objetivo">Valor objetivo (R$)</label>
                  <input
                    id="meta-objetivo"
                    name="objetivo"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0,00"
                    value={form.objetivo}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="meta-atual">Já tenho (R$)</label>
                  <input
                    id="meta-atual"
                    name="atual"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0,00"
                    value={form.atual}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Ícone</label>
                <div className="icones-grid">
                  {icones.map(ic => (
                    <button
                      key={ic}
                      type="button"
                      className={`icone-btn ${form.icone === ic ? 'ativo' : ''}`}
                      onClick={() => setForm({ ...form, icone: ic })}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Cor</label>
                <div className="cores-grid">
                  {cores.map(cor => (
                    <button
                      key={cor}
                      type="button"
                      className={`cor-btn ${form.cor === cor ? 'ativo' : ''}`}
                      style={{ background: cor }}
                      onClick={() => setForm({ ...form, cor })}
                    />
                  ))}
                </div>
              </div>
              {erro && <div className="form-erro">{erro}</div>}
              <button type="submit" className="btn-salvar" disabled={salvando}>
                {salvando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Criar meta'}
              </button>
            </form>
          </div>
        </div>
      )}

      {modalDeposito && (
        <div className="modal-overlay" onClick={() => !salvando && setModalDeposito(null)}>
          <div className="modal modal-pequeno" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Depositar na meta</h3>
              <button type="button" className="modal-fechar" onClick={() => setModalDeposito(null)} disabled={salvando}>
                <X size={20} />
              </button>
            </div>
            <div className="deposito-info">
              <span>{modalDeposito.icone}</span>
              <strong>{modalDeposito.nome}</strong>
            </div>
            <p className="deposito-saldo">
              {formatarValor(modalDeposito.atual)} de {formatarValor(modalDeposito.objetivo)}
              — faltam {formatarValor(modalDeposito.objetivo - modalDeposito.atual)}
            </p>
            <form className="modal-form" onSubmit={handleDeposito}>
              <div className="form-group">
                <label>Valor a depositar (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0,00"
                  value={deposito}
                  onChange={e => { setDeposito(e.target.value); setErro('') }}
                />
              </div>
              {erro && <div className="form-erro">{erro}</div>}
              <button type="submit" className="btn-salvar" style={{ background: modalDeposito.cor }} disabled={salvando}>
                {salvando ? 'Depositando...' : 'Confirmar depósito'}
              </button>
            </form>
          </div>
        </div>
      )}

      {metaExcluir && (
        <div className="modal-overlay" onClick={() => !excluindo && setMetaExcluir(null)}>
          <div className="modal" style={{ maxWidth: 430, padding: '28px 30px', gap: 16 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Excluir meta</h3>
              <button type="button" className="modal-fechar" onClick={() => setMetaExcluir(null)} disabled={excluindo}>
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5, margin: '-4px 0 0' }}>
              Tem certeza que deseja excluir esta meta? Essa ação não poderá ser desfeita.
            </p>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '14px 16px',
                borderRadius: 12,
                background: 'var(--bg-hover, rgba(255, 255, 255, 0.08))',
                border: '1px solid var(--border-color)',
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  flexShrink: 0,
                  background: (metaExcluir.cor || '#4ade80') + '26',
                  color: metaExcluir.cor || '#4ade80',
                }}
              >
                <span>{metaExcluir.icone || '🎯'}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <strong style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {metaExcluir.nome}
                </strong>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {formatarValor(metaExcluir.atual)} de {formatarValor(metaExcluir.objetivo)}
                </span>
              </div>
            </div>
            {erro && <div className="form-erro">{erro}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setMetaExcluir(null)}
                disabled={excluindo}
                style={{
                  padding: '12px 16px',
                  borderRadius: 10,
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-input, var(--bg-muted))',
                  color: 'var(--text-secondary)',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: excluindo ? 'not-allowed' : 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarExclusao}
                disabled={excluindo}
                style={{
                  padding: '12px 16px',
                  borderRadius: 10,
                  border: 'none',
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: excluindo ? 'not-allowed' : 'pointer',
                  opacity: excluindo ? 0.6 : 1,
                }}
              >
                {excluindo ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}