"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, CheckCircle2, ChevronDown, ClipboardList, Clock3, FileText, Languages, LoaderCircle, Sparkles, Users, WandSparkles } from "lucide-react";

type Language = "ru" | "en" | "fr";
type Task = { description: string; assignee: string | null; dueDate: string | null };
type Analysis = { summary: string; tasks: Task[] };
type Copy = {
  workspace: string; eyebrow: string; heroTitle: string; heroHighlight: string; heroCopy: string;
  stepOne: string; transcript: string; transcriptHint: string; tryExample: string; transcriptLabel: string;
  secure: string; placeholder: string; clear: string; analyze: string; analyzing: string; helper: string;
  loadingTitle: string; loadingCopy: string; stepTwo: string; resultTitle: string; resultCopy: string;
  completed: string; summaryTitle: string; summaryHint: string; tasksTitle: string;
  taskCount: (count: number) => string; noTasks: string; unspecified: string; another: string;
  footer: string; powered: string; emptyError: string; genericError: string; retry: string;
};

const languageNames: Record<Language, string> = { ru: "Русский", en: "English", fr: "Français" };

const copy: Record<Language, Copy> = {
  ru: {
    workspace: "Ваше рабочее пространство с ИИ", eyebrow: "МЕНЬШЕ ЗАМЕТОК, БОЛЬШЕ ДЕЙСТВИЙ",
    heroTitle: "Ваши встречи заслуживают", heroHighlight: "большей ясности.",
    heroCopy: "Превращайте расшифровки встреч в понятные резюме и конкретные следующие шаги за несколько секунд.",
    stepOne: "ШАГ 01", transcript: "Расшифровка", transcriptHint: "Вставьте текст вашей встречи ниже.", tryExample: "Попробовать пример",
    transcriptLabel: "РАСШИФРОВКА ВСТРЕЧИ", secure: "Безопасная обработка",
    placeholder: "Вставьте сюда расшифровку встречи...\n\nПример:\n« Мы решили запустить проект в пятницу. Анна подготовит макет... »",
    clear: "Очистить", analyze: "Создать итоги встречи", analyzing: "Идёт анализ...",
    helper: "ИИ анализирует текст. Ваша информация не публикуется.", loadingTitle: "Готовим итоги встречи", loadingCopy: "Находим решения и задачи...",
    stepTwo: "ШАГ 02", resultTitle: "Ваши итоги", resultCopy: "Вот главные пункты вашей встречи.", completed: "Анализ завершён",
    summaryTitle: "Резюме встречи", summaryHint: "Главные решения", tasksTitle: "Список задач",
    taskCount: (count) => `${count} ${count === 1 ? "задача" : count < 5 ? "задачи" : "задач"}`,
    noTasks: "На этой встрече задачи явно не были определены.", unspecified: "Ответственный и срок не указаны",
    another: "Анализировать другую встречу", footer: "Ясность начинается после встречи.", powered: "Работает на ИИ",
    emptyError: "Добавьте текст встречи перед запуском анализа.", genericError: "Произошла непредвиденная ошибка. Попробуйте ещё раз.", retry: "Повторить попытку",
  },
  en: {
    workspace: "Your AI workspace", eyebrow: "LESS NOTE-TAKING, MORE ACTION", heroTitle: "Your meetings deserve",
    heroHighlight: "more clarity.", heroCopy: "Turn meeting transcripts into clear summaries and concrete next steps in just a few seconds.",
    stepOne: "STEP 01", transcript: "Transcript", transcriptHint: "Paste your meeting transcript below.", tryExample: "Try an example",
    transcriptLabel: "MEETING TRANSCRIPT", secure: "Secure processing",
    placeholder: "Paste your meeting transcript here...\n\nExample:\n“ We decided to launch the project on Friday. Anna will prepare the mockup... ”",
    clear: "Clear", analyze: "Generate meeting notes", analyzing: "Analyzing...",
    helper: "AI analyzes your text. Your information is not displayed publicly.", loadingTitle: "Preparing your meeting notes", loadingCopy: "Identifying decisions and action items...",
    stepTwo: "STEP 02", resultTitle: "Your meeting notes", resultCopy: "Here are the key points from your meeting.", completed: "Analysis complete",
    summaryTitle: "Meeting summary", summaryHint: "Key decisions", tasksTitle: "Task list",
    taskCount: (count) => `${count} ${count === 1 ? "action" : "actions"} identified`, noTasks: "No tasks were explicitly defined during this meeting.",
    unspecified: "Owner and due date not specified", another: "Analyze another meeting", footer: "Clarity starts after the meeting.", powered: "Powered by AI",
    emptyError: "Add your meeting transcript before starting the analysis.", genericError: "Something unexpected happened. Please try again.", retry: "Try again",
  },
  fr: {
    workspace: "Votre espace de travail IA", eyebrow: "MOINS DE NOTES, PLUS D'ACTION", heroTitle: "Vos réunions méritent",
    heroHighlight: "plus de clarté.", heroCopy: "Transformez vos transcriptions en résumés clairs et en prochaines étapes concrètes. En quelques secondes.",
    stepOne: "ÉTAPE 01", transcript: "La transcription", transcriptHint: "Collez le texte de votre réunion ci-dessous.", tryExample: "Essayer un exemple",
    transcriptLabel: "TRANSCRIPTION DE RÉUNION", secure: "Traitement sécurisé",
    placeholder: "Collez ici la transcription de votre réunion...\n\nExemple :\n« Nous avons décidé de lancer le projet vendredi. Sarah préparera la maquette... »",
    clear: "Effacer", analyze: "Générer le compte rendu", analyzing: "Analyse en cours...",
    helper: "L'IA analyse votre texte. Vos informations ne sont pas affichées publiquement.", loadingTitle: "Nous préparons votre compte rendu", loadingCopy: "Identification des décisions et des actions...",
    stepTwo: "ÉTAPE 02", resultTitle: "Votre compte rendu", resultCopy: "Voici les points essentiels de votre réunion.", completed: "Analyse terminée",
    summaryTitle: "Résumé de la réunion", summaryHint: "Les décisions à retenir", tasksTitle: "Liste des tâches",
    taskCount: (count) => `${count} action${count > 1 ? "s" : ""} identifiée${count > 1 ? "s" : ""}`,
    noTasks: "Aucune tâche n'a été explicitement définie pendant cette réunion.", unspecified: "Responsable et échéance non précisés",
    another: "Analyser une autre réunion", footer: "La clarté commence après la réunion.", powered: "Propulsé par l'IA",
    emptyError: "Ajoutez le texte de votre réunion avant de lancer l'analyse.", genericError: "Une erreur inattendue est survenue. Réessayez.", retry: "Réessayer",
  },
};

