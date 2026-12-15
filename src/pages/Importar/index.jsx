import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { Upload, FileSpreadsheet, CheckCircle, XCircle, AlertCircle, ArrowRight } from 'lucide-react'
import { useFinance } from '../../context/FinanceContext'
import './Importar.css'

const COLUNAS_TRANSACOES = ['descricao', 'tipo', 'categoria', 'valor', 'data']
const COLUNAS_METAS      = ['nome', 'objetivo', 'atual']
const COLUNAS_CARTEIRAS  = ['nome', 'tipo', 'saldo']

const categorias = [
  'Alimentação', 'Moradia', 'Transporte', 'Saúde',
  'Educação', 'Lazer', 'Salário', 'Freelance', 'Outros'
]
const tiposCarteira = ['banco', 'cartao', 'dinheiro', 'invest']

// Padrões fixos aplicados no sistema (não vêm da planilha)
const ICONE_META_PADRAO    = '🎯'
const COR_META_PADRAO     = '#4ade80'
const COR_CARTEIRA_PADRAO = '#60a5fa'

function normalizarChave(chave) {
  return String(chave || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function parsearNumero(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : NaN
  if (valor === null || valor === undefined || String(valor).trim() === '') return NaN

  const limpo = String(valor)
    .trim()
    .replace(/^R\$\s*/i, '')
    .replace(/\s+/g, '')

  if (limpo.includes(',')) {
    return Number(limpo.replace(/\./g, '').replace(',', '.'))
  }
  return Number(limpo)
}

function converterData(data) {
  if (!data) return ''

  if (data instanceof Date && !Number.isNaN(data.getTime())) {
    const ano = data.getFullYear()
    const mes = String(data.getMonth() + 1).padStart(2, '0')
    const dia = String(data.getDate()).padStart(2, '0')
    return `${ano}-${mes}-${dia}`
  }

  if (typeof data === 'number') {
    const parsed = XLSX.SSF.parse_date_code(data)
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const ano = String(parsed.y).padStart(4, '0')
      const mes = String(parsed.m).padStart(2, '0')
      const dia = String(parsed.d).padStart(2, '0')
      return `${ano}-${mes}-${dia}`
    }
    return ''
  }

  const str = String(data).trim()

  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`
  }

  if (str.includes('/')) {
    const partes = str.split('/')
    if (partes.length === 3) {
      const [dia, mes, ano] = partes
      if (dia && mes && ano) {
        return `${ano.padStart(4, '0')}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`
      }
    }
  }

  return ''
}

function formatarDataBR(dataISO) {
  if (!dataISO) return ''
  return dataISO.split('-').reverse().join('/')
}

function formatarValorSimples(valor) {
  return `R$ ${Number(valor || 0).toFixed(2)}`
}

function validarCabecalhosExatos(cabecalhosRaw, colunasEsperadas) {
  const cols = (cabecalhosRaw || []).map(normalizarChave).filter(Boolean)
  if (cols.length !== colunasEsperadas.length) return false
  const faltando = colunasEsperadas.filter(c => !cols.includes(c))
  const extras = cols.filter(c => !colunasEsperadas.includes(c))
  return faltando.length === 0 && extras.length === 0
}

function linhaEstaVazia(valores) {
  return valores.every(v => v === null || v === undefined || String(v).trim() === '')
}

export default function Importar() {
  const { adicionarTransacao, adicionarMeta, adicionarCarteira } = useFinance()
  const navigate = useNavigate()
  const inputRef = useRef()

  const [arquivo, setArquivo]     = useState(null)
  const [preview, setPreview]     = useState(null)
  const [resultado, setResultado] = useState(null)
  const [loading, setLoading]     = useState(false)
  const [erro, setErro]           = useState('')
  const [abaAtiva, setAbaAtiva]   = useState('transacoes')

  function handleArquivo(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setErro('Apenas arquivos .xlsx ou .xls são aceitos.')
      return
    }
    setArquivo(file)
    setErro('')
    setPreview(null)
    setResultado(null)
    setAbaAtiva('transacoes')
    lerArquivo(file)
  }

  function lerArquivo(file) {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: 'array', cellDates: true })
        const errosEstrutura = []
        const errosLinha = []
        const transacoesValidas = []
        const metasValidas = []
        const carteirasValidas = []

        // 1. Aba Transacoes
        if (workbook.SheetNames.includes('Transacoes')) {
          const matriz = XLSX.utils.sheet_to_json(workbook.Sheets['Transacoes'], { header: 1, defval: '' })
          if (!matriz.length || !validarCabecalhosExatos(matriz[0], COLUNAS_TRANSACOES)) {
            errosEstrutura.push(
              `Aba "Transacoes" bloqueada: use exatamente as colunas ${COLUNAS_TRANSACOES.join(', ')}.`
            )
          } else {
            const cab = matriz[0].map(normalizarChave)
            for (let i = 1; i < matriz.length; i++) {
              const row = matriz[i]
              if (linhaEstaVazia(row)) continue

              const item = {}
              cab.forEach((c, idx) => { item[c] = row[idx] })

              const desc = String(item.descricao || '').trim()
              const tipo = String(item.tipo || '').trim().toLowerCase()
              const categoriaRaw = String(item.categoria || '').trim()
              const valor = parsearNumero(item.valor)
              const data = converterData(item.data)

              const problemas = []
              if (!desc) problemas.push('descrição vazia')
              if (tipo !== 'receita' && tipo !== 'despesa') problemas.push('tipo deve ser "receita" ou "despesa"')
              if (!categoriaRaw) problemas.push('categoria vazia')
              if (!Number.isFinite(valor) || valor <= 0) problemas.push('valor inválido')
              if (!data) problemas.push('data inválida (use AAAA-MM-DD ou DD/MM/AAAA)')

              if (problemas.length > 0) {
                errosLinha.push(`Transacoes (linha ${i + 1}): ${problemas.join(', ')}.`)
              } else {
                transacoesValidas.push({
                  desc,
                  tipo,
                  categoria: categorias.includes(categoriaRaw) ? categoriaRaw : 'Outros',
                  valor,
                  data,
                })
              }
            }
          }
        }

        // 2. Aba Metas
        if (workbook.SheetNames.includes('Metas')) {
          const matriz = XLSX.utils.sheet_to_json(workbook.Sheets['Metas'], { header: 1, defval: '' })
          if (!matriz.length || !validarCabecalhosExatos(matriz[0], COLUNAS_METAS)) {
            errosEstrutura.push(
              `Aba "Metas" bloqueada: use exatamente as colunas ${COLUNAS_METAS.join(', ')}.`
            )
          } else {
            const cab = matriz[0].map(normalizarChave)
            for (let i = 1; i < matriz.length; i++) {
              const row = matriz[i]
              if (linhaEstaVazia(row)) continue

              const item = {}
              cab.forEach((c, idx) => { item[c] = row[idx] })

              const nome = String(item.nome || '').trim()
              const objetivo = parsearNumero(item.objetivo)
              const atualRaw = String(item.atual ?? '').trim()
              const atual = atualRaw === '' ? 0 : parsearNumero(item.atual)

              const problemas = []
              if (!nome) problemas.push('nome vazio')
              if (!Number.isFinite(objetivo) || objetivo <= 0) problemas.push('objetivo inválido')
              if (!Number.isFinite(atual) || atual < 0) problemas.push('valor atual inválido')

              if (problemas.length > 0) {
                errosLinha.push(`Metas (linha ${i + 1}): ${problemas.join(', ')}.`)
              } else {
                metasValidas.push({
                  nome,
                  objetivo,
                  atual,
                  icone: ICONE_META_PADRAO,
                  cor: COR_META_PADRAO,
                })
              }
            }
          }
        }

        // 3. Aba Carteiras
        if (workbook.SheetNames.includes('Carteiras')) {
          const matriz = XLSX.utils.sheet_to_json(workbook.Sheets['Carteiras'], { header: 1, defval: '' })
          if (!matriz.length || !validarCabecalhosExatos(matriz[0], COLUNAS_CARTEIRAS)) {
            errosEstrutura.push(
              `Aba "Carteiras" bloqueada: use exatamente as colunas ${COLUNAS_CARTEIRAS.join(', ')}.`
            )
          } else {
            const cab = matriz[0].map(normalizarChave)
            for (let i = 1; i < matriz.length; i++) {
              const row = matriz[i]
              if (linhaEstaVazia(row)) continue

              const item = {}
              cab.forEach((c, idx) => { item[c] = row[idx] })

              const nome = String(item.nome || '').trim()
              const tipo = String(item.tipo || '').trim().toLowerCase()
              const saldoRaw = String(item.saldo ?? '').trim()
              const saldo = saldoRaw === '' ? 0 : parsearNumero(item.saldo)

              const problemas = []
              if (!nome) problemas.push('nome vazio')
              if (!tiposCarteira.includes(tipo)) {
                problemas.push(`tipo deve ser um de: ${tiposCarteira.join(', ')}`)
              }
              if (!Number.isFinite(saldo)) problemas.push('saldo inválido')

              if (problemas.length > 0) {
                errosLinha.push(`Carteiras (linha ${i + 1}): ${problemas.join(', ')}.`)
              } else {
                carteirasValidas.push({
                  nome,
                  tipo,
                  saldo,
                  cor: COR_CARTEIRA_PADRAO,
                })
              }
            }
          }
        }

        if (errosEstrutura.length > 0) {
          setErro(errosEstrutura.join(' '))
          return
        }

        const totalValidos = transacoesValidas.length + metasValidas.length + carteirasValidas.length
        if (totalValidos === 0 && errosLinha.length === 0) {
          setErro('Nenhum dado encontrado nas abas Transacoes, Metas ou Carteiras.')
          return
        }

        const primeiraAbaComDados =
          transacoesValidas.length > 0
            ? 'transacoes'
            : metasValidas.length > 0
              ? 'metas'
              : 'carteiras'

        setAbaAtiva(primeiraAbaComDados)
        setPreview({
          transacoes: transacoesValidas,
          metas: metasValidas,
          carteiras: carteirasValidas,
          errosLinha,
        })
      } catch {
        setErro('Erro ao ler o arquivo. Verifique se está no formato correto.')
      }
    }
    reader.readAsArrayBuffer(file)
  }

  async function handleImportar() {
    if (!preview) return
    setLoading(true)
    const res = {
      transacoes: 0,
      metas: 0,
      carteiras: 0,
      erros: [...(preview.errosLinha || [])],
    }

    for (const t of preview.transacoes || []) {
      try {
        await adicionarTransacao(t)
        res.transacoes++
      } catch {
        res.erros.push(`Erro ao importar transação: "${t.desc}"`)
      }
    }

    for (const m of preview.metas || []) {
      try {
        await adicionarMeta(m)
        res.metas++
      } catch {
        res.erros.push(`Erro ao importar meta: "${m.nome}"`)
      }
    }

    for (const c of preview.carteiras || []) {
      try {
        await adicionarCarteira(c)
        res.carteiras++
      } catch {
        res.erros.push(`Erro ao importar carteira: "${c.nome}"`)
      }
    }

    setResultado(res)
    setLoading(false)
  }

  function baixarModelo() {
    const wb = XLSX.utils.book_new()

    const wsTransacoes = XLSX.utils.json_to_sheet([
      { descricao: 'Salário',      tipo: 'receita', categoria: 'Salário',     valor: 5000, data: '2024-07-01' },
      { descricao: 'Aluguel',      tipo: 'despesa', categoria: 'Moradia',     valor: 1200, data: '2024-07-05' },
      { descricao: 'Supermercado', tipo: 'despesa', categoria: 'Alimentação', valor: 380,  data: '2024-07-08' },
    ], { header: COLUNAS_TRANSACOES })

    const wsMetas = XLSX.utils.json_to_sheet([
      { nome: 'Viagem',  objetivo: 5000,  atual: 1000 },
      { nome: 'Reserva', objetivo: 10000, atual: 3000 },
    ], { header: COLUNAS_METAS })

    const wsCarteiras = XLSX.utils.json_to_sheet([
      { nome: 'Nubank',   tipo: 'banco',    saldo: 3200 },
      { nome: 'Dinheiro', tipo: 'dinheiro', saldo: 500 },
    ], { header: COLUNAS_CARTEIRAS })

    XLSX.utils.book_append_sheet(wb, wsTransacoes, 'Transacoes')
    XLSX.utils.book_append_sheet(wb, wsMetas, 'Metas')
    XLSX.utils.book_append_sheet(wb, wsCarteiras, 'Carteiras')
    XLSX.writeFile(wb, 'modelo-financontrol.xlsx')
  }

  function limparEstado() {
    setArquivo(null)
    setPreview(null)
    setResultado(null)
    setErro('')
    setAbaAtiva('transacoes')
    if (inputRef.current) inputRef.current.value = ''
  }

  const totalPreview =
    (preview?.transacoes?.length || 0) +
    (preview?.metas?.length || 0) +
    (preview?.carteiras?.length || 0)

  const totalImportado =
    (resultado?.transacoes || 0) +
    (resultado?.metas || 0) +
    (resultado?.carteiras || 0)

  const botoesTipoDados = [
    { id: 'transacoes', label: `Tipos Transações (${preview?.transacoes?.length || 0})` },
    { id: 'metas',      label: `Tipos Metas (${preview?.metas?.length || 0})` },
    { id: 'carteiras',  label: `Tipos Carteiras (${preview?.carteiras?.length || 0})` },
  ]

  const itensAtuais =
    abaAtiva === 'metas'
      ? preview?.metas || []
      : abaAtiva === 'carteiras'
        ? preview?.carteiras || []
        : preview?.transacoes || []

  const tituloPrevia =
    abaAtiva === 'metas'
      ? 'Prévia de metas'
      : abaAtiva === 'carteiras'
        ? 'Prévia de carteiras'
        : 'Prévia de transações'

  return (
    <div className="importar-page">
      <div className="importar-header">
        <h2>Importar dados</h2>
        <p>Importe transações, metas e carteiras mantendo o padrão bloqueado do sistema (ícones e cores aplicados automaticamente).</p>
      </div>

      <div className="modelo-card">
        <div className="modelo-info">
          <FileSpreadsheet size={32} className="modelo-icone" />
          <div>
            <strong>Baixe o modelo de planilha</strong>
            <p>Colunas exatas por aba — ícones e cores são definidos automaticamente pelo sistema.</p>
            <div className="modelo-colunas">
              <span className="col-hint" data-hint="Transacoes: descricao, tipo, categoria, valor, data">Transacoes</span>
              <span className="col-hint" data-hint="Metas: nome, objetivo, atual">Metas</span>
              <span className="col-hint" data-hint="Carteiras: nome, tipo, saldo">Carteiras</span>
            </div>
          </div>
        </div>
        <button type="button" className="btn-modelo" onClick={baixarModelo}>Baixar modelo .xlsx</button>
      </div>

      <div
        className={`upload-area ${arquivo ? 'tem-arquivo' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          e.preventDefault()
          const f = e.dataTransfer.files?.[0]
          if (f) handleArquivo({ target: { files: [f] } })
        }}
      >
        <input ref={inputRef} type="file" accept=".xlsx,.xls" onChange={handleArquivo} style={{ display: 'none' }} />
        <Upload size={36} className="upload-icone" />
        {arquivo ? (
          <>
            <p className="upload-nome">{arquivo.name}</p>
            <p className="upload-sub">Clique para trocar o arquivo</p>
          </>
        ) : (
          <>
            <p className="upload-texto">Clique ou arraste seu arquivo aqui</p>
            <p className="upload-sub">Formatos aceitos: .xlsx, .xls</p>
          </>
        )}
      </div>

      {erro && (
        <div className="importar-erro">
          <XCircle size={16} />
          {erro}
        </div>
      )}

      {preview && !resultado && (
        <div className="preview-card">
          <h3>Dados encontrados no arquivo</h3>
          <div className="preview-grid">
            <div className="preview-item">
              <span className="preview-num">{preview.transacoes?.length || 0}</span>
              <span>Transações</span>
            </div>
            <div className="preview-item">
              <span className="preview-num">{preview.metas?.length || 0}</span>
              <span>Metas</span>
            </div>
            <div className="preview-item">
              <span className="preview-num">{preview.carteiras?.length || 0}</span>
              <span>Carteiras</span>
            </div>
          </div>

          <div className="verificador-tipos-header">
            <span className="preview-titulo" style={{ margin: 0 }}>
              Verificar tipos de dados importados
            </span>
            <div className="verificador-botoes">
              {botoesTipoDados.map(btn => (
                <button
                  key={btn.id}
                  type="button"
                  className={`btn-tipo-dado ${abaAtiva === btn.id ? 'ativo' : ''}`}
                  onClick={() => setAbaAtiva(btn.id)}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {preview.errosLinha?.length > 0 && (
            <div className="resultado-erros">
              <div className="erros-header">
                <AlertCircle size={16} />
                <span>{preview.errosLinha.length} linha(s) ignorada(s)</span>
              </div>
              {preview.errosLinha.map((errMsg, idx) => (
                <p key={idx} className="erro-item">{errMsg}</p>
              ))}
            </div>
          )}

          <div className="preview-tabela">
            <p className="preview-titulo">{tituloPrevia}</p>

            {itensAtuais.length === 0 ? (
              <p className="preview-mais">Nenhum registro encontrado para este tipo.</p>
            ) : (
              <>
                {abaAtiva === 'transacoes' && (
                  <>
                    <div className="tabela-mini-header">
                      <span className="col-hint" data-hint="Nome da transação">Descrição ⓘ</span>
                      <span className="col-hint" data-hint="Apenas: receita ou despesa">Tipo ⓘ</span>
                      <span className="col-hint" data-hint="Valor numérico. Ex: 1500.00">Valor ⓘ</span>
                      <span className="col-hint" data-hint="Formato: AAAA-MM-DD ou DD/MM/AAAA">Data ⓘ</span>
                    </div>
                    {itensAtuais.slice(0, 5).map((t, i) => (
                      <div key={i} className="tabela-mini-row">
                        <span>{t.desc}</span>
                        <span className={t.tipo === 'receita' ? 'receita' : 'despesa'}>{t.tipo}</span>
                        <span>{formatarValorSimples(t.valor)}</span>
                        <span>{formatarDataBR(t.data)}</span>
                      </div>
                    ))}
                  </>
                )}

                {abaAtiva === 'metas' && (
                  <>
                    <div className="tabela-mini-header">
                      <span>Descrição</span>
                      <span>Objetivo</span>
                      <span>Acumulado</span>
                      <span>Ícone</span>
                    </div>
                    {itensAtuais.slice(0, 5).map((m, i) => (
                      <div key={i} className="tabela-mini-row">
                        <span>{m.nome}</span>
                        <span>{formatarValorSimples(m.objetivo)}</span>
                        <span>{formatarValorSimples(m.atual)}</span>
                        <span>{m.icone}</span>
                      </div>
                    ))}
                  </>
                )}

                {abaAtiva === 'carteiras' && (
                  <>
                    <div className="tabela-mini-header">
                      <span>Descrição</span>
                      <span>Tipo</span>
                      <span>Saldo</span>
                      <span></span>
                    </div>
                    {itensAtuais.slice(0, 5).map((c, i) => (
                      <div key={i} className="tabela-mini-row">
                        <span>{c.nome}</span>
                        <span>{c.tipo}</span>
                        <span>{formatarValorSimples(c.saldo)}</span>
                        <span></span>
                      </div>
                    ))}
                  </>
                )}

                {itensAtuais.length > 5 && (
                  <p className="preview-mais">+{itensAtuais.length - 5} registro(s)</p>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            className="btn-importar"
            onClick={handleImportar}
            disabled={loading || totalPreview === 0}
          >
            {loading ? 'Importando...' : `Importar ${totalPreview} registro(s)`}
          </button>
        </div>
      )}

      {resultado && (
        <div className="resultado-card">
          <div className="resultado-banner">
            <CheckCircle size={24} className="resultado-icone" />
            <div>
              <h3>Importação concluída com sucesso!</h3>
              <p>
                {totalImportado > 0
                  ? `${totalImportado} registro(s) importado(s) com o padrão do sistema.`
                  : 'Nenhum registro novo foi importado.'}
              </p>
            </div>
          </div>

          <div className="resultado-grid">
            <div className="resultado-item">
              <span className="resultado-num verde">{resultado.transacoes}</span>
              <span>Transações</span>
            </div>
            <div className="resultado-item">
              <span className="resultado-num verde">{resultado.metas}</span>
              <span>Metas</span>
            </div>
            <div className="resultado-item">
              <span className="resultado-num verde">{resultado.carteiras}</span>
              <span>Carteiras</span>
            </div>
          </div>

          {resultado.erros.length > 0 && (
            <div className="resultado-erros">
              <div className="erros-header">
                <AlertCircle size={16} />
                <span>{resultado.erros.length} registro(s) com problema</span>
              </div>
              {resultado.erros.map((e, i) => (
                <p key={i} className="erro-item">{e}</p>
              ))}
            </div>
          )}

          <div className="resultado-acoes">
            <button type="button" className="btn-importar" onClick={() => navigate('/transacoes')}>
              Ver transações
              <ArrowRight size={16} />
            </button>
            <button type="button" className="btn-nova-importacao" onClick={limparEstado}>
              Fazer nova importação
            </button>
          </div>
        </div>
      )}
    </div>
  )
}