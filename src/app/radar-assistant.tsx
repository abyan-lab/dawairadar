"use client";

import { AudioLines, Mic, Radar, Send, Trash2, TriangleAlert, Volume2, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useClinicalLanguage } from "./clinical";
import type { Medicine } from "./inventory";
import { interpretRadarInput, type RadarReply } from "./radar-assistant-engine";

type Turn = { id: string; question: string; reply: RadarReply };
type Recognition = {
  lang: string; interimResults: boolean; processLocally?: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type RecognitionConstructor = { new(): Recognition; available?: (options: { langs: string[]; processLocally: boolean }) => Promise<string> };
type SpeechWindow = Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };

const storageKey = "dawairadar-assistant-history-v1";
let memory = "[]";
let memoryOnly = false;
const starters = ["Rigix 10mg Saddar White Mosque ke paas", "Panadol, Augmentin, Risek", "Hayatabad mein open pharmacies"];
const speechOptions = [["en-US", "English"], ["ur-PK", "اردو"], ["en-PK", "Roman Urdu"]];

function subscribe(callback: () => void) {
  window.addEventListener(storageKey, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(storageKey, callback); window.removeEventListener("storage", callback); };
}

function historySnapshot() {
  if (memoryOnly) return memory;
  try { return window.localStorage.getItem(storageKey) ?? "[]"; } catch { return memory; }
}

function historyFrom(raw: string): Turn[] {
  try {
    const rows: unknown = JSON.parse(raw);
    return Array.isArray(rows) ? rows.slice(-20).filter((entry) => typeof entry?.id === "string" && typeof entry?.question === "string"
      && (["emergency", "advice", "unknown"].includes(entry.reply?.kind) || entry.reply?.kind === "search"
        && typeof entry.reply.query === "string" && typeof entry.reply.area === "string")) : [];
  } catch { return []; }
}

function saveHistory(turns: Turn[]) {
  memory = JSON.stringify(turns.slice(-20));
  try {
    if (turns.length) window.localStorage.setItem(storageKey, memory);
    else window.localStorage.removeItem(storageKey);
    memoryOnly = false;
  } catch { memoryOnly = true; }
  window.dispatchEvent(new Event(storageKey));
}

function appendHistory(question: string, reply: RadarReply) {
  const id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
  saveHistory([...historyFrom(historySnapshot()), { id, question, reply }]);
}

