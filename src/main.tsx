import { DeviceCheck } from "./Check";
import { useEffect, useMemo, useDeferredValue, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { get, set, del } from "idb-keyval";
import {
  PenTool,
  Undo2,
  Redo2,
  Download,
  CheckCheck,
  Files,
  Settings2,
  Clipboard,
  Shuffle,
  Trash2,
  SlidersHorizontal,
  FileText,
  ChevronDown,
  Plus,
  Users,
  Copy,
  Star,
  Pencil,
  PanelLeft,
  Check,
  Upload,
} from "lucide-react";
import {
  create,
  writingStyle,
  example,
  initial,
  library,
  makeProfile,
  profile,
  uid,
  type Doc,
  type Library,
  type Profile,
} from "./model";
import { generate } from "./engine";
import { safe, download } from "./vector";
import { Settings, Modal, Icon, Select } from "./controls";
import { Studio, Mini } from "./Studio";
import { Preview } from "./Preview";
import { Export } from "./Export";
import "./style.css";
const root = createRoot(document.getElementById("root")!);
const key =
  "inkflow-library" +
  (location.pathname.startsWith("/inkflow/") ? "-inkflow" : "");
const welcomeNote =
  "Die Sonne ist warm.\n\nDie Erde dreht sich um die Sonne.\nDas Wasser ist im Sommer warm.";
function backup(data: Library | Profile) {
  const file = new File(
    [JSON.stringify(data)],
    ("name" in data ? safe(data.name) : "InkFlow") +
      "_" +
      new Date().toISOString().slice(0, 10) +
      ".json",
    { type: "application/json" },
  );
  download(file);
}
const title = (label: string, value = "") =>
  prompt(label, value)?.trim().slice(0, 100);
function App({ start, error }: { start: Library; error: boolean }) {
  const [welcome, dismiss] = useState(
    !start.profiles.length &&
      start.docs.length === 1 &&
      start.docs[0].text === example,
  );
  const [lib, write] = useState(start),
    [modal, open] = useState(""),
    [paper, tab] = useState(false),
    [focus, full] = useState(false),
    [panel, side] = useState("preview"),
    [page, go] = useState(0),
    [status, say] = useState("Saving…"),
    [message, notify] = useState("");
  const [queue, queueSet] = useState<string[]>([]);
  const [past, undo] = useState<Doc[]>([]),
    [future, redo] = useState<Doc[]>([]);
  const input = useRef<HTMLInputElement>(null),
    area = useRef<HTMLTextAreaElement>(null),
    disabled = useRef(error);
  const doc = lib.docs.find((d) => d.id === lib.active)!,
    p = lib.profiles.find((a) => a.id === doc.profile);
  const s = doc.style,
    text = doc.text,
    deferred = useDeferredValue(doc);
  const result = useMemo(() => {
    try {
      return generate(deferred, p);
    } catch {
      return null;
    }
  }, [deferred, p]);
  const missingLetters = p
    ? Array.from(
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZäöüÄÖÜßẞ",
      ).filter((c) => !p.glyphs[c]?.length)
    : [];
  const current = Math.min(page, (result?.pages.length || 1) - 1);
  const blocked =
    !result?.count ||
    doc !== deferred ||
    (!!result.missing.length &&
      (s.missing === "Stop export" ||
        (!!result.unsupported.length && s.missing !== "Skip")));
  function change(part: Partial<Library>) {
    write((prev) => ({ ...prev, ...part }));
  }
  function update(
    part: Partial<Doc>,
    extra: Partial<Library> = {},
    history = true,
  ) {
    if (part.text !== undefined && part.text.length > 150000) {
      notify("Split text into sections under 150,000 characters.");
      return;
    }
    if (history) {
      undo([...past.slice(-29), doc]);
      redo([]);
    }
    const next = {
      ...doc,
      ...part,
      ...(part.text !== undefined && !part.id ? { edits: {} } : {}),
      updated: Date.now(),
    };
    change({ docs: lib.docs.map((d) => (d === doc ? next : d)), ...extra });
  }
  function activate(d: Doc, docs = lib.docs) {
    if (docs.length > 500)
      return alert("Back up and remove unused documents before adding more.");
    change({ active: d.id, docs });
    undo([]);
    redo([]);
    go(0);
    open("");
    side("preview");
  }
  function saveProfile(a: Profile) {
    change({
      profiles: lib.profiles.map((b) =>
        b.id === a.id ? { ...a, updated: Date.now() } : b,
      ),
    });
  }
  function newDocument() {
    const d = create(lib.preferred);
    d.style = writingStyle(
      lib.profiles.find((a) => a.id === d.profile),
      d.style,
    );
    return d;
  }
  function add(a: Profile, edit = true, imported = false) {
    if (lib.profiles.length >= 100) {
      alert("Profile limit reached. Back up or delete an unused profile.");
      return;
    }
    queueSet([]);
    if (a.natural && imported && lib.docs.length < 500) {
      const sample = create(a.id, welcomeNote);
      sample.name = "School notes";
      sample.style = writingStyle(a, create().style);
      change({
        docs: [sample, ...lib.docs],
        active: sample.id,
        profiles: [a, ...lib.profiles],
        preferred: a.id,
      });
      undo([]);
      redo([]);
      go(0);
      side("preview");
      open("");
      dismiss(false);
      notify("Profile imported. Your previous document is in Documents.");
      return;
    }
    update(
      { profile: a.id },
      { profiles: [a, ...lib.profiles], preferred: a.id },
    );
    open(edit ? "Handwriting Studio" : "Profiles");
  }
  function newProfile() {
    dismiss(false);
    const n = title("Name your handwriting profile", "My handwriting");
    if (n) add(makeProfile(n));
  }
  function calibrate(k: string) {
    if (k.length > 24 || (p && p.extras.length >= 500))
      return alert(
        "Custom character limit reached. Use a shorter sequence or edit your text.",
      );
    const a = p ?? makeProfile("My handwriting");
    const next = { ...a, cursor: k, extras: [...new Set([k, ...a.extras])] };
    if (p) saveProfile(next);
    else add(next);
    queueSet([
      k,
      ...(result?.missing || []).filter((v) => v !== k && v.length <= 24),
    ]);
    open("Handwriting Studio");
  }
  useEffect(() => {
    document.documentElement.classList.toggle("dark", lib.dark);
    if (disabled.current) {
      say("Storage unavailable · back up");
      return;
    }
    say("Saving…");
    let live = true;
    const persist = () => {
      if (!disabled.current)
        set(key, lib)
          .then(() => live && say("Saved locally"))
          .catch(() => live && say("Save failed · back up"));
    };
    const timer = setTimeout(persist, 180);
    const hide = () => {
      if (document.hidden) persist();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", persist);
    return () => {
      live = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", persist);
    };
  }, [lib]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(t);
  }, [message]);
  async function restore(f: File) {
    try {
      if (f.size > 50000000) throw Error();
      const data = JSON.parse(await f.text());
      if (data && "glyphs" in data) {
        const a = profile.parse(data);
        add({ ...a, id: uid() }, false, true);
      } else {
        const next = library.parse(data);
        if (
          confirm("Replace all local documents and profiles with this backup?")
        ) {
          disabled.current = false;
          write(next);
          undo([]);
          redo([]);
          go(0);
          open("");
        }
      }
    } catch {
      alert(
        "Invalid InkFlow backup. Choose a version 1 JSON file up to 50 MB.",
      );
    }
  }
  const importButton = (
    <button onClick={() => input.current?.click()}>
      <Upload />
      Import backup
    </button>
  );
  function source(value: string) {
    dismiss(false);
    if (
      Object.keys(doc.edits).length &&
      !confirm(
        "Text changes reflow the page and clear word adjustments. Continue?",
      )
    )
      return;
    update({ text: value });
    go(0);
  }
  function rename() {
    const n = title("Document title", doc.name);
    if (n) update({ name: n });
  }
  return (
    <main className={(focus ? "focus " : "") + panel}>
      <input
        type="file"
        accept=".json,application/json"
        hidden
        ref={input}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) restore(f);
          e.target.value = "";
        }}
      />
      <header>
        <div className="brand">
          <b>
            <PenTool />
          </b>
          InkFlow
        </div>
        <button className="filename" onClick={() => open("Documents")}>
          <Files />
          <span>{doc.name}</span>
          <ChevronDown />
        </button>
        <div className="spacer" />
        {!!result?.missing.length && (
          <button
            className="warn"
            onClick={() => {
              side("source");
              requestAnimationFrame(() =>
                document.querySelector(".warning")?.scrollIntoView(),
              );
            }}
          >
            {s.missing === "Studio strokes" && !result.unsupported.length
              ? "Substitutes"
              : "Missing"}{" "}
            ({result.missing.length})
          </button>
        )}
        <small
          className={status.includes("back up") ? "toast" : "status"}
          role="status"
        >
          {status === "Saved locally" && <CheckCheck />}
          {status}
        </small>
        <Icon
          title="Undo"
          disabled={!past.length}
          action={() => {
            redo([...future, doc]);
            update(past.at(-1)!, {}, false);
            undo(past.slice(0, -1));
          }}
        >
          <Undo2 />
        </Icon>
        <Icon
          title="Redo"
          disabled={!future.length}
          action={() => {
            undo([...past, doc]);
            update(future.at(-1)!, {}, false);
            redo(future.slice(0, -1));
          }}
        >
          <Redo2 />
        </Icon>
        <Icon title="Settings" action={() => open("Settings")}>
          <Settings2 />
        </Icon>
        <button
          className="primary"
          disabled={blocked}
          onClick={() => open("Export document")}
        >
          <Download />
          Export
        </button>
      </header>
      <nav>
        {["source", "preview", "settings"].map((k, i) => (
          <button
            key={k}
            className={panel === k ? "active" : ""}
            onClick={() => side(k)}
          >
            {[<PanelLeft />, <FileText />, <SlidersHorizontal />][i]}
            {["Text", "Preview", "Style"][i]}
          </button>
        ))}
      </nav>
      <aside className="left">
        <div className="row">
          <h3>Writing profile</h3>
          <Icon title="Manage profiles" action={() => open("Profiles")}>
            <Users />
          </Icon>
        </div>
        <button
          aria-label="Select handwriting profile"
          className="profile"
          onClick={() => open("Profiles")}
        >
          <b>
            {p ? (
              <Mini
                sample={p.glyphs.D?.[0] ?? Object.values(p.glyphs).flat()[0]}
              />
            ) : (
              "Aa"
            )}
          </b>
          <span>
            {p?.name ||
              (s.missing === "Studio strokes" ? "Studio strokes" : "Caveat")}
            <small>
              {p
                ? Object.values(p.glyphs).filter((v) => v.length).length +
                  " entries · personal"
                : "Demo handwriting"}
            </small>
          </span>
          <ChevronDown />
        </button>
        <button
          className="link"
          onClick={() => {
            queueSet([]);
            p ? open("Handwriting Studio") : newProfile();
          }}
        >
          {p ? <Pencil /> : <Plus />}
          {p ? "Edit handwriting" : "Create handwriting profile"}
        </button>
        {p && !!missingLetters.length && (
          <button
            className="full vary"
            onClick={() => {
              saveProfile({ ...p, cursor: missingLetters[0] });
              queueSet(missingLetters);
              open("Handwriting Studio");
            }}
          >
            Finish alphabet · {missingLetters.length} left
          </button>
        )}
        {!p && (
          <button
            className="full vary"
            onClick={() =>
              update({
                style: {
                  ...s,
                  missing:
                    s.missing === "Studio strokes"
                      ? "Demo fallback"
                      : "Studio strokes",
                },
              })
            }
          >
            {s.missing === "Studio strokes"
              ? "Use Caveat outlines"
              : "Try editable ink"}
          </button>
        )}
        {welcome && !p && (
          <div className="welcome">
            <small>
              Have a handwriting profile? Import your JSON file to start.
            </small>
            <div className="row">
              <button
                className="link"
                onClick={() => {
                  dismiss(false);
                  side("preview");
                }}
              >
                Try demo
              </button>
              <button className="link" onClick={() => input.current?.click()}>
                Import profile
              </button>
            </div>
          </div>
        )}
        <hr />
        <div className="row">
          <h3>Source text</h3>
          <button
            className="link"
            onClick={async () => {
              try {
                const clip = await navigator.clipboard.readText();
                const a = area.current!;
                source(
                  text === example || text === welcomeNote
                    ? clip
                    : text.slice(0, a.selectionStart) +
                        clip +
                        text.slice(a.selectionEnd),
                );
              } catch {
                area.current?.focus();
                notify("Touch and hold in the text area, then choose Paste.");
              }
            }}
          >
            <Clipboard />
            Paste
          </button>
        </div>
        <div className="editor">
          <textarea
            ref={area}
            aria-label="Source text"
            placeholder="Type or paste your notes here…"
            value={text}
            onFocus={(e) => {
              if (text === example || text === welcomeNote) e.target.select();
            }}
            onChange={(e) => source(e.target.value)}
          />
          <div className="row">
            <small>
              {text.trim() ? text.trim().split(/\s+/).length : 0} words ·{" "}
              {Array.from(text).length} chars
            </small>
            <Icon title="Clear text" disabled={!text} action={() => source("")}>
              <Trash2 />
            </Icon>
          </div>
        </div>
        {!text && <button onClick={() => source(example)}>Load example</button>}
        {result?.missing.length ? (
          <div className="warning">
            <b>
              {s.missing === "Studio strokes" && !result.unsupported.length
                ? "Using Studio strokes"
                : "Missing characters"}
            </b>
            <small style={{ display: "block" }}>
              {s.missing === "Studio strokes" && !result.unsupported.length
                ? "These characters use built-in strokes."
                : "Tap a character to write it."}
            </small>
            <button
              className="link"
              onClick={() => calibrate(result.missing[0])}
            >
              Write missing characters ({result.missing.length})
            </button>
            <div>
              {result.missing.slice(0, 100).map((c) => (
                <button key={c} onClick={() => calibrate(c)}>
                  {c}
                </button>
              ))}
            </div>
            {!!result.unsupported.length && s.missing !== "Skip" && (
              <p>
                No fallback for {result.unsupported.join(" ")}. Add samples or
                choose Skip.
              </p>
            )}
            <Select
              label="Missing characters"
              options={[
                "Demo fallback",
                "Studio strokes",
                "Stop export",
                "Skip",
              ]}
              value={s.missing}
              change={(missing) =>
                update({
                  style: { ...s, missing: missing as typeof s.missing },
                })
              }
            />
          </div>
        ) : null}
        <button
          className="full vary"
          onClick={() => update({ seed: doc.seed + 1 })}
        >
          <Shuffle />
          Regenerate variation
        </button>
      </aside>
      {result ? (
        <Preview
          doc={deferred}
          l={result}
          page={current}
          go={go}
          focus={focus}
          toggle={() => full(!focus)}
          update={update}
        />
      ) : (
        <p>Document too large. Split into shorter sections.</p>
      )}
      <aside className="right">
        <div className="tabs row">
          <button className={!paper ? "active" : ""} onClick={() => tab(false)}>
            <SlidersHorizontal />
            Style
          </button>
          <button className={paper ? "active" : ""} onClick={() => tab(true)}>
            <FileText />
            Paper
          </button>
        </div>
        <Settings
          s={s}
          set={(part) => update({ style: { ...s, ...part } })}
          paper={paper}
        />
      </aside>
      {message && (
        <div role="alert" className="toast">
          {message}
        </div>
      )}
      {modal && (
        <Modal
          title={modal}
          close={() => {
            queueSet([]);
            open("");
          }}
        >
          {modal === "Handwriting Studio" && p && (
            <Studio
              p={p}
              queue={queue}
              save={saveProfile}
              done={() => {
                queueSet([]);
                open("");
              }}
            />
          )}
          {modal === "Export document" && result && (
            <Export doc={doc} layout={result} page={current} />
          )}
          {modal === "Profiles" && (
            <>
              <p>
                Choose a writing style. Caveat uses demo font outlines. Create a
                profile to capture your own pen strokes.
              </p>
              <button className="full primary" onClick={newProfile}>
                <Plus />
                Create profile
              </button>
              {importButton}
              {[
                { ...makeProfile("Caveat · Demo"), id: "demo" },
                ...lib.profiles,
              ].map((a) => (
                <div key={a.id}>
                  <hr />
                  <div className="row">
                    <button
                      onClick={() => {
                        update({ profile: a.id, style: writingStyle(a, s) });
                        open("");
                      }}
                    >
                      {doc.profile === a.id && <Check />}
                      <Mini sample={Object.values(a.glyphs).flat()[0]} />
                      {a.name}
                    </button>
                    <Icon
                      title="Set default"
                      action={() => change({ preferred: a.id })}
                    >
                      <Star
                        fill={a.id === lib.preferred ? "currentColor" : "none"}
                      />
                    </Icon>
                  </div>
                  {a.id !== "demo" && (
                    <div className="row">
                      <button
                        onClick={() => {
                          update({ profile: a.id, style: writingStyle(a, s) });
                          queueSet([]);
                          open("Handwriting Studio");
                        }}
                      >
                        Calibrate
                      </button>
                      <Icon
                        title="Rename"
                        action={() => {
                          const name = title("Profile name", a.name);
                          if (name) saveProfile({ ...a, name });
                        }}
                      >
                        <Pencil />
                      </Icon>
                      <Icon
                        title="Duplicate"
                        action={() =>
                          add(
                            {
                              ...a,
                              id: uid(),
                              name: (a.name + " copy").slice(0, 100),
                            },
                            false,
                          )
                        }
                      >
                        <Copy />
                      </Icon>
                      <Icon title="Export profile" action={() => backup(a)}>
                        <Download />
                      </Icon>
                      <Icon
                        title="Delete profile"
                        action={() => {
                          if (
                            confirm(
                              "Delete this profile? Documents using it will switch to Caveat.",
                            )
                          ) {
                            change({
                              profiles: lib.profiles.filter((b) => b !== a),
                              preferred:
                                lib.preferred === a.id ? "demo" : lib.preferred,
                              docs: lib.docs.map((d) =>
                                d.profile === a.id
                                  ? { ...d, profile: "demo" }
                                  : d,
                              ),
                            });
                            undo([]);
                            redo([]);
                          }
                        }}
                      >
                        <Trash2 />
                      </Icon>
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
          {modal === "Documents" && (
            <>
              <button
                className="primary full"
                onClick={() => {
                  if (lib.docs.length >= 500)
                    return alert(
                      "Document limit reached. Back up or delete an unused document.",
                    );
                  const d = newDocument();
                  activate(d, [d, ...lib.docs]);
                }}
              >
                <Plus />
                New document
              </button>
              <button onClick={rename}>Rename current</button>
              {[...lib.docs]
                .sort((a, b) => b.updated - a.updated)
                .map((d) => (
                  <div key={d.id} className="row">
                    <button onClick={() => activate(d)}>
                      {doc === d && <Check />}
                      {d.name}
                    </button>
                    <span className="spacer" />
                    <Icon
                      title="Duplicate document"
                      action={() => {
                        const a = {
                          ...d,
                          id: uid(),
                          created: Date.now(),
                          updated: Date.now(),
                          name: (d.name + " copy").slice(0, 100),
                        };
                        activate(a, [a, ...lib.docs]);
                      }}
                    >
                      <Copy />
                    </Icon>
                    <Icon
                      title="Delete document"
                      action={() => {
                        if (confirm("Delete " + d.name + "?")) {
                          const docs = lib.docs.filter((a) => a !== d);
                          if (!docs.length) docs.push(newDocument());
                          activate(d === doc ? docs[0] : doc, docs);
                        }
                      }}
                    >
                      <Trash2 />
                    </Icon>
                  </div>
                ))}
            </>
          )}
          {modal === "Settings" && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={lib.dark}
                  onChange={() => change({ dark: !lib.dark })}
                />
                Dark theme
              </label>
              <h3>Privacy & storage</h3>
              <p>
                {status}. Text, documents and pen samples stay in this browser’s
                IndexedDB. No analytics or AI uploads. Safari can remove local
                data. Back up regularly and before changing sites. JSON files
                are unencrypted.
              </p>
              <button className="full primary" onClick={() => backup(lib)}>
                Back up all data
              </button>
              {importButton}
              <button
                className="danger"
                onClick={async () => {
                  if (
                    confirm(
                      "Permanently erase all local profiles and documents?",
                    )
                  ) {
                    disabled.current = true;
                    try {
                      await del(key);
                      location.reload();
                    } catch {
                      alert(
                        "Storage deletion failed. Clear site data in Safari.",
                      );
                    }
                  }
                }}
              >
                Delete all local data
              </button>
              <h3>On iPad</h3>
              <p>
                Open in Safari and use Share → Add to Home Screen. Apple Pencil
                uses browser pointer events. PencilKit features are unavailable.
                Tap a word to move or edit it.
              </p>
              <DeviceCheck />
              <a download href="./InkFlow.zip">
                Download project archive
              </a>
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
get(key)
  .then((data) =>
    root.render(
      <App
        start={data === undefined ? initial() : library.parse(data)}
        error={false}
      />,
    ),
  )
  .catch(() => root.render(<App start={initial()} error />));
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
