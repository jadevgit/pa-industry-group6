import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchReports, fetchReport, actOnReport, fetchFlags, overrideFlag, resetStrikes, adminRemoveMessage, errorMessage, idOf } from "../services/api";
import ProfilePic from "../Components/ProfilePic";

const REASONS = {
  inappropriate: "Inappropriate messages",
  personal_info: "Asked for personal details",
  age: "Age doesn't seem right",
  bullying: "Bullying or harassment",
  spam: "Spam or fake account",
  other: "Something else",
};
const STATUS = {
  open: { label: "Open", cls: "st-open" },
  warned: { label: "Warning sent", cls: "st-warned" },
  banned: { label: "Banned", cls: "st-banned" },
  dismissed: { label: "Dismissed", cls: "st-dismissed" },
};
const when = (iso) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

const NotAllowed = () => (
  <div className="card"><p className="no-margin">Only the safety team can see this page.</p></div>
);

// ---------- List of reports ----------
export const AdminReports = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [flags, setFlags] = useState([]);
  const [tab, setTab] = useState("open");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.isAdmin) return;
    Promise.all([fetchReports(), fetchFlags()])
      .then(([r, f]) => {
        setReports(r.data);
        setFlags(f.data);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [user]);

  const reloadFlags = () => fetchFlags().then((res) => setFlags(res.data)).catch(() => {});
  const flagAction = async (f, action) => {
    try {
      if (action === "override") await overrideFlag(idOf(f));
      else await resetStrikes(idOf(f));
      await reloadFlags();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!user?.isAdmin) return <NotAllowed />;
  const open = reports.filter((r) => r.status === "open");
  const done = reports.filter((r) => r.status !== "open");
  const list = tab === "open" ? open : done;

  return (
    <div>
      <h1>Reports</h1>
      <p className="ios-footnote">Check what was reported, read the chat, then warn, ban or dismiss.</p>
      <div className="segmented" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "open"}
          className={tab === "open" ? "segment active" : "segment"} onClick={() => setTab("open")}>
          Open ({open.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === "auto"}
          className={tab === "auto" ? "segment active" : "segment"} onClick={() => setTab("auto")}>
          Auto ({flags.filter((f) => f.status === "active").length})
        </button>
        <button type="button" role="tab" aria-selected={tab === "done"}
          className={tab === "done" ? "segment active" : "segment"} onClick={() => setTab("done")}>
          Done ({done.length})
        </button>
      </div>
      {error && <div className="alert error">{error}</div>}
      {tab === "auto" ? (
        <>
          <p className="ios-footnote mt-1">
            Messages the swear filter blocked. Strike 3 is the last chance; strike 4 bans automatically.
            Tap <strong>Override</strong> if the filter got it wrong.
          </p>
          {flags.length === 0 ? (
            <div className="card mt-1"><p className="no-margin">Nothing blocked yet. 🎉</p></div>
          ) : (
            <ul className="ios-list mt-1">
              {flags.map((f) => (
                <li key={idOf(f)} className={`flag-row ${f.status === "overridden" ? "overridden" : ""}`}>
                  <div className="flag-top">
                    <ProfilePic photo={f.user?.photo} avatar={f.user?.avatar} size={40} label={f.user?.displayName || "User"} />
                    <div className="flag-who">
                      <strong>{f.user?.displayName || "Deleted user"}</strong>
                      <span className="ios-list-subtitle">@{f.user?.username} · {f.where} · {when(f.createdAt)}</span>
                    </div>
                    <span className={`status-pill ${f.autoBanned ? "st-banned" : f.strike >= 3 ? "st-open" : "st-warned"}`}>
                      {f.status === "overridden" ? "Overridden" : f.autoBanned ? "Auto-banned" : `Strike ${f.strike}`}
                    </span>
                  </div>
                  <p className="flag-text">“{f.text}”</p>
                  <div className="flag-actions">
                    {f.status === "active" && (
                      <button type="button" className="small-btn secondary-btn" onClick={() => flagAction(f, "override")}>
                        Override (remove strike)
                      </button>
                    )}
                    {(f.user?.banned || (f.user?.strikes || 0) > 0) && (
                      <button type="button" className="small-btn" onClick={() => flagAction(f, "reset")}>
                        {f.user?.banned ? "Unban & clear strikes" : "Clear all strikes"}
                      </button>
                    )}
                    <span className="ios-list-subtitle">{f.user?.strikes || 0} strike{f.user?.strikes === 1 ? "" : "s"} now{f.user?.banned ? " · banned" : ""}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : loading ? (
        <div className="text-center mt-2"><span className="loader" /></div>
      ) : list.length === 0 ? (
        <div className="card mt-1"><p className="no-margin">{tab === "open" ? "No open reports. 🎉" : "Nothing here yet."}</p></div>
      ) : (
        <ul className="ios-list mt-1">
          {list.map((r) => (
            <li key={idOf(r)}>
              <button type="button" className="report-row" onClick={() => navigate(`/admin/reports/${idOf(r)}`)}>
                <ProfilePic photo={r.target?.photo} avatar={r.target?.avatar} size={48} label={r.target?.displayName || "User"} />
                <span className="report-row-text">
                  <span className="report-row-name">
                    {r.target?.displayName || "Deleted user"}
                    {r.target?.banned && <span className="status-pill st-banned">Banned</span>}
                  </span>
                  <span className="report-row-reason">{REASONS[r.reason] || r.reason}</span>
                  <span className="report-row-meta">
                    Reported by {r.reporter?.displayName || "someone"} · {when(r.createdAt)}
                  </span>
                </span>
                <span className={`status-pill ${STATUS[r.status]?.cls || ""}`}>{STATUS[r.status]?.label || r.status}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

// ---------- One report: details, chat log and actions ----------
export const AdminReportDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [confirmBan, setConfirmBan] = useState(false);

  const load = useCallback(() => {
    fetchReport(id).then((res) => setReport(res.data)).catch((err) => setError(errorMessage(err)));
  }, [id]);
  useEffect(() => { if (user?.isAdmin) load(); }, [user, load]);

  if (!user?.isAdmin) return <NotAllowed />;
  if (error) return <div className="alert error">{error}</div>;
  if (!report) return <div className="text-center mt-2"><span className="loader" /></div>;

  const act = async (action) => {
    setBusy(action);
    try {
      const res = await actOnReport(id, action, note.trim());
      setReport(res.data);
      setNote("");
      setConfirmBan(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const { target, reporter, chat } = report;
  const nameOf = (uid) => (uid === target?.id ? target?.displayName : uid === reporter?.id ? reporter?.displayName : "Unknown");
  const st = STATUS[report.status] || { label: report.status };

  return (
    <div className="admin-detail">
      <button type="button" className="text-back" onClick={() => navigate("/admin/reports")}>‹ Reports</button>

      <div className="card admin-people">
        <div className="admin-person">
          <ProfilePic photo={target?.photo} avatar={target?.avatar} size={56} label={target?.displayName || "User"} />
          <div>
            <div className="admin-person-role">Reported</div>
            <div className="admin-person-name">{target?.displayName || "Deleted user"}</div>
            <div className="ios-list-subtitle">
              @{target?.username} · {target?.ageGroup === "under18" ? "13–17" : "Adult"}
              {target?.ageVerified ? " · age verified" : " · age not verified"}
            </div>
            <div className="ios-list-subtitle">
              {target?.warningCount || 0} previous warning{target?.warningCount === 1 ? "" : "s"} ·{" "}
              {report.otherReports} other report{report.otherReports === 1 ? "" : "s"}
            </div>
          </div>
        </div>
        <div className="admin-person">
          <ProfilePic photo={reporter?.photo} avatar={reporter?.avatar} size={40} label={reporter?.displayName || "User"} />
          <div>
            <div className="admin-person-role">Reported by</div>
            <div className="admin-person-name small">{reporter?.displayName} <span className="ios-list-subtitle">@{reporter?.username}</span></div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="admin-reason">
          <span>⚑ {REASONS[report.reason] || report.reason}</span>
          <span className={`status-pill ${st.cls || ""}`}>{st.label}</span>
        </div>
        {report.details && <p className="admin-quote">“{report.details}”</p>}
        <div className="ios-list-subtitle">{when(report.createdAt)}</div>
      </div>

      <h3 className="ios-section-header">Full chat log ({chat.length} messages)</h3>
      <div className="card admin-chat">
        {chat.length === 0 ? (
          <p className="no-margin ios-footnote">These two people haven't messaged each other.</p>
        ) : (
          chat.map((m) => (
            <div key={idOf(m)} className={`log-line ${m.from === target?.id ? "log-target" : "log-other"}`}>
              <div className="log-head">
                <strong>{nameOf(m.from)}</strong>
                <span>{when(m.createdAt)}</span>
              </div>
              <div className={`log-body ${m.removedByAdmin ? "log-removed" : ""}`}>{m.body}</div>
              {m.removedByAdmin ? (
                <div className="log-note">🛡️ Removed: they now see "Message removed by the safety team"</div>
              ) : (
                <button type="button" className="log-remove" onClick={async () => {
                  try { await adminRemoveMessage(idOf(m)); load(); } catch (err) { setError(errorMessage(err)); }
                }}>🗑 Remove message</button>
              )}
            </div>
          ))
        )}
      </div>

      <h3 className="ios-section-header">Take action</h3>
      <div className="card admin-actions">
        <label htmlFor="adminNote" className="admin-note-label">Message to {target?.displayName || "them"} (optional)</label>
        <textarea id="adminNote" className="report-details" rows={3} value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Please don't ask other members for money or bank details." />

        {target?.banned ? (
          <button type="button" className="wide-btn secondary-btn" disabled={!!busy} onClick={() => act("unban")}>
            Lift the ban
          </button>
        ) : (
          <>
            <button type="button" className="wide-btn action-warn" disabled={!!busy} onClick={() => act("warn")}>
              ⚠️ {busy === "warn" ? "Sending…" : "Send a warning"}
            </button>
            {confirmBan ? (
              <div className="ban-confirm">
                <p className="no-margin">Ban {target?.displayName}? They'll be logged out and can't sign in again.</p>
                <div className="ban-buttons">
                  <button type="button" className="action-ban" disabled={!!busy} onClick={() => act("ban")}>
                    {busy === "ban" ? "Banning…" : "Yes, ban"}
                  </button>
                  <button type="button" className="secondary-btn" onClick={() => setConfirmBan(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <button type="button" className="wide-btn action-ban" disabled={!!busy} onClick={() => setConfirmBan(true)}>
                ⛔ Ban account
              </button>
            )}
          </>
        )}
        {report.status === "open" ? (
          <button type="button" className="wide-btn secondary-btn" disabled={!!busy} onClick={() => act("dismiss")}>
            Dismiss report (no action)
          </button>
        ) : (
          <button type="button" className="link-btn" disabled={!!busy} onClick={() => act("reopen")}>Re-open report</button>
        )}
      </div>
    </div>
  );
};