function speechRecognition() {
  const browser = window as SpeechWindow;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

function subscribeToSpeech() { return () => {}; }

const emergencyText = {
  en: "This could be an emergency. Call Rescue 1122 now and follow the dispatcher’s instructions. In Peshawar, Lady Reading Hospital (LRH), Khyber Teaching Hospital (KTH), and Hayatabad Medical Complex (HMC) have emergency departments.",
  ur: "یہ ہنگامی صورتحال ہو سکتی ہے۔ فوراً ریسکیو 1122 کو کال کریں اور ان کی ہدایات پر عمل کریں۔ پشاور میں لیڈی ریڈنگ ہسپتال (LRH)، خیبر ٹیچنگ ہسپتال (KTH) اور حیات آباد میڈیکل کمپلیکس (HMC) میں ایمرجنسی شعبے ہیں۔",
};
const adviceText = {
  en: "I hope you feel better soon. DawaiRadar only locates prescribed medicines at nearby pharmacies. Please ask a pharmacist or doctor for medical advice or a medicine recommendation.",
  ur: "افسوس ہے کہ آپ کی طبیعت ٹھیک نہیں۔ دوائی ریڈار صرف تجویز کردہ دوا قریبی اسٹورز پر تلاش کرتا ہے۔ طبی مشورے یا دوا کے انتخاب کے لیے فارماسسٹ یا ڈاکٹر سے رجوع کریں۔",
};

export function RadarAssistant({ catalog, neighborhoods, listVisible, apply }: {
  catalog: Medicine[]; neighborhoods: string[]; listVisible: boolean; apply: (query: string, area: string) => void;
}) {
  const { language, tr } = useClinicalLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const recognition = useRef<Recognition | null>(null);
  const [draft, setDraft] = useState("");
  const [speechChoice, setSpeechChoice] = useState("");
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState(false);
  const turns = historyFrom(useSyncExternalStore(subscribe, historySnapshot, () => "[]"));
  const micSupported = useSyncExternalStore(subscribeToSpeech, () => !!speechRecognition(), () => false);
  const playbackSupported = useSyncExternalStore(subscribeToSpeech, () => "speechSynthesis" in window, () => false);
  const speechLanguage = speechChoice || (language === "ur" ? "ur-PK" : "en-US");
  const latest = turns.at(-1)?.id;

  useEffect(() => {
    if (latest && history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [latest]);

  function submit(question: string) {
    const entry = question.trim().slice(0, 400);
    if (!entry) return;
    const reply = interpretRadarInput(entry, catalog, neighborhoods);
    appendHistory(entry, reply);
    setDraft("");
  }

  function close() {
    const session = recognition.current;
    recognition.current = null;
    try { session?.abort(); } catch { /* The browser may have ended recognition already. */ }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setListening(false);
  }

  async function listen() {
    if (recognition.current) { close(); return; }
    const SpeechRecognition = speechRecognition();
    if (!SpeechRecognition) return;
    const session = new SpeechRecognition();
    recognition.current = session;
    setSpeechError(false);
    setListening(true);
    session.lang = speechLanguage;
    session.interimResults = false;
    session.onresult = (event) => {
      if (recognition.current === session) setDraft(Array.from(event.results, (item) => item[0]?.transcript ?? "").join(" ").slice(0, 400));
    };
    session.onerror = (event) => { if (event.error !== "aborted") setSpeechError(true); };
    session.onend = () => { if (recognition.current === session) { recognition.current = null; setListening(false); } };
    try {
      if ("processLocally" in session && SpeechRecognition.available) {
        session.processLocally = await SpeechRecognition.available({ langs: [speechLanguage], processLocally: true }).catch(() => "") === "available";
      }
      if (dialog.current?.open && recognition.current === session) session.start();
    } catch {
      close();
      setSpeechError(true);
    }
  }

  function response(reply: RadarReply) {
    if (reply.kind === "emergency") return emergencyText[language];
    if (reply.kind === "advice") return adviceText[language];
    if (reply.kind === "search") {
      const selection = [reply.query, reply.area].filter(Boolean).join(" · ");
      return tr(`Ready to look up ${selection} on the main radar.`, `${selection} کو مرکزی ریڈار پر تلاش کیا جا سکتا ہے۔`);
    }
    return tr("Type the name on your prescription, a medicine pack, or a Peshawar area.", "نسخے یا پیک پر درج دوا کا نام، یا پشاور کا علاقہ لکھیں۔");
  }

  function speak(reply: RadarReply) {
    const utterance = new SpeechSynthesisUtterance(response(reply));
    utterance.lang = language === "ur" ? "ur-PK" : "en-US";
    const voice = window.speechSynthesis.getVoices().find((item) => item.localService && item.lang.startsWith(utterance.lang.split("-")[0]));
    if (voice) utterance.voice = voice;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  return <>
    <button type="button" aria-haspopup="dialog" className="button radar-mobile-trigger" onClick={() => dialog.current?.showModal()}>
      <AudioLines size={20} aria-hidden="true" />Speak or Type Your Medicine • <span lang="ur">بول کر دوا ڈھونڈیں</span>
    </button>
    <button type="button" aria-haspopup="dialog" className={`button radar-pulse-trigger ${listVisible ? "radar-pulse-raised" : ""}`} onClick={() => dialog.current?.showModal()}>
      <Radar size={20} aria-hidden="true" />{tr("Radar Assistant", "ریڈار معاون")}
    </button>
    <dialog ref={dialog} aria-labelledby="radar-assistant-heading" className="radar-assistant" onClose={close}>
      <div className="radar-assistant-inner">
        <header className="flex items-center justify-between gap-2 border-b border-slate-200 p-4">
          <h2 id="radar-assistant-heading" className="flex items-center gap-2 text-lg font-bold"><Radar size={21} aria-hidden="true" />{tr("Radar Assistant", "ریڈار معاون")}</h2>
          <div className="flex gap-1">
            <button type="button" className="field-icon-button px-1 text-sm" onClick={() => saveHistory([])}>
              <Trash2 size={16} aria-hidden="true" />{tr("Clear Chat", "گفتگو صاف کریں")}
            </button>
            <button type="button" className="field-icon-button" aria-label={tr("Close assistant", "معاون بند کریں")} onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
          </div>
        </header>
        <div className="radar-assistant-history p-4" ref={history} aria-live="polite">
          <p className="text-sm text-slate-600">{tr("Enter a medicine from your prescription or a Peshawar landmark. Chat stays on this device.", "نسخے کی دوا یا پشاور کا مقام لکھیں۔ گفتگو اسی ڈیوائس پر رہتی ہے۔")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {starters.map((starter) => <button key={starter} type="button" className="button button-outlined popular-search text-sm" onClick={() => submit(starter)}><bdi>{starter}</bdi></button>)}
          </div>
          {turns.map(({ id, question, reply }) => <article key={id} className="mt-4 space-y-2">
            <p dir="auto" className="rounded-xl bg-slate-100 p-3 font-semibold">{question}</p>
            {reply.kind === "emergency" ? <div role="alert" className="space-y-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-rose-950">
              <h3 className="flex items-center gap-2 font-bold"><TriangleAlert size={20} aria-hidden="true" />{tr("Emergency", "ہنگامی صورتحال")}</h3>
              <a className="button emergency-call" href="tel:1122">{tr("Call 1122", "1122 پر کال کریں")}</a>
              <p lang="en" dir="ltr">{emergencyText.en}</p><p lang="ur" dir="rtl">{emergencyText.ur}</p>
            </div> : reply.kind === "advice"
              ? <div className="space-y-2 rounded-xl border border-slate-200 p-3"><p lang="en" dir="ltr">{adviceText.en}</p><p lang="ur" dir="rtl">{adviceText.ur}</p></div>
              : <p className="rounded-xl border border-slate-200 p-3">{response(reply)}</p>}
            <div className="flex flex-wrap gap-2">
              {reply.kind === "search" && <button type="button" className="button button-primary" onClick={() => { dialog.current?.close(); apply(reply.query, reply.area); }}>{tr("Show on Main Radar", "مرکزی ریڈار پر دکھائیں")}</button>}
              {playbackSupported && <button type="button" className="button button-outlined" onClick={() => speak(reply)}><Volume2 size={16} aria-hidden="true" />{tr("Read aloud", "آواز میں سنیں")}</button>}
            </div>
          </article>)}
        </div>
        <form className="space-y-2 border-t border-slate-200 p-4" onSubmit={(event) => { event.preventDefault(); submit(draft); }}>
          <label className="clinical-label">{tr("Type a medicine or location", "دوا یا مقام لکھیں")}
            <input className="clinical-input" dir="auto" value={draft} maxLength={400} onChange={(event) => setDraft(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="button button-primary" disabled={!draft.trim()}><Send size={17} aria-hidden="true" />{tr("Search assistant", "معاون سے تلاش کریں")}</button>
            {micSupported && <>
              <select aria-label={tr("Speech language", "آواز کی زبان")} className="clinical-input !w-auto" value={speechLanguage}
                onChange={(event) => setSpeechChoice(event.target.value)}>
                {speechOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button type="button" className="button button-outlined" aria-pressed={listening} onClick={() => { void listen(); }}>
                <Mic size={17} aria-hidden="true" />{listening ? tr("Stop microphone", "مائیک بند کریں") : tr("Speak", "بولیں")}
              </button>
            </>}
          </div>
          {micSupported && <p className="text-xs text-slate-600">{tr("Your browser may use its own speech service to transcribe your microphone.", "براؤزر آواز لکھنے کے لیے اپنی اسپیچ سروس استعمال کر سکتا ہے۔")}</p>}
          {speechError && <p role="status" className="text-sm text-rose-800">{tr("Voice input is unavailable. You can type here.", "آواز دستیاب نہیں۔ یہاں لکھ کر تلاش کریں۔")}</p>}
        </form>
      </div>
    </dialog>
  </>;
}
