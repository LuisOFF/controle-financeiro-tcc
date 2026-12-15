import { useState, useEffect, useMemo, useRef } from 'react'
import { Search, ChevronDown, X, Check } from 'lucide-react'
import './SeletorCategoriaBusca.css'

export default function SeletorCategoriaBusca({
  value,
  onChange,
  categorias = [],
  categoriasComOrcamento = [],
  placeholder = 'Buscar ou selecionar categoria...',
}) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState('')
  const [indiceDestaque, setIndiceDestaque] = useState(0)
  const containerRef = useRef(null)
  const inputRef = useRef(null)

  const setOrcamentos = useMemo(() => {
    return new Set(
      (categoriasComOrcamento || [])
        .filter(Boolean)
        .map((c) => String(c).trim().toLowerCase())
    )
  }, [categoriasComOrcamento])

  const categoriasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return categorias
    return categorias.filter((cat) => cat.toLowerCase().includes(termo))
  }, [categorias, busca])

  useEffect(() => {
    setIndiceDestaque(0)
  }, [busca, aberto])

  useEffect(() => {
    function handleClickFora(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setAberto(false)
        setBusca('')
      }
    }
    document.addEventListener('mousedown', handleClickFora)
    return () => document.removeEventListener('mousedown', handleClickFora)
  }, [])

  function abrirLista() {
    setAberto(true)
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  function selecionarCategoria(cat) {
    onChange(cat)
    setAberto(false)
    setBusca('')
  }

  function handleKeyDown(e) {
    if (!aberto) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault()
        abrirLista()
      }
      return
    }

    if (e.key === 'Escape') {
      e.preventDefault()
      setAberto(false)
      setBusca('')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndiceDestaque((prev) =>
        categoriasFiltradas.length ? (prev + 1) % categoriasFiltradas.length : 0
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndiceDestaque((prev) =>
        categoriasFiltradas.length
          ? (prev - 1 + categoriasFiltradas.length) % categoriasFiltradas.length
          : 0
      )
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const escolhida = categoriasFiltradas[indiceDestaque]
      if (escolhida) {
        selecionarCategoria(escolhida)
      }
    }
  }

  const valorTemOrcamento = Boolean(
    value && setOrcamentos.has(String(value).trim().toLowerCase())
  )

  return (
    <div ref={containerRef} className="cat-busca-container">
      {!aberto ? (
        <button
          type="button"
          className="cat-busca-trigger"
          onClick={abrirLista}
          onKeyDown={handleKeyDown}
        >
          <span className="cat-busca-valor-wrap">
            <span className={`cat-busca-valor ${!value ? 'placeholder' : ''}`}>
              {value || placeholder}
            </span>
            {valorTemOrcamento && (
              <span className="cat-busca-badge">Orçamento</span>
            )}
          </span>
          <ChevronDown size={16} className="cat-busca-chevron" />
        </button>
      ) : (
        <div className="cat-busca-input-box">
          <Search size={15} className="cat-busca-lupa" />
          <input
            ref={inputRef}
            type="text"
            className="cat-busca-input"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
          />
          {busca && (
            <button
              type="button"
              className="cat-busca-limpar"
              onClick={() => {
                setBusca('')
                inputRef.current?.focus()
              }}
              title="Limpar busca"
            >
              <X size={14} />
            </button>
          )}
          <button
            type="button"
            className="cat-busca-limpar"
            onClick={() => {
              setAberto(false)
              setBusca('')
            }}
            title="Fechar lista"
          >
            <ChevronDown size={15} style={{ transform: 'rotate(180deg)' }} />
          </button>
        </div>
      )}

      {aberto && (
        <div className="cat-busca-lista" role="listbox">
          {categoriasFiltradas.length === 0 ? (
            <div className="cat-busca-vazio">
              Nenhuma categoria encontrada para &ldquo;{busca}&rdquo;.
            </div>
          ) : (
            categoriasFiltradas.map((cat, idx) => {
              const selecionada = cat === value
              const destacada = idx === indiceDestaque
              const temOrcamento = setOrcamentos.has(String(cat).trim().toLowerCase())

              return (
                <button
                  key={cat}
                  type="button"
                  role="option"
                  aria-selected={selecionada}
                  onMouseEnter={() => setIndiceDestaque(idx)}
                  onClick={() => selecionarCategoria(cat)}
                  className={[
                    'cat-busca-opcao',
                    selecionada ? 'selecionada' : '',
                    destacada ? 'destacada' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span className="cat-busca-opcao-esq">
                    <span>{cat}</span>
                    {temOrcamento && (
                      <span className="cat-busca-badge-item">Orçamento</span>
                    )}
                  </span>
                  {selecionada && <Check size={15} className="cat-busca-check" />}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}