const examples: Record<Language, string> = {
  ru: `Камиль: Добрый день. Цель встречи — завершить первую версию личного кабинета.
Нора: Я закончила первые экраны. Я подготовлю прототип в Figma и поделюсь им с командой.
Камиль: Отлично. Запуск первой версии запланирован на пятницу.
Яннис: Я проверю форму регистрации и сообщения об ошибках.
Нора: Я представлю прототип команде дизайнеров завтра.
Камиль: Хорошо, встретимся в четверг, чтобы обсудить прогресс.`,
  en: `Camille: Hello everyone. The goal is to finalize the first version of our client area.
Nora: I finished the first screens. I will prepare the Figma prototype and share it with the team.
Camille: Great. The first version is scheduled to launch on Friday.
Yanis: I will verify the registration form and test the error messages.
Nora: I will present the prototype to the design team tomorrow.
Camille: Perfect. Let's meet on Thursday to review our progress.`,
  fr: `Camille : Bonjour tout le monde. L'objectif est de finaliser la première version de notre espace client.
Nora : J'ai terminé les premiers écrans. Je vais préparer le prototype Figma et le partager avec l'équipe.
Camille : Très bien. La mise en ligne de la première version est prévue vendredi.
Yanis : Je peux prendre en charge la vérification du formulaire d'inscription et tester les messages d'erreur.
Nora : Je présenterai le prototype demain à l'équipe design.
Camille : Parfait. On se retrouve jeudi pour faire le point.`,
};

