const el = (tag, texto) => Object.assign(document.createElement(tag), { textContent: texto });
const data = d => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

async function carregar() {
  const status = document.getElementById("status"), ul = document.getElementById("lista");
  try {
    const r = await fetch("oportunidades.json", { cache: "no-store" });
    if (!r.ok) throw new Error();
    const { atualizado, lista } = await r.json();
    const aberta = o => new Date(o.prazo) > new Date();
    const abertas = lista.filter(aberta).sort((a, b) => a.prazo.localeCompare(b.prazo));
    const velho = Date.now() - new Date(atualizado) > 864e5;
    status.textContent = `${abertas.length} oportunidades abertas. Atualizado em ${data(atualizado)}.` +
      (velho ? " ATENÇÃO: dados com mais de 24 horas. Verifique o radar." : "");
    const cartao = o => {
      const li = el("li", ""), falta = new Date(o.prazo) - Date.now(), urgente = falta > 0 && falta < 3 * 864e5;
      const nota = falta <= 0 ? " (ENCERRADA)" : o.fora ? " (fora do filtro atual)" : urgente ? " (menos de 3 dias)" : "";
      if (urgente) li.className = "urgente";
      const link = Object.assign(el("a", "Abrir edital"), { href: o.link, target: "_blank", rel: "noopener" });
      const valor = o.valor ? o.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "não informado";
      li.append(el("strong", `Até ${data(o.prazo)}${nota}`),
        el("div", `${o.orgao} (${o.cidade})`), el("p", o.objeto), el("div", `Valor: ${valor}`), link);
      return li;
    };
    ul.replaceChildren(...abertas.map(cartao));
  } catch {
    status.textContent = "Ainda não há dados. Rode o radar na aba Actions do GitHub.";
  }
}
carregar();
