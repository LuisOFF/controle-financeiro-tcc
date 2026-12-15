const prisma = require('../prisma')

async function listar(req, res) {
  const carteiras = await prisma.carteira.findMany({ where: { usuarioId: req.usuarioId } })
  res.json(carteiras)
}

async function criar(req, res) {
  const { nome, tipo, saldo, cor } = req.body
  if (!nome || !tipo)
    return res.status(400).json({ erro: 'Preencha nome e tipo.' })

  const carteira = await prisma.carteira.create({
    data: {
      nome,
      tipo,
      saldo: parseFloat(saldo) || 0,
      cor: cor || '#60a5fa',
      usuarioId: req.usuarioId
    }
  })
  res.json(carteira)
}

async function atualizar(req, res) {
  const { id } = req.params
  const carteiraId = parseInt(id, 10)
  const { nome, tipo, saldo, cor } = req.body

  if (!nome || !tipo)
    return res.status(400).json({ erro: 'Preencha nome e tipo.' })

  const existente = await prisma.carteira.findFirst({
    where: { id: carteiraId, usuarioId: req.usuarioId }
  })

  if (!existente)
    return res.status(404).json({ erro: 'Carteira não encontrada.' })

  const carteira = await prisma.carteira.update({
    where: { id: carteiraId },
    data: {
      nome,
      tipo,
      saldo: saldo !== undefined && saldo !== '' ? parseFloat(saldo) : existente.saldo,
      cor: cor || existente.cor,
    }
  })

  res.json(carteira)
}

async function remover(req, res) {
  const { id } = req.params
  await prisma.carteira.deleteMany({
    where: { id: parseInt(id), usuarioId: req.usuarioId }
  })
  res.json({ mensagem: 'Carteira removida.' })
}

module.exports = { listar, criar, atualizar, remover }