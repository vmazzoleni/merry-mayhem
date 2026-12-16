import { h } from "../core/util.js?v=51";

/*
 * Minigame contract:
 *   id, title
 *   createRound(n)        → { data }  (stored in rooms/CODE/game/data, public to players)
 *   host.render(el, ctx)  → draws into el. ctx = { game, players, answers, actions, onError }
 *   player.render(el, ctx)→ draws into el. ctx = { game, myAnswer, actions, onError }
 * Host actions:   update(patch), close()
 * Player actions: submitAnswer(payload)
 */

const QUESTIONS = [
  { question: "Which Christmas dish is the best?", options: ["Raclette", "Fondue", "Roast with gravy"] },
  { question: "When should the Christmas tree go up?", options: ["Early December", "Just before Christmas", "Never, it's a fire hazard"] },
  { question: "Best Christmas movie?", options: ["Home Alone", "Love Actually", "Die Hard"] }
];
const IT = [
{question:"Qual è il miglior piatto natalizio?",options:["Raclette","Fondue","Arrosto con salsa"]},
{question:"Quando si fa l’albero di Natale?",options:["Inizio dicembre","Poco prima di Natale","Mai, rischio incendio"]},
{question:"Il miglior film di Natale?",options:["Mamma, ho perso l’aereo","Love Actually","Die Hard"]}];
const LETTERS = ["A", "B", "C"];

function tally(game, players, answers) {
  const counts = game.data.options.map(() => 0);
  const names = game.data.options.map(() => []);
  for (const [uid, p] of Object.entries(players)) {
    const a = answers[uid];
    if (a && counts[a.choice] !== undefined) {
      counts[a.choice]++;
      names[a.choice].push(p.name);
    }
  }
  return { counts, names };
}

export default {
  id: "quick-question",
  title: "Quick question",

  createRound(n) {
    const q = QUESTIONS[n % QUESTIONS.length];
    return { data: { question: q.question, options: q.options } };
  },

  host: {
    render(el, ctx) {
      const { game, players, answers, actions, onError, lang } = ctx;
      const t=(en,it)=>lang==="it"?it:en;
      const translated=lang==="it"?IT[QUESTIONS.findIndex(q=>q.question===game.data.question)]:null;
      const ids = Object.keys(players);
      const total = ids.length;
      const answered = ids.filter((id) => answers[id]).length;
      const opts = translated?.options || game.data.options;
      const nodes = [h("h2", { class: "question" }, translated?.question || game.data.question)];

      if (game.phase === "question") {
        nodes.push(
          h("ul", { class: "options" },
            opts.map((o, i) => h("li", { class: `option opt-${i}` }, h("span", { class: "letter" }, LETTERS[i]), o))),
          h("div", {},
            h("div", { class: "counter" }, `${answered} / ${total} ${t("answered","risposte")}`),
            h("div", { class: "bar" },
              h("div", { class: "fill", style: `width:${total ? (answered / total) * 100 : 0}%` }))),
          h("div", { class: "who" },
            ids.map((id) => h("span", { class: "chip" + (answers[id] ? " done" : "") }, players[id].name))),
          h("button", {
            class: "btn launch",
            onclick: () => {
              const { counts } = tally(game, players, answers);
              actions.update({ phase: "reveal", results: { counts } }).catch(onError);
            }
          }, t("Reveal answers","Mostra risposte"))
        );
      } else {
        const { counts, names } = tally(game, players, answers);
        const sum = counts.reduce((a, b) => a + b, 0);
        nodes.push(
          h("ul", { class: "results" },
            opts.map((o, i) => h("li", { class: `result opt-${i}` },
              h("div", { class: "result-head" }, h("span", { class: "letter" }, LETTERS[i]), o, h("strong", {}, String(counts[i]))),
              h("div", { class: "bar" }, h("div", { class: "fill", style: `width:${sum ? (counts[i] / sum) * 100 : 0}%` })),
              h("div", { class: "who" }, names[i].map((n) => h("span", { class: "chip" }, n)))
            ))),
          h("button", { class: "btn launch", onclick: () => actions.close().catch(onError) }, t("Back to lobby","Torna alla lobby"))
        );
      }
      el.replaceChildren(...nodes);
    }
  },

  player: {
    render(el, ctx) {
      const { game, myAnswer, actions, onError, lang } = ctx;
      const t=(en,it)=>lang==="it"?it:en;
      const translated=lang==="it"?IT[QUESTIONS.findIndex(q=>q.question===game.data.question)]:null;
      const opts = translated?.options || game.data.options;
      const head = h("h2", { class: "question" }, translated?.question || game.data.question);

      if (game.phase === "question") {
        if (myAnswer) {
          el.replaceChildren(head,
            h("div", { class: "card locked" }, t("Answer locked in","Risposta registrata"),
              h("div", { class: "mine" }, `${LETTERS[myAnswer.choice]} – ${opts[myAnswer.choice]}`)),
            h("p", { class: "hint" }, t("Waiting for the others…","In attesa degli altri…")));
          return;
        }
        const buttons = opts.map((o, i) => h("button", {
          class: `answer opt-${i}`,
          onclick: async () => {
            buttons.forEach((b) => (b.disabled = true));
            try {
              await actions.submitAnswer({ choice: i });
            } catch (err) {
              buttons.forEach((b) => (b.disabled = false));
              onError(err);
            }
          }
        }, h("span", { class: "letter" }, LETTERS[i]), o));
        el.replaceChildren(head, ...buttons);
        return;
      }

      // reveal
      const counts = (game.results && game.results.counts) || opts.map(() => 0);
      const sum = counts.reduce((a, b) => a + b, 0);
      el.replaceChildren(head,
        ...opts.map((o, i) => h("div", { class: `prow opt-${i}` + (myAnswer && myAnswer.choice === i ? " mine-row" : "") },
          h("div", { class: "phead" }, h("span", {}, `${LETTERS[i]} – ${o}${myAnswer && myAnswer.choice === i ? t("  (you)","  (tu)") : ""}`), h("span", {}, String(counts[i] || 0))),
          h("div", { class: "bar" }, h("div", { class: "fill", style: `width:${sum ? ((counts[i] || 0) / sum) * 100 : 0}%` })))),
        h("p", { class: "hint" }, t("Waiting for the host…","In attesa dell’host…")));
    }
  }
};
