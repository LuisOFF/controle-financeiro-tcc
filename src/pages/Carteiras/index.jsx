import { useState } from 'react'
import { Plus, SquarePen, Trash2, X, Wallet, CreditCard, Banknote, TrendingUp, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { useFinance } from '../../context/FinanceContext'
import { api } from '../../services/api'
import './Carteiras.css'

const cores = ['#60a5fa','#4ade80','#c084fc','#fb923c','#f472b6','#f87171','#34d399','#facc15']
const vazio = { nome: '', tipo: 'banco', saldo: '', cor: '#60a5fa' }

function Icone({ tipo, size = 22 }) {
  if (tipo === 'cartao')   return <CreditCard size={size} />
  if (tipo === 'dinheiro') return <Banknote size={size} />
  if (tipo === 'invest')   return <TrendingUp size={size} />
  return <Wallet size={size} />
}

export default function Carteiras() {
  const finance = useFinance()
  const { carteiras, adicionarCarteira, atualizarCarteira, removerCarteira, loading } = finance
  const [modalAberto, setModalAberto]           = useState(false)
  const [editandoId, setEditandoId]             = useState(null)
  const [movimentacao, setMovimentacao]         = useState(null) // { carteira, operacao: 'depositar' | 'sacar' }
  const [carteiraExcluir, setCarteiraExcluir]   = useState(null)
  const [valorMovimento, setValorMovimento]     = useState('')
  const [form, setForm]                         = useState(vazio)
  const [erro, setErro]                         = useState('')
  const [salvando, setSalvando]                 = useState(false)
  const [excluindo, setExcluindo]               = useState(false)

  if (loading) {
    return (
      <div className="carteiras-page" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Carregando carteiras...
      </div>
    )
  }

  const totalSaldo    = carteiras.reduce((acc, c) => acc + Number(c.saldo || 0), 0)
  const totalPositivo = carteiras.filter(c => c.saldo > 0).reduce((acc, c) => acc + Number(c.saldo || 0), 0)
  const totalNegativo = carteiras.filter(c => c.saldo < 0).reduce((acc, c) => acc + Number(c.saldo || 0), 0)

  function abrirNova() {
    setEditandoId(null)
    setForm(vazio)
    setErro('')
    setModalAberto(true)
  }

  function abrirEditar(carteira) {
    setEditandoId(carteira.id)
    setForm({
      nome: carteira.nome || '',
      tipo: carteira.tipo || 'banco',
      saldo: String(carteira.saldo ?? ''),
      cor: carteira.cor || '#60a5fa',
    })
    setErro('')
    setModalAberto(true)
  }

  function fecharModal() {
    if (salvando) return
    setModalAberto(false)
    setEditandoId(null)
    setForm(vazio)
    setErro('')
  }

  function abrirMovimentacao(carteira, operacao) {
    setErro('')
    setValorMovimento('')
    setMovimentacao({ carteira, operacao })
  }

  function fecharMovimentacao() {
    if (salvando) return
    setMovimentacao(null)
    setValorMovimento('')
    setErro('')
  }

  function abrirConfirmarExclusao(carteira) {
    setErro('')
    setCarteiraExcluir(carteira)
  }

  function fecharConfirmarExclusao() {
    if (excluindo) return
    setCarteiraExcluir(null)
    setErro('')
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErro('')
  }

  async function salvarCarteiraEdicao(id, payload) {
    if (typeof atualizarCarteira === 'function') {
      return await atualizarCarteira(id, payload)
    }

    const atualizada = await api.put(`/carteiras/${id}`, payload)
    if (typeof finance.setCarteiras === 'function') {
      finance.setCarteiras(prev => prev.map(c => (c.id === id ? atualizada : c)))
    }
    return atualizada
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.nome || form.saldo === '') {
      setErro('Preencha nome e saldo.')
      return
    }
    try {
      setSalvando(true)
      setErro('')
      const payload = {
        nome: form.nome,
        tipo: form.tipo,
        saldo: parseFloat(form.saldo),
        cor: form.cor,
      }

      if (editandoId) {
        await salvarCarteiraEdicao(editandoId, payload)
      } else {
        await adicionarCarteira(payload)
      }
      fecharModal()
    } catch (err) {
      setErro(err.message || 'Erro ao salvar carteira.')
    } finally {
      setSalvando(false)
    }
  }

  async function handleConfirmarMovimentacao(e) {
    e.preventDefault()
    if (!movimentacao) return

    const quantia = parseFloat(valorMovimento)
    if (Number.isNaN(quantia) || quantia <= 0) {
      setErro('Informe um valor maior que zero.')
      return
    }

    try {
      setSalvando(true)
      setErro('')
      const { carteira, operacao } = movimentacao
      const saldoAtual = Number(carteira.saldo || 0)
      const novoSaldo = operacao === 'depositar'
        ? saldoAtual + quantia
        : saldoAtual - quantia

      await salvarCarteiraEdicao(carteira.id, {
        nome: carteira.nome,
        tipo: carteira.tipo,
        saldo: novoSaldo,
        cor: carteira.cor || '#60a5fa',
      })
      fecharMovimentacao()
    } catch (err) {
      setErro(err.message || 'Erro ao movimentar saldo.')
    } finally {
      setSalvando(false)
    }
  }

  async function handleConfirmarExclusao() {
    if (!carteiraExcluir || excluindo) return
    try {
      setExcluindo(true)
      setErro('')
      await removerCarteira(carteiraExcluir.id)
      setCarteiraExcluir(null)
    } catch (err) {
      setErro(err.message || 'Erro ao excluir carteira.')
    } finally {
      setExcluindo(false)
    }
  }

  function formatarValor(v) {
    return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  return (
    <div className="carteiras-page">
      <div className="carteiras-resumo">
        <div className="resumo-total">
          <span>Patrimônio líquido</span>
          <strong className={totalSaldo >= 0 ? 'positivo' : 'negativo'}>
            {formatarValor(totalSaldo)}
          </strong>
        </div>
        <div className="resumo-divider" />
        <div className="resumo-item">
          <span>Total positivo</span>
          <strong className="positivo">{formatarValor(totalPositivo)}</strong>
        </div>
        <div className="resumo-divider" />
        <div className="resumo-item">
          <span>Total negativo</span>
          <strong className="negativo">{formatarValor(totalNegativo)}</strong>
        </div>
        <div className="resumo-divider" />
        <div className="resumo-item">
          <span>Carteiras</span>
          <strong>{carteiras.length}</strong>
        </div>
        <button className="btn-nova-carteira" onClick={abrirNova}>
          <Plus size={18} />
          Nova carteira
        </button>
      </div>

      {carteiras.length === 0 ? (
        <div className="carteiras-vazio">
          <Wallet size={48} />
          <p>Nenhuma carteira cadastrada.</p>
          <button onClick={abrirNova}>Adicionar carteira</button>
        </div>
      ) : (
        <div className="carteiras-grid">
          {carteiras.map(c => (
            <div key={c.id} className="carteira-card" style={{ borderTopColor: c.cor }}>
              <div className="carteira-header">
                <div className="carteira-icone" style={{ background: c.cor + '22', color: c.cor }}>
                  <Icone tipo={c.tipo} />
                </div>
                <div className="carteira-info">
                  <h3>{c.nome}</h3>
                  <span className="carteira-tipo">{c.tipo}</span>
                </div>
                <div className="carteira-acoes">
                  <button
                    type="button"
                    className="btn-editar"
                    onClick={() => abrirEditar(c)}
                    title="Editar carteira"
                  >
                    <SquarePen size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-remover"
                    onClick={() => abrirConfirmarExclusao(c)}
                    title="Excluir carteira"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="carteira-saldo-label">Saldo atual</div>
              <div className={`carteira-saldo ${c.saldo >= 0 ? 'positivo' : 'negativo'}`}>
                {formatarValor(c.saldo)}
              </div>
              <div className="carteira-movimentos">
                <button
                  type="button"
                  className="btn-mov-carteira depositar"
                  onClick={() => abrirMovimentacao(c, 'depositar')}
                >
                  <ArrowDownLeft size={15} />
                  Depositar
                </button>
                <button
                  type="button"
                  className="btn-mov-carteira sacar"
                  onClick={() => abrirMovimentacao(c, 'sacar')}
                >
                  <ArrowUpRight size={15} />
                  Sacar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalAberto && (
        <div className="modal-overlay" onClick={fecharModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editandoId ? 'Editar carteira' : 'Nova carteira'}</h3>
              <button type="button" className="modal-fechar" onClick={fecharModal}>
                <X size={20} />
              </button>
            </div>
            <form className="modal-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nome da carteira</label>
                <input name="nome" placeholder="Ex: Nubank" value={form.nome} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Tipo</label>
                <div className="tipo-grid">
                  {[
                    { value: 'banco',    label: 'Banco',        icon: <Wallet size={18} /> },
                    { value: 'cartao',   label: 'Cartão',       icon: <CreditCard size={18} /> },
                    { value: 'dinheiro', label: 'Dinheiro',     icon: <Banknote size={18} /> },
                    { value: 'invest',   label: 'Investimento', icon: <TrendingUp size={18} /> },
                  ].map(t => (
                    <button key={t.value} type="button"
                      className={`tipo-btn ${form.tipo === t.value ? 'ativo' : ''}`}
                      onClick={() => setForm({ ...form, tipo: t.value })}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>{editandoId ? 'Saldo atual (R$)' : 'Saldo inicial (R$)'}</label>
                <input name="saldo" type="number" step="0.01" placeholder="0,00" value={form.saldo} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Cor</label>
                <div className="cores-grid">
                  {cores.map(cor => (
                    <button key={cor} type="button"
                      className={`cor-btn ${form.cor === cor ? 'ativo' : ''}`}
                      style={{ background: cor }}
                      onClick={() => setForm({ ...form, cor })}
                    />
                  ))}
                </div>
              </div>
              {erro && <div className="form-erro">{erro}</div>}
              <button type="submit" className="btn-salvar" disabled={salvando}>
                {salvando ? 'Salvando...' : editandoId ? 'Salvar alterações' : 'Adicionar carteira'}
              </button>
            </form>
          </div>
        </div>
      )}

      {movimentacao && (
        <div className="modal-overlay" onClick={fecharMovimentacao}>
          <div className="modal modal-pequeno" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{movimentacao.operacao === 'depositar' ? 'Depositar na carteira' : 'Sacar da carteira'}</h3>
              <button type="button" className="modal-fechar" onClick={fecharMovimentacao} disabled={salvando}>
                <X size={20} />
              </button>
            </div>
            <div className="mov-carteira-info">
              <div
                className="carteira-icone"
                style={{
                  background: (movimentacao.carteira.cor || '#60a5fa') + '22',
                  color: movimentacao.carteira.cor || '#60a5fa',
                }}
              >
                <Icone tipo={movimentacao.carteira.tipo} size={20} />
              </div>
              <div>
                <strong>{movimentacao.carteira.nome}</strong>
                <span>Saldo atual: {formatarValor(movimentacao.carteira.saldo)}</span>
              </div>
            </div>
            <form className="modal-form" onSubmit={handleConfirmarMovimentacao}>
              <div className="form-group">
                <label>
                  {movimentacao.operacao === 'depositar' ? 'Valor a depositar (R$)' : 'Valor a sacar (R$)'}
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0,00"
                  value={valorMovimento}
                  onChange={e => { setValorMovimento(e.target.value); setErro('') }}
                />
              </div>
              {erro && <div className="form-erro">{erro}</div>}
              <button
                type="submit"
                className={`btn-salvar ${movimentacao.operacao === 'sacar' ? 'btn-sacar-confirmar' : ''}`}
                disabled={salvando}
              >
                {salvando
                  ? 'Salvando...'
                  : movimentacao.operacao === 'depositar'
                    ? 'Confirmar depósito'
                    : 'Confirmar saque'}
              </button>
            </form>
          </div>
        </div>
      )}

      {carteiraExcluir && (
        <div className="modal-overlay" onClick={fecharConfirmarExclusao}>
          <div className="modal modal-exclusao-carteira" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Excluir carteira</h3>
              <button type="button" className="modal-fechar" onClick={fecharConfirmarExclusao} disabled={excluindo}>
                <X size={20} />
              </button>
            </div>
            <p className="exclusao-carteira-aviso">
              Tem certeza que deseja excluir esta carteira? Essa ação não poderá ser desfeita.
            </p>
            <div className="exclusao-carteira-destaque">
              <div
                className="exclusao-carteira-icone-box"
                style={{
                  background: (carteiraExcluir.cor || '#60a5fa') + '26',
                  color: carteiraExcluir.cor || '#60a5fa',
                }}
              >
                <Icone tipo={carteiraExcluir.tipo} size={20} />
              </div>
              <div className="exclusao-carteira-texto">
                <strong>{carteiraExcluir.nome}</strong>
                <span>Saldo atual: {formatarValor(carteiraExcluir.saldo)}</span>
              </div>
            </div>
            {erro && <div className="form-erro">{erro}</div>}
            <div className="exclusao-carteira-acoes">
              <button
                type="button"
                className="btn-cancelar-exclusao"
                onClick={fecharConfirmarExclusao}
                disabled={excluindo}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-confirmar-exclusao"
                style={{ backgroundColor: '#ef4444', color: '#ffffff' }}
                onClick={handleConfirmarExclusao}
                disabled={excluindo}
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