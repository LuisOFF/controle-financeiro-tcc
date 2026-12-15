import { useState, useMemo } from 'react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import {
  Download, TrendingUp, TrendingDown, Wallet, Target, Calendar, RotateCcw
} from 'lucide-react'
import { useFinance } from '../../context/FinanceContext'
import SeletorMes from '../../components/SeletorMes'
import './Relatorio.css'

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

function formatarRotuloMes(ym) {
  if (!ym) return ''
  const [ano, mes] = ym.split('-')
  return `${mes}/${ano}`
}

function parsearValor(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0
  if (!v) return 0

  const limpo = String(v)
    .replace(/\s+/g, '')
    .replace(/^R\$/i, '')
    .trim()

  if (limpo.includes(',')) {
    const num = Number(limpo.replace(/\./g, '').replace(',', '.'))
    return Number.isFinite(num) ? num : 0
  }

  const num = Number(limpo)
  return Number.isFinite(num) ? num : 0
}

function rotuloTipoCarteira(tipo) {
  const mapa = {
    banco: 'Banco',
    cartao: 'Cartão',
    dinheiro: 'Dinheiro',
    invest: 'Investimento',
    investimento: 'Investimento',
  }
  const chave = String(tipo || '').toLowerCase()
  return mapa[chave] || (tipo ? tipo.charAt(0).toUpperCase() + tipo.slice(1) : 'Carteira')
}

