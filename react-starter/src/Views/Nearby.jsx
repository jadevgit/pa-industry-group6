import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "../Components/Loading";
import NearbyList from "../Components/NearbyList";
import NearbyMap from "../Components/NearbyMap";
import PageHeader from "../Components/PageHeader";
import SegmentedControl from "../Components/SegmentedControl";
import { useAuth } from "../context/AuthContext";
import { allowsPalRequests, palRequestKind } from "../utils/contactSettings";

const VIEW_OPTIONS = [
  { value: "map", label: "Map", icon: "map" },
  { value: "list", label: "List", icon: "list" },
];

const otherId = (pal, me) => (pal.userA === me ? pal.userB : pal.userA);
const requestPeer = (request, me) =>
  request.fromUser === me ? request.toUser : request.fromUser;

const Nearby = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState("map"); // map | list
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [palIds, setPalIds] = useState(() => new Set());
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const [incomingIds, setIncomingIds] = useState(() => new Set());
  const [sendingIds, setSendingIds] = useState(() => new Set());

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get("/users/nearby?limit=50"),
      api.get("/pals").catch(() => ({ data: [] })),
      api.get("/pals/requests").catch(() => ({ data: [] })),
    ])
      .then(([usersRes, palsRes, requestsRes]) => {
        if (cancelled) return;
        setUsers(usersRes.data);

        const pals = Array.isArray(palsRes.data) ? palsRes.data : [];
        const requests = Array.isArray(requestsRes.data) ? requestsRes.data : [];
        setPalIds(
          new Set(
            pals
              .map((pal) => otherId(pal, currentUser?.id))
              .filter(Boolean)
          )
        );
        setPendingIds(
          new Set(
            requests
              .filter(
                (request) =>
                  request.status === "pending" &&
                  request.fromUser === currentUser?.id
              )
              .map((request) => requestPeer(request, currentUser?.id))
              .filter(Boolean)
          )
        );
        setIncomingIds(
          new Set(
            requests
              .filter(
                (request) =>
                  request.status === "pending" &&
                  request.toUser === currentUser?.id
              )
              .map((request) => request.fromUser)
              .filter(Boolean)
          )
        );
        setError("");
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load nearby people.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  const onConnect = async (user) => {
    setNotice("");
    setActionError("");
    if (!user?.id || !allowsPalRequests(user.contact)) return false;
    const mode = user.contact?.mode || "direct_message";
    if (mode === "forum_only") return false;
    if (sendingIds.has(user.id) || pendingIds.has(user.id) || palIds.has(user.id)) return false;

    const kind = palRequestKind(user.contact);

    setSendingIds((prev) => new Set(prev).add(user.id));
    try {
      await api.post("/pals/requests", { toUser: user.id, kind, message: "" });
      setPendingIds((prev) => new Set(prev).add(user.id));
      setNotice(`Sent a connection request to ${user.displayName}.`);
      return true;
    } catch (err) {
      if (err?.response?.status === 409) {
        setActionError(`You already have a pending request with ${user.displayName}.`);
      } else if (err?.response?.status === 403) {
        setActionError(`${user.displayName} is not accepting pal requests right now.`);
      } else {
        setActionError("Couldn't send request. Try again.");
      }
      return false;
    } finally {
      setSendingIds((prev) => {
        const next = new Set(prev);
        next.delete(user.id);
        return next;
      });
    }
  };

  return (
    <section className="view">
      <PageHeader eyebrow="Around you" title="Soul Space">
        People near your area.
      </PageHeader>

      <div className="view-toolbar">
        <SegmentedControl
          label="Choose a view"
          name="nearby-view"
          value={view}
          onChange={setView}
          options={VIEW_OPTIONS}
        />
        {!loading && !error && (
          <p className="result-meta">
            {users.length} {users.length === 1 ? "person" : "people"} nearby
          </p>
        )}
      </div>

      {notice && <p role="status" className="alert success">{notice}</p>}
      {(error || actionError) && <p role="alert" className="alert error">{error || actionError}</p>}

      {loading ? (
        <Loading label="Looking around you…" />
      ) : view === "map" ? (
        <NearbyMap
          users={users}
          currentUser={currentUser}
          palIds={palIds}
          pendingIds={pendingIds}
          incomingIds={incomingIds}
          sendingIds={sendingIds}
          onConnect={onConnect}
        />
      ) : (
        <NearbyList
          users={users}
          currentUser={currentUser}
          palIds={palIds}
          pendingIds={pendingIds}
          sendingIds={sendingIds}
          onConnect={onConnect}
        />
      )}
    </section>
  );
};

export default Nearby;
