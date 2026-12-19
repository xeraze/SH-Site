import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { fetchChangelog, type Changelog, type ChangelogVersion } from "../api";
import { PortalLayout } from "../components/PortalLayout";
import "./Changelog.css";

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

function VersionBlock({ version, latest }: { version: ChangelogVersion; latest: boolean }) {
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
        {version.commits.length === 0 ? (
          <p className="chg-empty">Змін поки немає.</p>
        ) : (
          <ul className="chg-list">
            {version.commits.map((c) => (
              <li key={c.sha} className="chg-list__item">
                <a
                  className="chg-list__msg"
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  title={c.sha}
                >
                  {c.message}
                </a>
                {c.date && <span className="chg-list__date">{fmtDate(c.date)}</span>}
              </li>
            ))}
          </ul>
        )}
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