export default function Home() {
  const [language, setLanguage] = useState<Language>("ru");
  const [transcript, setTranscript] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const t = copy[language];

  useEffect(() => { document.documentElement.lang = language; }, [language]);

  function changeLanguage(nextLanguage: Language) {
    setLanguage(nextLanguage);
    setAnalysis(null);
    setError("");
    setLanguageOpen(false);
  }

  async function handleAnalyze() {
    if (!transcript.trim()) { setError(t.emptyError); setAnalysis(null); return; }
    setLoading(true); setError(""); setAnalysis(null);
    try {
      const response = await fetch("/api/summarize", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transcript, language }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message = typeof data === "object" && data !== null && "error" in data ? String(data.error) : t.genericError;
        throw new Error(message);
      }
      setAnalysis(data as Analysis);
    } catch (err) {
      console.error("Erreur lors de l'analyse :", err);
      const isNetworkError = err instanceof TypeError ||
        (err instanceof Error && err.message.toLowerCase().includes("failed to fetch"));
      if (isNetworkError) {
        setError(
          language === "fr"
            ? "Impossible de contacter le serveur. Vérifiez votre connexion et réessayez."
            : language === "en"
              ? "Unable to contact the server. Check your connection and try again."
              : "Не удалось связаться с сервером. Проверьте подключение и попробуйте снова."
        );
      } else {
        setError(t.genericError);
      }
    } finally { setLoading(false); }
  }

  function loadExample() { setTranscript(examples[language]); setAnalysis(null); setError(""); }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="MeetBrief AI accueil"><span className="brand-mark"><Sparkles size={19} /></span><span>meetbrief<span className="brand-accent">.</span></span></a>
        <div className="topbar-right">
          <span className="status-dot" /><span className="workspace-label">{t.workspace}</span>
          <div className="language-switcher">
            <button className="language-trigger" type="button" aria-label="Language" aria-expanded={languageOpen} onClick={() => setLanguageOpen((open) => !open)}>
              <Languages size={15} />
              <span>{languageNames[language]}</span>
              <ChevronDown className={languageOpen ? "language-chevron open" : "language-chevron"} size={14} />
            </button>
            {languageOpen && (
              <div className="language-menu" role="menu">
                {(Object.keys(languageNames) as Language[]).map((code) => (
                  <button className={code === language ? "language-option active" : "language-option"} key={code} type="button" role="menuitem" onClick={() => changeLanguage(code)}>
                    <span className="language-option-mark">{code === language ? <Check size={13} /> : null}</span>
                    <span>{languageNames[code]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      <section className="hero"><div className="eyebrow"><WandSparkles size={14} /> {t.eyebrow}</div><h1>{t.heroTitle}<br /><span>{t.heroHighlight}</span></h1><p className="hero-copy">{t.heroCopy}</p></section>

      <section className="workspace">
        <div className="section-heading"><div><div className="step-label">{t.stepOne}</div><h2>{t.transcript}</h2><p>{t.transcriptHint}</p></div><button className="example-button" onClick={loadExample} type="button"><FileText size={15} /> {t.tryExample}</button></div>
        <div className="input-card"><div className="input-card-top"><span><span className="live-dot" /> {t.transcriptLabel}</span><span className="privacy-label">{t.secure}</span></div>
          <textarea value={transcript} onChange={(event) => { setTranscript(event.target.value); if (error) setError(""); }} placeholder={t.placeholder} maxLength={30000} aria-label={t.transcript} />
          <div className="input-footer"><span>{transcript.length.toLocaleString(language === "ru" ? "ru-RU" : language === "fr" ? "fr-FR" : "en-US")} / 30 000</span><button className="clear-button" onClick={() => { setTranscript(""); setAnalysis(null); setError(""); }} type="button" disabled={!transcript}>{t.clear}</button></div>
        </div>
        {error && (
          <div className="error-message" role="alert">
            <span>{error}</span>
            <button
              className="example-button"
              type="button"
              onClick={handleAnalyze}
              disabled={loading || !transcript.trim()}
            >
              <ArrowRight size={15} />
              {t.retry}
            </button>
          </div>
        )}
        <button className="analyze-button" onClick={handleAnalyze} disabled={loading}>{loading ? <><LoaderCircle className="spin" size={18} /> {t.analyzing}</> : <>{t.analyze} <ArrowRight size={18} /></>}</button>
        <p className="helper-text">{t.helper}</p>
      </section>

      {loading && <div className="loading-panel" role="status"><div className="loading-icon"><Sparkles size={21} /></div><div><strong>{t.loadingTitle}</strong><p>{t.loadingCopy}</p></div></div>}

      {analysis && <section className="results" aria-live="polite">
        <div className="results-heading"><div><div className="step-label">{t.stepTwo}</div><h2>{t.resultTitle}</h2><p>{t.resultCopy}</p></div><span className="success-pill"><CheckCircle2 size={14} /> {t.completed}</span></div>
        <article className="result-card summary-card"><div className="card-title"><span className="result-icon purple"><FileText size={18} /></span><div><h3>{t.summaryTitle}</h3><p>{t.summaryHint}</p></div></div><p className="summary-text">{analysis.summary}</p></article>
        <article className="result-card tasks-card"><div className="card-title"><span className="result-icon green"><ClipboardList size={18} /></span><div><h3>{t.tasksTitle}</h3><p>{t.taskCount(analysis.tasks.length)}</p></div></div>
          {analysis.tasks.length === 0 ? <div className="empty-tasks"><CheckCircle2 size={20} /><span>{t.noTasks}</span></div> : <div className="task-list">{analysis.tasks.map((task, index) => <div className="task-item" key={`${index}-${task.description}`}><span className="task-check"><Check size={14} /></span><div className="task-content"><p>{task.description}</p><div className="task-meta">{task.assignee && <span><Users size={13} /> {task.assignee}</span>}{task.dueDate && <span><Clock3 size={13} /> {task.dueDate}</span>}{!task.assignee && !task.dueDate && <span className="not-specified">{t.unspecified}</span>}</div></div></div>)}</div>}
        </article>
        <button className="reset-button" onClick={() => { setAnalysis(null); setError(""); }} type="button">{t.another} <ArrowRight size={16} /></button>
      </section>}

      <footer className="footer"><a className="brand footer-brand" href="#"><span className="brand-mark"><Sparkles size={15} /></span><span>meetbrief<span className="brand-accent">.</span></span></a><span>{t.footer}</span><span>{t.powered}</span></footer>
    </main>
  );
}
