import { useState, useRef, useEffect } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'

const MESES_CURTOS = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
]

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

function parseAnoMes(ym) {
  if (!ym || typeof ym !== 'string') return null
  const match = ym.slice(0, 7).match(/^(\d{4})-(\d{2})$/)
  if (!match) return null
  return { ano: Number(match[1]), mes: Number(match[2]) }
}

function parseDataCompleta(iso) {
  if (!iso || typeof iso !== 'string') return null
  const match = iso.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  return {
    ano: Number(match[1]),
    mes: Number(match[2]),
    dia: Number(match[3]),
  }
}

function formatarISO(ano, mes1Based, dia) {
  return `${ano}-${String(mes1Based).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

function isoParaBR(iso) {
  const p = parseDataCompleta(iso)
  if (!p) return ''
  return `${String(p.dia).padStart(2, '0')}/${String(p.mes).padStart(2, '0')}/${p.ano}`
}

function validarDataReal(dia, mes, ano) {
  if (ano < 1900 || ano > 2100) return false
  if (mes < 1 || mes > 12) return false
  const ultimoDia = new Date(ano, mes, 0).getDate()
  return dia >= 1 && dia <= ultimoDia
}

function aplicarMascaraDataBR(valor) {
  const digitos = String(valor || '').replace(/\D/g, '').slice(0, 8)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`
}

function formatarRotuloMes(value) {
  const parsed = parseAnoMes(value)
  if (!parsed) return 'Selecione o mês'
  return `${MESES_CURTOS[parsed.mes - 1].toLowerCase()} de ${parsed.ano}`
}

function obterGradeDias(ano, mes1Based) {
  const primeiroDiaSemana = new Date(ano, mes1Based - 1, 1).getDay()
  const totalDiasMes = new Date(ano, mes1Based, 0).getDate()
  const totalDiasMesAnterior = new Date(ano, mes1Based - 1, 0).getDate()

  const celulas = []

  for (let i = primeiroDiaSemana - 1; i >= 0; i--) {
    const diaAnt = totalDiasMesAnterior - i
    const mesAntDate = new Date(ano, mes1Based - 2, 1)
    celulas.push({
      dia: diaAnt,
      ano: mesAntDate.getFullYear(),
      mes: mesAntDate.getMonth() + 1,
      foraDoMes: true,
    })
  }

  for (let d = 1; d <= totalDiasMes; d++) {
    celulas.push({
      dia: d,
      ano,
      mes: mes1Based,
      foraDoMes: false,
    })
  }

  let proxDia = 1
  while (celulas.length % 7 !== 0) {
    const proxMesDate = new Date(ano, mes1Based, 1)
    celulas.push({
      dia: proxDia++,
      ano: proxMesDate.getFullYear(),
      mes: proxMesDate.getMonth() + 1,
      foraDoMes: true,
    })
  }

  return celulas
}

