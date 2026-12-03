import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { allowsDm } from "../utils/contactSettings";
import Avatar from "../Components/Avatar";
import DirectMessagePanel from "../Components/DirectMessagePanel";
import EmptyState from "../Components/EmptyState";
import Loading from "../Components/Loading";
import PageHeader from "../Components/PageHeader";

const otherId = (pal, me) => (pal.userA === me ? pal.userB : pal.userA);
const nameOf = (person) => person?.displayName || person?.username || "Soul Space member";
const messagePath = (id) => `/messages/${encodeURIComponent(id)}`;

const Messages = () => {
  const { user } = useAuth();
  const { peerId } = useParams();
  const [pals, setPals] = useState([]);
  const [threads, setThreads] = useState([]);
  const [people, setPeople] = useState({});
  const [peer, setPeer] = useState(null);
  const [peerStatus, setPeerStatus] = useState("idle"); // idle | loading | ready | error
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const myId = user?.id;

  // Sidebar: open conversations (/api/messages/threads) joined with pal profiles.
  const loadConversations = useCallback(async () => {
    try {
      const [palRes, threadRes] = await Promise.all([
        api.get("/pals"),
        api.get("/messages/threads").catch(() => ({ data: [] })),
      ]);
      const palList = Array.isArray(palRes.data) ? palRes.data : [];
      const threadList = Array.isArray(threadRes.data) ? threadRes.data : [];

      const ids = new Set(palList.map((pal) => otherId(pal, myId)).filter(Boolean));
      const entries = await Promise.all(
        [...ids].map(async (id) => {
          try {
            const res = await api.get(`/users/${encodeURIComponent(id)}`);
            return [id, res.data];
          } catch {
            return [id, null];
          }
        })
      );

      setPals(palList);
      setThreads(threadList);
      setPeople(Object.fromEntries(entries));
      setError("");
    } catch {
      setError("Couldn't load conversations.");
    } finally {
      setLoading(false);
    }
  }, [myId]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  // Conversation pane: load the peer for :peerId (may not be in `people` yet).
  useEffect(() => {
    if (!peerId) {
      setPeer(null);
      setPeerStatus("idle");
      return undefined;
    }
    let cancelled = false;
    setPeerStatus("loading");
    api
      .get(`/users/${encodeURIComponent(peerId)}`)
      .then((res) => {
        if (cancelled) return;
        setPeer(res.data);
        setPeerStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setPeer(null);
        setPeerStatus("error");
      });
    return () => { cancelled = true; };
  }, [peerId]);

  const isPal = Boolean(peerId) && pals.some((pal) => otherId(pal, myId) === peerId);
  const activeThread = threads.find((t) => t.otherUserId === peerId);
  // Only render the conversation once the loaded peer matches :peerId, so
  // switching conversations can't briefly load messages for the previous peer.
  const currentPeer = peerStatus === "ready" && peer?.id === peerId ? peer : null;
  const canMessage =
    isPal &&
    (activeThread?.canMessage ?? (allowsDm(user?.contact) && allowsDm(currentPeer?.contact)));

  const handleMessageSent = (msg) => {
    if (!peerId) return;
    setThreads((prev) => {
      const existing = prev.find((t) => t.otherUserId === peerId);
      const updated = {
        ...(existing || { palId: "", otherUserId: peerId, kind: "direct_message", canMessage }),
        lastMessage: msg,
      };
      return [updated, ...prev.filter((t) => t.otherUserId !== peerId)];
    });
  };

  const activeName = nameOf(currentPeer || peer);

  return (
    <section className="view dm-view">
      <PageHeader
        eyebrow="Direct messages"
        title="Messages"
        actions={<Link className="button button--secondary" to="/pals">Your pals</Link>}
      >
        7-day rolling conversations with your pals.
      </PageHeader>

      {error && <p role="alert" className="alert error">{error}</p>}

      {loading ? (
        <Loading label="Gathering your conversations…" />
      ) : (
        <div className="dm-layout">
          <aside className="dm-sidebar" aria-label="Open direct messages">
            <div className="dm-sidebar-head">
              <h2>Open DMs</h2>
              <span className="count-pill">{threads.length}</span>
            </div>

            {threads.length === 0 ? (
              <EmptyState title="No conversations yet" action={<Link className="button button--secondary" to="/pals">Find a pal</Link>}>
                Message a pal to start a 7-day rolling conversation.
              </EmptyState>
            ) : (
              <ul className="dm-sidebar-list">
                {threads.map((thread) => {
                  const person = people[thread.otherUserId] || null;
                  const name = nameOf(person);
                  const isActive = thread.otherUserId === peerId;
                  const snippet = thread.lastMessage?.body || "No messages yet.";
                  return (
                    <li key={thread.otherUserId}>
                      <Link
                        to={messagePath(thread.otherUserId)}
                        className={`dm-sidebar-item${isActive ? " is-active" : ""}`}
                        aria-current={isActive ? "page" : undefined}
                      >
                        <Avatar config={person?.avatar} size={32} label={`${name} avatar`} />
                        <span className="dm-sidebar-text">
                          <span className="dm-sidebar-name">{name}</span>
                          <span className="dm-sidebar-snippet">{snippet}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <div className="dm-conversation">
            {peerId ? (
              peerStatus === "error" ? (
                <p role="alert" className="alert error">Couldn't find that member.</p>
              ) : currentPeer ? (
                <DirectMessagePanel
                  key={peerId}
                  peer={currentPeer}
                  currentUser={user}
                  canMessage={canMessage}
                  onMessageSent={handleMessageSent}
                />
              ) : (
                <Loading label={`Loading conversation with ${activeName}…`} />
              )
            ) : (
              <EmptyState title="Pick a conversation">
                Choose an open DM from the sidebar, or message a pal to start one.
              </EmptyState>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default Messages;
