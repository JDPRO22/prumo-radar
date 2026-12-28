const el = (tag, texto) => Object.assign(document.createElement(tag), { textContent: texto });
const data = d => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

async function carregar() {
  const status = document.getElementById("status"), ul = document.getElementById("lista");
  try {
    const r = await fetch("oportunidades.json", { cache: "no-store" });
    if (!r.ok) throw new Error();
    const { atualizado, lista } = await r.json();
    const abertas = lista.filter(o => new Date(o.prazo) > new Date());
    const velho = Date.now() - new Date(atualizado) > 864e5;
    status.textContent = `${abertas.length} oportunidades abertas. Atualizado em ${data(atualizado)}.` +
      (velho ? " ATENÇÃO: dados com mais de 24 horas. Verifique o radar." : "");
    ul.replaceChildren(...abertas.map(o => {
      const li = el("li", ""), urgente = new Date(o.prazo) - Date.now() < 3 * 864e5;
      if (urgente) li.className = "urgente";
      const link = Object.assign(el("a", "Abrir edital"), { href: o.link, target: "_blank", rel: "noopener" });
      const valor = o.valor ? o.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "não informado";
      li.append(el("strong", `Até ${data(o.prazo)}${urgente ? " (menos de 3 dias)" : ""}`),
        el("div", `${o.orgao} (${o.cidade})`), el("p", o.objeto), el("div", `Valor: ${valor}`), link);
      return li;
    }));
  } catch {
    status.textContent = "Ainda não há dados. Rode o radar na aba Actions do GitHub.";
  }
}
carregar();
