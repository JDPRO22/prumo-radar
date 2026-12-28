const fs = require("fs");
const API = "https://pncp.gov.br/api/consulta/v1/contratacoes/proposta";
const VALOR_MAX = 100000;
const TERMOS = /\b(calcad|meio.fio|pintura|limpeza (predial|de terreno|urbana|e conserva|de fossa)|capina|roca(gem|da)|paisagis|jardinagem|poda|fossa|entulho|material(is)? eletric|ferrage|ferramenta|informatica|computador|eletrodomestic|audio|mobiliario|moveis|instrumentos? musica|papelaria|expediente|esportiv)/;
const FORA = /\b(medicament|hospitalar|odontolog|generos? aliment|combustive|veicul|asfalt|cbuq|pavimenta|semi.?integrada|contratacao integrada|projeto executivo|ambulatori|sob medida|marcenaria)/;
const CIDADES = /^(sao luis|sao jose de ribamar|paco do lumiar|raposa)$/;

const limpo = t => (t || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const espera = ms => new Promise(r => setTimeout(r, ms));
const brasilia = d => d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

async function baixar(url, opcoes = {}) {
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const t = await r.text();
      return t ? JSON.parse(t) : {};
    } catch (e) {
      if (n === 5) throw e;
      await espera(10000 * n);
    }
  }
}

async function buscar(agora) {
  const fim = new Date(+agora + 60 * 864e5).toISOString().slice(0, 10).replaceAll("-", "");
  const itens = [];
  for (let pagina = 1, total = 1; pagina <= total; pagina++) {
    const r = await baixar(`${API}?dataFinal=${fim}&uf=MA&pagina=${pagina}&tamanhoPagina=50`);
    total = r.totalPaginas || 0;
    itens.push(...(r.data || []));
    await espera(1000);
  }
  return itens;
}

function filtrar(itens, agora) {
  return itens.flatMap(c => {
    const texto = limpo(c.objetoCompra), fim = c.dataEncerramentoProposta;
    if (!fim || !TERMOS.test(texto) || FORA.test(texto) || (c.valorTotalEstimado || 0) > VALOR_MAX) return [];
    if (!limpo(c.situacaoCompraNome || "divulgada").includes("divulgada")) return [];
    if (!CIDADES.test(limpo(c.unidadeOrgao?.municipioNome))) return [];
    const prazo = new Date(fim.slice(0, 19) + "-03:00");
    if (!(prazo > agora)) return [];
    return [{
      id: c.numeroControlePNCP,
      orgao: c.orgaoEntidade?.razaoSocial || "?",
      cidade: c.unidadeOrgao?.municipioNome || "?",
      objeto: c.objetoCompra,
      valor: c.valorTotalEstimado || null,
      prazo: prazo.toISOString(),
      link: `https://pncp.gov.br/app/editais/${c.orgaoEntidade?.cnpj}/${c.anoCompra}/${c.sequencialCompra}`
    }];
  }).sort((a, b) => a.prazo.localeCompare(b.prazo));
}

async function avisarTelegram(texto) {
  await baixar(`https://api.telegram.org/bot${process.env.TELEGRAM_TOKEN}/sendMessage`, {
    method: "POST",
    body: new URLSearchParams({ chat_id: process.env.TELEGRAM_CHAT_ID, text: texto })
  });
  await espera(1000);
}

async function notificar(lista, estado, agora, enviar) {
  estado.vistos ||= {};
  let enviados = 0;
  for (const o of lista) {
    const dias = (new Date(o.prazo) - agora) / 864e5, v = estado.vistos[o.id];
    if (!v && dias < 3) continue;
    const titulo = !v ? "NOVA OPORTUNIDADE"
      : dias <= 1 && !v.a1 ? "PRAZO: MENOS DE 24 HORAS"
      : dias <= 3 && !v.a3 ? "PRAZO: MENOS DE 3 DIAS" : null;
    if (!titulo) continue;
    if (enviados === 15) break;
    const valor = o.valor ? o.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "não informado";
    await enviar(`${titulo}\n${o.orgao} (${o.cidade})\n${o.objeto.slice(0, 600)}\nValor: ${valor}\nPropostas até: ${brasilia(new Date(o.prazo))} (Brasília)\n${o.link}`);
    estado.vistos[o.id] = { a3: dias <= 3, a1: dias <= 1 };
    enviados++;
  }
  const hoje = brasilia(agora).slice(0, 8);
  if (estado.resumo !== hoje) {
    await enviar(`Radar ativo. Compatíveis e abertas: ${lista.length}. Avisos enviados agora: ${enviados}.`);
    estado.resumo = hoje;
  }
}

function guardar(lista) {
  const antigos = fs.existsSync("oportunidades.json") ? JSON.parse(fs.readFileSync("oportunidades.json")).lista : [];
  const todos = new Map(antigos.map(o => [o.id, { ...o, fora: true }]));
  lista.forEach(o => todos.set(o.id, o));
  return [...todos.values()];
}

async function main() {
  const agora = new Date();
  const estado = fs.existsSync("estado.json") ? JSON.parse(fs.readFileSync("estado.json")) : {};
  try {
    const lista = filtrar(await buscar(agora), agora);
    fs.writeFileSync("oportunidades.json", JSON.stringify({ atualizado: agora.toISOString(), lista: guardar(lista) }));
    await notificar(lista, estado, agora, avisarTelegram);
  } catch (e) {
    await avisarTelegram("ATENÇÃO: o radar falhou. Confira o PNCP manualmente.");
    throw e;
  } finally {
    fs.writeFileSync("estado.json", JSON.stringify(estado));
  }
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { filtrar, notificar };
