// Досье тезисов в исполнителе: хранится рядом с опытом, на мир не влияет. Правки проверяются целиком.
import { diag } from '../laws/params.js';
import { attachDossier, isPhilosynth, readPhilosynth } from '../io/philosynth.js';
import {
  checkDossier,
  dossierFile,
  dossierText,
  editDossier,
  equivalence,
  makeDossier,
  readDossier,
  recordExperiment,
  renewDossier,
  runExperiment,
  THESIS_FORMAT,
  worldOf,
} from '../io/thesis.js';

export function createTheses() {
  let dossier = null,
    now = null,
    revision = 0; // now — какая формализация открыта на экране
  const none = () => ({
    ok: false,
    diagnostics: [diag('thesis.none', '', 'Досье тезисов ещё нет.', 'Создайте его или откройте файл Philosynth.')],
  });
  const keep = r => {
    if (!r.dossier) return { ok: false, diagnostics: r.ds ?? r.diagnostics };
    dossier = r.dossier;
    revision++;
    return { ok: true, diagnostics: [], experiment: r.experiment ?? null, equivalence: r.equivalence ?? null };
  };
  return {
    get: () => dossier,
    link: () => now,
    leave() {
      now = null;
    },
    follow(thesis, form) {
      now = { thesis, form };
    },
    set(d) {
      dossier = d;
      revision++;
      if (!d) now = null;
      return { ok: true };
    },
    start(source) {
      return keep(
        (() => {
          const d = makeDossier(source ?? {}),
            ds = checkDossier(d);
          return ds.length ? { ds } : { dossier: d };
        })()
      );
    },
    edit: (kind, q) => (dossier ? keep(editDossier(dossier, kind, q)) : none()),
    run: (t, f) => (dossier ? keep(runExperiment(dossier, t, f)) : none()),
    compare: q => (dossier ? keep(equivalence(dossier, q)) : none()),
    record: q => (dossier ? keep(recordExperiment(dossier, q)) : none()),
    world: (t, f) => (dossier ? worldOf(dossier, t, f) : { world: null, diagnostics: none().diagnostics }),
    file: () => (dossier ? { ok: true, text: JSON.stringify(dossierFile(dossier)) } : none()),
    report: () => (dossier ? { ok: true, text: dossierText(dossier) } : none()),
    /** Вставить досье в копию документа, из которого взяты тезисы. */
    attach(html) {
      if (!dossier) return none();
      const r = readPhilosynth(String(html));
      if (!r.document) return { ok: false, diagnostics: r.diagnostics };
      if (r.document.source.concept !== dossier.source.concept)
        return {
          ok: false,
          diagnostics: [
            diag(
              'philosynth.other',
              '',
              `Это документ ${r.document.source.concept}, а досье — о ${dossier.source.concept}.`,
              'Выберите документ той же концепции.'
            ),
          ],
        };
      return {
        ok: true,
        text: attachDossier(html, dossierFile(dossier), dossierText(dossier)),
        revision: r.document.source.revision,
      };
    },
    /** Разобрать файл; null — это не досье и не документ Philosynth. */
    inspect(text) {
      if (isPhilosynth(text)) {
        const r = readPhilosynth(text);
        if (!r.document) return { diagnostics: r.diagnostics };
        const inside = r.document.attached && readDossier(r.document.attached).dossier,
          base = inside ?? (dossier?.source.concept === r.document.source.concept ? dossier : null),
          d = renewDossier(base, r.document.source, r.document.theses),
          ds = checkDossier(d);
        return ds.length
          ? { diagnostics: ds }
          : {
              dossier: d,
              diagnostics: r.diagnostics,
              info: {
                from: 'philosynth',
                source: d.source,
                theses: d.theses.length,
                forms: d.theses.reduce((s, t) => s + t.forms.length, 0),
                experiments: d.experiments.length,
                renewed: !!base,
              },
            };
      }
      if (!text.slice(0, 200).includes(`"${THESIS_FORMAT}"`)) return null;
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        return { diagnostics: [diag('file.json', '', 'Файл повреждён: это не JSON.')] };
      }
      const r = readDossier(data);
      return r.dossier
        ? {
            dossier: r.dossier,
            diagnostics: [],
            info: {
              from: 'file',
              source: r.dossier.source,
              theses: r.dossier.theses.length,
              forms: r.dossier.theses.reduce((s, t) => s + t.forms.length, 0),
              experiments: r.dossier.experiments.length,
            },
          }
        : { diagnostics: r.diagnostics };
    },
    brief: () =>
      dossier
        ? {
            revision,
            concept: dossier.source.concept,
            title: dossier.source.title,
            theses: dossier.theses.length,
            forms: dossier.theses.reduce((s, t) => s + t.forms.length, 0),
            experiments: dossier.experiments.length,
            now,
          }
        : null,
  };
}
