const prisma = require('../prisma')

async function listar(req, res) {
  try {
    const metas = await prisma.meta.findMany({
      where: { usuarioId: req.usuarioId },
      orderBy: { id: 'asc' },
    })
    return res.json(metas)
  } catch (err) {
    console.error('Erro ao listar metas:', err)
    return res.status(500).json({ erro: 'Erro interno ao listar metas.' })
  }
}

async function criar(req, res) {
  try {
    const { nome, objetivo, atual, icone, cor } = req.body
    const objetivoNum = parseFloat(objetivo)
    const atualNum = atual === undefined || atual === '' ? 0 : parseFloat(atual)

    if (!nome || Number.isNaN(objetivoNum) || objetivoNum <= 0) {
      return res.status(400).json({ erro: 'Preencha nome e um objetivo válido.' })
    }
    if (Number.isNaN(atualNum)) {
      return res.status(400).json({ erro: 'Valor atual inválido.' })
    }

    const meta = await prisma.meta.create({
      data: {
        nome: String(nome).trim(),
        objetivo: objetivoNum,
        atual: atualNum,
        icone: icone || '🎯',
        cor: cor || '#4ade80',
        usuarioId: req.usuarioId,
      },
    })
    return res.json(meta)
  } catch (err) {
    console.error('Erro ao criar meta:', err)
    return res.status(500).json({ erro: 'Erro interno ao criar meta.' })
  }
}

async function atualizar(req, res) {
  try {
    const metaId = parseInt(req.params.id, 10)
    if (Number.isNaN(metaId)) {
      return res.status(400).json({ erro: 'ID de meta inválido.' })
    }

    const existente = await prisma.meta.findFirst({
      where: { id: metaId, usuarioId: req.usuarioId },
    })

    if (!existente) {
      return res.status(404).json({ erro: 'Meta não encontrada.' })
    }

    const { nome, objetivo, atual, icone, cor } = req.body
    const dados = {}

    if (nome !== undefined) {
      const nomeLimpo = String(nome).trim()
      if (!nomeLimpo) {
        return res.status(400).json({ erro: 'O nome da meta não pode ficar vazio.' })
      }
      dados.nome = nomeLimpo
    }

    if (objetivo !== undefined && objetivo !== '') {
      const objetivoNum = parseFloat(objetivo)
      if (Number.isNaN(objetivoNum) || objetivoNum <= 0) {
        return res.status(400).json({ erro: 'Objetivo inválido.' })
      }
      dados.objetivo = objetivoNum
    }

    if (atual !== undefined && atual !== '') {
      const atualNum = parseFloat(atual)
      if (Number.isNaN(atualNum)) {
        return res.status(400).json({ erro: 'Valor atual inválido.' })
      }
      dados.atual = atualNum
    }

    if (icone !== undefined) dados.icone = icone
    if (cor !== undefined) dados.cor = cor

    const atualizada = await prisma.meta.update({
      where: { id: metaId },
      data: dados,
    })

    return res.json(atualizada)
  } catch (err) {
    console.error('Erro ao atualizar meta:', err)
    return res.status(500).json({ erro: 'Erro interno ao atualizar meta.' })
  }
}

async function remover(req, res) {
  try {
    const metaId = parseInt(req.params.id, 10)
    if (Number.isNaN(metaId)) {
      return res.status(400).json({ erro: 'ID de meta inválido.' })
    }

    await prisma.meta.deleteMany({
      where: { id: metaId, usuarioId: req.usuarioId },
    })
    return res.json({ mensagem: 'Meta removida.' })
  } catch (err) {
    console.error('Erro ao remover meta:', err)
    return res.status(500).json({ erro: 'Erro interno ao remover meta.' })
  }
}

module.exports = { listar, criar, atualizar, remover }