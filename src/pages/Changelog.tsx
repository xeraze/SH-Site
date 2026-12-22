import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { fetchChangelog, type Changelog, type ChangelogVersion } from "../api";
import { PortalLayout } from "../components/PortalLayout";
import { safeHref } from "../utils/links";
import "./Changelog.css";

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** Інлайн-розмітка опису: **жирний** і `код` — решта як звичайний текст. */
function inlineNotes(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      out.push(<strong key={`b${k++}`}>{tok.slice(2, -2)}</strong>);
    } else {
      out.push(
        <code key={`c${k++}`} style={{ fontFamily: "inherit" }}>
          {tok.slice(1, -1)}
        </code>,
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Мини-рендер опису релізу: ##-заголовки, списки «- », решта — абзаци. */
function renderNotes(body: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: string) => {
    if (list.length === 0) return;
    out.push(
      <ul className="chg-notes__list" key={`${key}-list`}>
        {list.map((t, i) => (
          <li key={i}>{inlineNotes(t)}</li>
        ))}
      </ul>,
    );
    list = [];
  };
  body.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) {
      flush(`b${i}`);
      return;
    }
    if (/^#{1,6}\s+/.test(line)) {
      flush(`b${i}`);
      out.push(
        <h4 className="chg-notes__h" key={`h${i}`}>
          {inlineNotes(line.replace(/^#+\s+/, ""))}
        </h4>,
      );
      return;
    }
    if (/^[-*]\s+/.test(line)) {
      list.push(line.replace(/^[-*]\s+/, ""));
      return;
    }
    flush(`b${i}`);
    out.push(
      <p className="chg-notes__p" key={`p${i}`}>
        {inlineNotes(line)}
      </p>,
    );
  });
  flush("end");
  return out;
}

function CommitList({ commits }: { commits: ChangelogVersion["commits"] }) {
  return (
    <ul className="chg-list">
      {commits.map((c) => {
        const href = safeHref(c.url);
        return (
          <li key={c.sha} className="chg-list__item">
            {href ? (
              <a
                className="chg-list__msg"
                href={href}
                target="_blank"
                rel="noreferrer"
                title={c.sha}
              >
                {c.message}
              </a>
            ) : (
              <span className="chg-list__msg" title={c.sha}>
                {c.message}
              </span>
            )}
            {c.date && <span className="chg-list__date">{fmtDate(c.date)}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function VersionBlock({ version, latest }: { version: ChangelogVersion; latest: boolean }) {
  const notes = version.body?.trim() || null;
  const hasCommits = version.commits.length > 0;
  return (
    <div className="p-block">
      <div className="p-block__head p-block__head--teal">
        {version.name === "У розробці" ? (
          <>У розробці</>
        ) : (
          <>Версія {version.name}</>
        )}
        {version.date && <span className="chg-ver__date">{fmtDate(version.date)}</span>}
        {latest && <span className="chg-ver__badge">поточна</span>}
      </div>
      <div className="p-block__body">
        {notes ? (
          <div className="chg-notes">{renderNotes(notes)}</div>
        ) : hasCommits ? null : (
          <p className="chg-empty">Змін поки немає.</p>
        )}
        {notes && hasCommits && (
          <details className="chg-commits">
            <summary>Комміти, що увійшли у релиз ({version.commits.length})</summary>
            <CommitList commits={version.commits} />
          </details>
        )}
        {!notes && hasCommits && <CommitList commits={version.commits} />}
      </div>
    </div>
  );
}

export function ChangelogPage() {
  const [data, setData] = useState<Changelog | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchChangelog().then((res) => {
      if (res) setData(res);
      else setFailed(true);
      setLoading(false);
    });
  }, []);

  const versions = data?.versions ?? [];

  return (
    <PortalLayout title="Список змін">
      <p className="p-lead">
        Що змінювалося на порталі: версії, виправлення та нові можливості.
        Список оновлюється автоматично з репозиторію проєкту.
      </p>

      {loading && <p className="chg-empty">Завантаження...</p>}

      {failed && (
        <div className="p-block">
          <div className="p-block__head">Список змін</div>
          <div className="p-block__body">
            <p className="chg-empty">
              Не вдалося завантажити список змін. Спробуйте пізніше або перегляньте
              репозиторій проєкту на GitHub.
            </p>
            <a
              className="chg-gh"
              href="https://github.com/xeraze/SH-Site"
              target="_blank"
              rel="noreferrer"
            >
              <Icon icon="mdi:github" width={16} height={16} />
              github.com/xeraze/SH-Site
            </a>
          </div>
        </div>
      )}

      {data && (
        <>
          {data.unreleased.commits.length > 0 && (
            <VersionBlock version={data.unreleased} latest />
          )}
          {versions.map((v) => (
            <VersionBlock key={v.name} version={v} latest={false} />
          ))}
          <a
            className="chg-gh"
            href="https://github.com/xeraze/SH-Site"
            target="_blank"
            rel="noreferrer"
          >
            <Icon icon="mdi:github" width={16} height={16} />
            Переглянути репозиторій на GitHub
          </a>
        </>
      )}
    </PortalLayout>
  );
}