export default function Relatorio() {
  const { transacoes, metas, carteiras, loading } = useFinance()
  const padrao = useMemo(() => obterIntervaloPadrao(), [])
  const [gerando, setGerando] = useState(false)
  const [filtro, setFiltro]     = useState('todos')
  const [preset, setPreset]     = useState('6m')
  const [mesInicio, setMesInicio] = useState(padrao.inicio)
  const [mesFim, setMesFim]     = useState(padrao.fim)

  const transacoesNoPeriodo = useMemo(() => {
    return (transacoes || []).filter(t => {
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
    return transacoesNoPeriodo.filter(t => {
      if (filtro === 'todos') return true
      return t.tipo === filtro
    })
  }, [transacoesNoPeriodo, filtro])

  if (loading) {
    return (
      <div className="relatorio-page" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Carregando relatório...
      </div>
    )
  }

  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}')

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

  function formatarValor(v) {
    return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  function formatarData(data) {
    if (!data) return ''
    return data.split('-').reverse().join('/')
  }

  async function gerarPDF() {
    setGerando(true)
    try {
      const doc = new jsPDF()
      const dataAtual = new Date().toLocaleDateString('pt-BR')
      const horaAtual = new Date().toLocaleTimeString('pt-BR')
      const periodoTexto =
        mesInicio === mesFim
          ? formatarRotuloMes(mesInicio)
          : `${formatarRotuloMes(mesInicio)} a ${formatarRotuloMes(mesFim)}`

      const totalCarteiras = (carteiras || []).reduce((acc, c) => acc + parsearValor(c.saldo), 0)
      const totalObjetivoMetas = (metas || []).reduce((acc, m) => acc + parsearValor(m.objetivo), 0)
      const totalAcumuladoMetas = (metas || []).reduce((acc, m) => acc + parsearValor(m.atual), 0)

      // Cabeçalho
      doc.setFillColor(24, 24, 42)
      doc.rect(0, 0, 210, 44, 'F')

      doc.setTextColor(74, 222, 128)
      doc.setFontSize(20)
      doc.setFont('helvetica', 'bold')
      doc.text('FinanControl', 14, 17)

      doc.setTextColor(255, 255, 255)
      doc.setFontSize(11)
      doc.setFont('helvetica', 'normal')
      doc.text(`Relatório Financeiro • Período: ${periodoTexto}`, 14, 27)

      doc.setFontSize(8.5)
      doc.setTextColor(190, 198, 214)
      doc.text(`Gerado em ${dataAtual} às ${horaAtual}`, 14, 36)

      doc.setTextColor(255, 255, 255)
      doc.setFontSize(9.5)
      doc.text(usuario.nome || 'Usuário', 196, 20, { align: 'right' })
      doc.setFontSize(8.5)
      doc.setTextColor(190, 198, 214)
      doc.text(usuario.email || 'E-mail não informado', 196, 28, { align: 'right' })
      doc.text(`Filtro de transações: ${filtro.charAt(0).toUpperCase() + filtro.slice(1)}`, 196, 36, { align: 'right' })

      // Cards de destaque (KPIs)
      const kpis = [
        {
          titulo: 'Saldo do Período',
          valor: formatarValor(saldoPeriodo),
          cor: saldoPeriodo >= 0 ? [34, 197, 94] : [239, 68, 68],
        },
        {
          titulo: 'Receitas',
          valor: formatarValor(receitasPeriodo),
          cor: [34, 197, 94],
        },
        {
          titulo: 'Despesas',
          valor: formatarValor(despesasPeriodo),
          cor: [239, 68, 68],
        },
        {
          titulo: 'Saldo em Carteiras',
          valor: formatarValor(totalCarteiras),
          cor: [59, 130, 246],
        },
      ]

      const cardGap = 4
      const cardWidth = (182 - cardGap * 3) / 4
      kpis.forEach((kpi, idx) => {
        const x = 14 + idx * (cardWidth + cardGap)
        const y = 52
        doc.setFillColor(248, 250, 252)
        doc.setDrawColor(226, 232, 240)
        doc.roundedRect(x, y, cardWidth, 22, 2, 2, 'FD')

        doc.setFillColor(...kpi.cor)
        doc.rect(x, y, 2.5, 22, 'F')

        doc.setFontSize(7.5)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(100, 116, 139)
        doc.text(kpi.titulo, x + 6, y + 7.5)

        doc.setFontSize(10.5)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(15, 23, 42)
        doc.text(kpi.valor, x + 6, y + 16.5)
      })

      function garantirEspacoSecao(titulo, alturaMinima = 36) {
        const atualY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 12 : 84
        if (atualY + alturaMinima > 275) {
          doc.addPage()
          doc.setFontSize(12)
          doc.setFont('helvetica', 'bold')
          doc.setTextColor(24, 24, 42)
          doc.text(titulo, 14, 18)
          return 22
        }
        doc.setFontSize(12)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(24, 24, 42)
        doc.text(titulo, 14, atualY)
        return atualY + 4
      }

      // Tabela de Transações
      const yTransacoes = garantirEspacoSecao('Transações do Período')
      const transacoesRows = transacoesFiltradas.map(t => [
        t.desc || '-',
        t.tipo === 'receita' ? 'Receita' : 'Despesa',
        t.categoria || 'Outros',
        formatarData(t.data),
        (t.tipo === 'receita' ? '+' : '-') + formatarValor(parsearValor(t.valor)),
      ])

      const somaFiltrada = transacoesFiltradas.reduce((acc, t) => {
        const val = parsearValor(t.valor)
        return acc + (t.tipo === 'receita' ? val : -val)
      }, 0)

      if (transacoesRows.length > 0) {
        transacoesRows.push([
          'Total filtrado',
          '',
          '',
          `${transacoesFiltradas.length} item(ns)`,
          (somaFiltrada >= 0 ? '+' : '-') + formatarValor(Math.abs(somaFiltrada)),
        ])
      }

      autoTable(doc, {
        startY: yTransacoes,
        head: [['Descrição', 'Tipo', 'Categoria', 'Data', 'Valor']],
        body: transacoesRows.length > 0
          ? transacoesRows
          : [['Nenhuma transação encontrada no período selecionado', '', '', '', '']],
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [24, 24, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          0: { cellWidth: 64 },
          1: { cellWidth: 26 },
          2: { cellWidth: 38 },
          3: { cellWidth: 26, halign: 'center' },
          4: { cellWidth: 30, halign: 'right' },
        },
        margin: { left: 14, right: 14 },
        didParseCell: (data) => {
          const isTotalRow = transacoesRows.length > 0 && data.row.index === transacoesRows.length - 1
          if (isTotalRow) {
            data.cell.styles.fontStyle = 'bold'
            data.cell.styles.fillColor = [241, 245, 249]
          }
          if (data.column.index === 4 && data.section === 'body') {
            const val = String(data.cell.raw || '')
            if (val.startsWith('+')) data.cell.styles.textColor = [22, 163, 74]
            if (val.startsWith('-')) data.cell.styles.textColor = [220, 38, 38]
          }
        },
      })

      // Tabela de Metas Financeiras
      if (metas && metas.length > 0) {
        const yMetas = garantirEspacoSecao('Metas Financeiras')
        const metasRows = metas.map(m => {
          const obj = parsearValor(m.objetivo)
          const atu = parsearValor(m.atual)
          const pct = obj > 0 ? Math.min(Math.round((atu / obj) * 100), 100) : 0
          return [
            m.nome || '-',
            formatarValor(obj),
            formatarValor(atu),
            `${pct}%`,
          ]
        })

        const pctGeral = totalObjetivoMetas > 0
          ? Math.min(Math.round((totalAcumuladoMetas / totalObjetivoMetas) * 100), 100)
          : 0

        metasRows.push([
          'Total das metas',
          formatarValor(totalObjetivoMetas),
          formatarValor(totalAcumuladoMetas),
          `${pctGeral}%`,
        ])

        autoTable(doc, {
          startY: yMetas,
          head: [['Meta', 'Objetivo', 'Acumulado', 'Progresso']],
          body: metasRows,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          headStyles: { fillColor: [24, 24, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: {
            0: { cellWidth: 74 },
            1: { cellWidth: 38, halign: 'right' },
            2: { cellWidth: 38, halign: 'right' },
            3: { cellWidth: 32, halign: 'right' },
          },
          margin: { left: 14, right: 14 },
          didParseCell: (data) => {
            if (data.row.index === metasRows.length - 1) {
              data.cell.styles.fontStyle = 'bold'
              data.cell.styles.fillColor = [241, 245, 249]
            }
          },
        })
      }

      // Tabela de Carteiras
      if (carteiras && carteiras.length > 0) {
        const yCarteiras = garantirEspacoSecao('Carteiras')
        const carteirasRows = carteiras.map(c => [
          c.nome || '-',
          rotuloTipoCarteira(c.tipo),
          formatarValor(parsearValor(c.saldo)),
        ])

        carteirasRows.push([
          'Total em carteiras',
          `${carteiras.length} carteira(s)`,
          formatarValor(totalCarteiras),
        ])

        autoTable(doc, {
          startY: yCarteiras,
          head: [['Carteira', 'Tipo', 'Saldo']],
          body: carteirasRows,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          headStyles: { fillColor: [24, 24, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: {
            0: { cellWidth: 96 },
            1: { cellWidth: 46 },
            2: { cellWidth: 40, halign: 'right' },
          },
          margin: { left: 14, right: 14 },
          didParseCell: (data) => {
            if (data.row.index === carteirasRows.length - 1) {
              data.cell.styles.fontStyle = 'bold'
              data.cell.styles.fillColor = [241, 245, 249]
            }
          },
        })
      }

      // Rodapé
      const pageCount = doc.internal.getNumberOfPages()
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i)
        doc.setFontSize(8)
        doc.setTextColor(120, 130, 145)
        doc.text(`FinanControl • Relatório gerado em ${dataAtual} às ${horaAtual}`, 14, 289)
        doc.text(`Página ${i} de ${pageCount}`, 196, 289, { align: 'right' })
      }

      doc.save(`relatorio-financontrol-${dataAtual.replace(/\//g, '-')}.pdf`)
    } finally {
      setGerando(false)
    }
  }

  return (
    <div
      className="relatorio-page"
      style={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div className="relatorio-header" style={{ marginBottom: 0 }}>
        <h2>Relatório financeiro</h2>
        <p>Visualize um resumo completo e exporte em PDF.</p>
      </div>

      {/* Filtro de período */}
      <div
        className="relatorio-filtro-bar"
        style={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          background: 'var(--bg-card)',
          borderRadius: 12,
          padding: '10px 14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
          <Calendar size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)', minWidth: 0 }}>
            <span>De</span>
            <SeletorMes
              value={mesInicio}
              max={mesFim || undefined}
              onChange={handleAlterarInicio}
              ariaLabel="Mês inicial"
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)', minWidth: 0 }}>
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
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <RotateCcw size={13} />
              Resetar
            </button>
          )}
        </div>
      </div>

      {/* Cards resumo */}
      <div className="relatorio-cards" style={{ marginBottom: 0 }}>
        <div className="rel-card blue">
          <Wallet size={20} />
          <div>
            <span>Saldo total</span>
            <strong>{formatarValor(saldoPeriodo)}</strong>
          </div>
        </div>
        <div className="rel-card green">
          <TrendingUp size={20} />
          <div>
            <span>Receitas</span>
            <strong>{formatarValor(receitasPeriodo)}</strong>
          </div>
        </div>
        <div className="rel-card red">
          <TrendingDown size={20} />
          <div>
            <span>Despesas</span>
            <strong>{formatarValor(despesasPeriodo)}</strong>
          </div>
        </div>
        <div className="rel-card purple">
          <Target size={20} />
          <div>
            <span>Metas</span>
            <strong>{metas.length}</strong>
          </div>
        </div>
      </div>

      {/* Prévia das transações */}
      <div className="relatorio-secao" style={{ marginBottom: 0, minWidth: 0, maxWidth: '100%' }}>
        <div className="secao-header">
          <h3>Transações</h3>
          <div className="filtro-tipo">
            {['todos', 'receita', 'despesa'].map(f => (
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
        </div>

        <div className="rel-tabela" style={{ maxWidth: '100%', overflowX: 'auto' }}>
          <div className="rel-tabela-header">
            <span>Descrição</span>
            <span>Categoria</span>
            <span>Data</span>
            <span>Valor</span>
          </div>
          {transacoesFiltradas.length === 0 ? (
            <div className="rel-vazio">Nenhuma transação encontrada.</div>
          ) : (
            transacoesFiltradas.map((t, i) => (
              <div key={t.id || i} className="rel-tabela-row">
                <span className="t-desc">
                  <div className={`tipo-dot ${t.tipo}`} />
                  {t.desc}
                </span>
                <span className="t-cat">{t.categoria}</span>
                <span className="t-data">{formatarData(t.data)}</span>
                <span className={`t-valor ${t.tipo}`}>
                  {t.tipo === 'receita' ? '+' : '-'}{formatarValor(t.valor)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Botão gerar PDF */}
      <button type="button" className="btn-pdf" style={{ marginTop: 0 }} onClick={gerarPDF} disabled={gerando}>
        {gerando ? (
          <>Gerando PDF...</>
        ) : (
          <>
            <Download size={18} />
            Exportar relatório em PDF
          </>
        )}
      </button>
    </div>
  )
}