export default function SeletorMes({
  value,
  onChange,
  min,
  max,
  modo = 'mes',
  ariaLabel,
}) {
  const [aberto, setAberto] = useState(false)
  const [textoDigitado, setTextoDigitado] = useState(() => isoParaBR(value))
  const containerRef = useRef(null)

  const hoje = new Date()
  const parsedDia = parseDataCompleta(value)
  const parsedMes = parseAnoMes(value)

  const [anoVisivel, setAnoVisivel] = useState(
    parsedDia?.ano || parsedMes?.ano || hoje.getFullYear()
  )
  const [mesVisivel, setMesVisivel] = useState(
    parsedDia?.mes || parsedMes?.mes || hoje.getMonth() + 1
  )

  useEffect(() => {
    if (modo === 'dia') {
      const p = parseDataCompleta(value)
      if (p) {
        setAnoVisivel(p.ano)
        setMesVisivel(p.mes)
        setTextoDigitado(isoParaBR(value))
      } else if (!value) {
        setTextoDigitado('')
      }
    } else {
      const p = parseAnoMes(value)
      if (p) setAnoVisivel(p.ano)
    }
  }, [value, modo])

  useEffect(() => {
    function handleClickFora(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setAberto(false)
      }
    }
    if (aberto) {
      document.addEventListener('mousedown', handleClickFora)
    }
    return () => document.removeEventListener('mousedown', handleClickFora)
  }, [aberto])

  function mesDesabilitado(ano, mesIdx) {
    const ym = `${ano}-${String(mesIdx + 1).padStart(2, '0')}`
    if (min && ym < min.slice(0, 7)) return true
    if (max && ym > max.slice(0, 7)) return true
    return false
  }

  function diaDesabilitado(isoStr) {
    if (min && isoStr < min.slice(0, 10)) return true
    if (max && isoStr > max.slice(0, 10)) return true
    return false
  }

  function selecionarMes(mesIdx) {
    if (mesDesabilitado(anoVisivel, mesIdx)) return
    const ym = `${anoVisivel}-${String(mesIdx + 1).padStart(2, '0')}`
    onChange(ym)
    setAberto(false)
  }

  function mudarMesDia(delta) {
    const ref = new Date(anoVisivel, mesVisivel - 1 + delta, 1)
    setAnoVisivel(ref.getFullYear())
    setMesVisivel(ref.getMonth() + 1)
  }

  function selecionarDia(celula) {
    const iso = formatarISO(celula.ano, celula.mes, celula.dia)
    if (diaDesabilitado(iso)) return
    setTextoDigitado(isoParaBR(iso))
    onChange(iso)
    setAberto(false)
  }

  function handleDigitarData(e) {
    const mascarado = aplicarMascaraDataBR(e.target.value)
    setTextoDigitado(mascarado)

    if (mascarado.length === 0) {
      onChange('')
      return
    }

    if (mascarado.length === 10) {
      const [diaStr, mesStr, anoStr] = mascarado.split('/')
      const dia = Number(diaStr)
      const mes = Number(mesStr)
      const ano = Number(anoStr)

      if (validarDataReal(dia, mes, ano)) {
        const iso = formatarISO(ano, mes, dia)
        if (!diaDesabilitado(iso)) {
          setAnoVisivel(ano)
          setMesVisivel(mes)
          onChange(iso)
          return
        }
      }
    }

    // Enquanto digita incompleto ou inválido, limpa o ISO para evitar salvar data parcial
    if (value) onChange('')
  }

  function handleBlurInput() {
    // Se saiu com data incompleta/inválida mas havia valor anterior ou vazio, mantém limpo
    if (textoDigitado.length > 0 && textoDigitado.length < 10) {
      setTextoDigitado('')
      onChange('')
    } else if (textoDigitado.length === 10) {
      const [diaStr, mesStr, anoStr] = textoDigitado.split('/')
      if (!validarDataReal(Number(diaStr), Number(mesStr), Number(anoStr))) {
        setTextoDigitado('')
        onChange('')
      }
    }
  }

  function irParaHoje() {
    const ano = hoje.getFullYear()
    const mes = hoje.getMonth() + 1

    if (modo === 'dia') {
      const dia = hoje.getDate()
      const iso = formatarISO(ano, mes, dia)
      setAnoVisivel(ano)
      setMesVisivel(mes)
      if (!diaDesabilitado(iso)) {
        setTextoDigitado(isoParaBR(iso))
        onChange(iso)
      }
    } else {
      const ym = `${ano}-${String(mes).padStart(2, '0')}`
      setAnoVisivel(ano)
      onChange(ym)
    }
    setAberto(false)
  }

  const labelAcessivel = ariaLabel || (modo === 'dia' ? 'Selecionar data' : 'Selecionar mês')
  const valorDiaNormalizado = value ? value.slice(0, 10) : ''
  const hojeISO = formatarISO(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate())

  return (
    <div ref={containerRef} className={`seletor-mes ${modo === 'dia' ? 'seletor-mes--bloco' : ''}`}>
      {modo === 'dia' ? (
        <div className={`seletor-data-input-wrap ${aberto ? 'aberto' : ''}`}>
          <input
            type="text"
            inputMode="numeric"
            placeholder="dd/mm/aaaa"
            aria-label={labelAcessivel}
            value={textoDigitado}
            onChange={handleDigitarData}
            onBlur={handleBlurInput}
            className="seletor-data-input"
          />
          <button
            type="button"
            className="seletor-data-cal-btn"
            onClick={() => setAberto(prev => !prev)}
            aria-label="Abrir calendário"
            aria-expanded={aberto}
          >
            <Calendar size={15} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          aria-label={labelAcessivel}
          aria-expanded={aberto}
          className={`seletor-mes-btn ${aberto ? 'aberto' : ''}`}
          onClick={() => setAberto(prev => !prev)}
        >
          <span>{formatarRotuloMes(value)}</span>
          <Calendar size={14} className="seletor-mes-icone" />
        </button>
      )}

      {aberto && (
        <div
          role="dialog"
          aria-label={labelAcessivel}
          className={`seletor-mes-popover ${modo === 'dia' ? 'seletor-mes-popover--dia' : ''}`}
        >
          {modo === 'dia' ? (
            <>
              <div className="seletor-mes-topo">
                <button
                  type="button"
                  className="seletor-mes-nav"
                  onClick={() => mudarMesDia(-1)}
                  aria-label="Mês anterior"
                >
                  <ChevronLeft size={15} />
                </button>

                <strong className="seletor-mes-ano">
                  {MESES_CURTOS[mesVisivel - 1].toLowerCase()} de {anoVisivel}
                </strong>

                <button
                  type="button"
                  className="seletor-mes-nav"
                  onClick={() => mudarMesDia(1)}
                  aria-label="Próximo mês"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              <div className="seletor-data-semana">
                {DIAS_SEMANA.map((d, i) => (
                  <span key={i} className="seletor-data-dia-semana">
                    {d}
                  </span>
                ))}
              </div>

              <div className="seletor-data-grid">
                {obterGradeDias(anoVisivel, mesVisivel).map((celula, idx) => {
                  const iso = formatarISO(celula.ano, celula.mes, celula.dia)
                  const selecionado = valorDiaNormalizado === iso
                  const ehHoje = hojeISO === iso
                  const bloqueado = diaDesabilitado(iso)

                  return (
                    <button
                      key={`${iso}-${idx}`}
                      type="button"
                      disabled={bloqueado}
                      onClick={() => selecionarDia(celula)}
                      className={[
                        'seletor-data-dia',
                        celula.foraDoMes ? 'fora-mes' : '',
                        selecionado ? 'selecionado' : '',
                        ehHoje && !selecionado ? 'hoje' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {celula.dia}
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <>
              <div className="seletor-mes-topo">
                <button
                  type="button"
                  className="seletor-mes-nav"
                  onClick={() => setAnoVisivel(a => a - 1)}
                  aria-label="Ano anterior"
                >
                  <ChevronLeft size={15} />
                </button>

                <strong className="seletor-mes-ano">{anoVisivel}</strong>

                <button
                  type="button"
                  className="seletor-mes-nav"
                  onClick={() => setAnoVisivel(a => a + 1)}
                  aria-label="Próximo ano"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              <div className="seletor-mes-grid">
                {MESES_CURTOS.map((nomeMes, idx) => {
                  const ym = `${anoVisivel}-${String(idx + 1).padStart(2, '0')}`
                  const selecionado = value === ym
                  const bloqueado = mesDesabilitado(anoVisivel, idx)

                  return (
                    <button
                      key={nomeMes}
                      type="button"
                      disabled={bloqueado}
                      onClick={() => selecionarMes(idx)}
                      className={`seletor-mes-item ${selecionado ? 'selecionado' : ''}`}
                    >
                      {nomeMes}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          <div className="seletor-mes-rodape">
            <button
              type="button"
              className="seletor-mes-hoje"
              onClick={irParaHoje}
            >
              {modo === 'dia' ? 'Hoje' : 'Este mês'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}