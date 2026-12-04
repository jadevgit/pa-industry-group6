import { act, render, screen, fireEvent, within } from "@testing-library/react";
import NearbyMap from "./NearbyMap";

const mockNavigate = jest.fn();
const mockAddLayer = jest.fn();
const mockAddSource = jest.fn();
const mockSetLayoutProperty = jest.fn();
const mockEaseTo = jest.fn();
const mockFitBounds = jest.fn();
const mockMarkers = [];
let mockProject = () => ({ x: 200, y: 220 });
let mockUnproject = (point) => ({ lng: point.x / 10000, lat: point.y / 10000 });
let mockMapInstance = null;
let mockZoom = 12;
let mockHeatData = null;

jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  }),
  { virtual: true }
);

jest.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}), { virtual: true });
jest.mock("maplibre-gl", () => {
  class MockMap {
    constructor(opts) {
      this.container = opts.container;
      this.handlers = {};
      this.layers = [{ id: "building", type: "fill" }, { id: "place_label", type: "symbol" }];
      this.sources = {};
      mockMapInstance = this;
    }
    addControl() {}
    on(event, fn) {
      this.handlers[event] = this.handlers[event] || [];
      this.handlers[event].push(fn);
      if (event === "style.load") fn();
    }
    off() {}
    getStyle() {
      return {
        sources: { openmaptiles: { type: "vector" } },
        layers: this.layers,
      };
    }
    getLayer(id) {
      return this.layers.find((l) => l.id === id);
    }
    getZoom() {
      return mockZoom;
    }
    addSource(id, config) {
      mockAddSource(id, config);
      this.sources[id] = {
        setData: (data) => {
          mockHeatData = data;
        },
      };
    }
    getSource(id) {
      return this.sources[id];
    }
    setLayoutProperty(id, property, value) {
      mockSetLayoutProperty(id, property, value);
    }
    setPaintProperty() {}
    addLayer(layer, beforeId) {
      mockAddLayer(layer, beforeId);
      this.layers.push(layer);
    }
    project(lngLat) {
      return mockProject(lngLat);
    }
    unproject(point) {
      return mockUnproject(point);
    }
    easeTo(args) {
      mockEaseTo(args);
    }
    fitBounds(bounds, args) {
      mockFitBounds(bounds, args);
    }
    setCenter() {}
    setZoom() {}
    loaded() {
      return true;
    }
    remove() {}
  }

  class MockMarker {
    constructor({ element }) {
      this.element = element;
      mockMarkers.push(element);
    }
    setLngLat() {
      return this;
    }
    addTo(map) {
      map.container.appendChild(this.element);
      return this;
    }
    remove() {
      this.element.remove();
    }
  }

  class MockLngLatBounds {
    extend() {}
    getCenter() {
      return { lng: -0.1278, lat: 51.5074 };
    }
  }

  return {
    __esModule: true,
    Map: MockMap,
    Marker: MockMarker,
    LngLatBounds: MockLngLatBounds,
    NavigationControl: function NavigationControl() {},
  };
}, { virtual: true });

beforeEach(() => {
  mockNavigate.mockClear();
  mockAddLayer.mockClear();
  mockAddSource.mockClear();
  mockSetLayoutProperty.mockClear();
  mockEaseTo.mockClear();
  mockFitBounds.mockClear();
  mockMarkers.length = 0;
  mockProject = () => ({ x: 200, y: 220 });
  mockUnproject = (point) => ({ lng: point.x / 10000, lat: point.y / 10000 });
  mockMapInstance = null;
  mockZoom = 12;
  mockHeatData = null;

  window.WebGLRenderingContext = window.WebGLRenderingContext || function WebGLRenderingContext() {};
  HTMLCanvasElement.prototype.getContext = jest.fn(() => ({}));
});

const SAMPLE_USERS = [
  {
    id: "user-1",
    username: "maya",
    displayName: "Maya",
    avatar: { skin: "warm", hair: "long", background: "blue" },
    area: { label: "London" },
    geo: { cell: "-1:515:0.05", lat: 51.5074, lon: -0.1278, hidden: false },
    needs: ["listening"],
    interests: ["reading"],
    contact: { mode: "email_pal", allowDm: false, allowPalRequests: true },
  },
  {
    id: "user-2",
    username: "leo",
    displayName: "Leo",
    avatar: { skin: "warm", hair: "short", background: "green" },
    area: { label: "London" },
    geo: { cell: "-1:515:0.06", lat: 51.5084, lon: -0.1278, hidden: false },
    needs: [],
    interests: [],
    contact: { mode: "direct_message", allowDm: true, allowPalRequests: true },
  },
];

const CURRENT_USER = {
  id: "me-1",
  contact: { mode: "direct_message", allowDm: true, allowPalRequests: true },
};

test("renders SVG avatars on the 3D map, adds 3D buildings layer, supports hover actions and click-to-profile", () => {
  const onConnect = jest.fn().mockResolvedValue(true);
  render(
    <NearbyMap
      users={SAMPLE_USERS}
      currentUser={CURRENT_USER}
      palIds={new Set(["user-2"])}
      pendingIds={new Set()}
      sendingIds={new Set()}
      onConnect={onConnect}
    />
  );

  // Client-side 3D buildings fill-extrusion layer was registered
  expect(mockAddLayer).toHaveBeenCalledWith(
    expect.objectContaining({
      id: "building-3d",
      type: "fill-extrusion",
      "source-layer": "building",
    }),
    "place_label"
  );

  // User's SVG avatar appears on the map marker
  const markerBtn = screen.getByRole("button", { name: /view maya's profile/i });
  expect(markerBtn.querySelector("svg.avatar")).not.toBeNull();

  // Hovering reveals Connect and Expand buttons
  fireEvent.mouseEnter(markerBtn);
  const dialog = screen.getByRole("dialog", { name: /maya preview/i });
  expect(dialog).toBeInTheDocument();
  expect(within(dialog).getByRole("button", { name: /connect with maya/i })).toBeInTheDocument();
  expect(within(dialog).getByRole("link", { name: /expand/i })).toHaveAttribute(
    "href",
    "/users/user-1"
  );

  // Clicking the avatar marker navigates to their profile
  fireEvent.click(markerBtn);
  expect(mockNavigate).toHaveBeenCalledWith("/users/user-1");
});

test("map hover shows a DM link for an accepted pal instead of a pal request", () => {
  const onConnect = jest.fn().mockResolvedValue(true);
  render(
    <NearbyMap
      users={SAMPLE_USERS}
      currentUser={CURRENT_USER}
      palIds={new Set(["user-2"])}
      pendingIds={new Set()}
      sendingIds={new Set()}
      onConnect={onConnect}
    />
  );

  fireEvent.mouseEnter(screen.getByRole("button", { name: /view leo's profile/i }));
  const dialog = screen.getByRole("dialog", { name: /leo preview/i });

  expect(within(dialog).getByRole("link", { name: /direct message leo/i })).toHaveAttribute(
    "href",
    "/messages/user-2"
  );
  expect(within(dialog).queryByRole("button", { name: /connect with leo/i })).not.toBeInTheDocument();
  expect(onConnect).not.toHaveBeenCalled();
});

const makeMember = (index) => ({
  ...SAMPLE_USERS[0],
  id: `member-${index}`,
  username: `member${index}`,
  displayName: `Member ${index}`,
  avatar: { ...SAMPLE_USERS[0].avatar, background: index % 2 ? "green" : "blue" },
  geo: {
    ...SAMPLE_USERS[0].geo,
    cell: `cluster-cell-${index}`,
    lat: 51.5,
    lon: -0.2 + index * 0.1,
    hidden: false,
  },
});

const CLUSTER_USERS = Array.from({ length: 5 }, (_, index) => makeMember(index));

test("groups people close together on screen and shows a hidden-count badge", () => {
  render(
    <NearbyMap
      users={CLUSTER_USERS}
      currentUser={CURRENT_USER}
      palIds={new Set()}
      pendingIds={new Set()}
      sendingIds={new Set()}
      onConnect={jest.fn()}
    />
  );

  expect(screen.getAllByRole("button", { name: /view member \d's profile/i })).toHaveLength(4);
  const badge = screen.getByRole("button", { name: /1 more person in this area/i });
  expect(badge).toHaveTextContent("1");
});

test("clicking the hidden-count badge zooms into that group", () => {
  render(
    <NearbyMap
      users={CLUSTER_USERS}
      currentUser={CURRENT_USER}
      palIds={new Set()}
      pendingIds={new Set()}
      sendingIds={new Set()}
      onConnect={jest.fn()}
    />
  );

  mockFitBounds.mockClear();
  fireEvent.click(screen.getByRole("button", { name: /1 more person in this area/i }));

  expect(mockFitBounds).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ padding: 80, maxZoom: 16 })
  );
});

test("splits a group into individual avatars after zooming in", () => {
  render(
    <NearbyMap
      users={CLUSTER_USERS}
      currentUser={CURRENT_USER}
      palIds={new Set()}
      pendingIds={new Set()}
      sendingIds={new Set()}
      onConnect={jest.fn()}
    />
  );

  expect(screen.getAllByRole("button", { name: /view member \d's profile/i })).toHaveLength(4);

  // At a closer zoom the same people project far enough apart to stand alone.
  mockProject = ([lon]) => ({ x: lon * 3000, y: 200 });
  act(() => {
    (mockMapInstance.handlers.zoomend || []).forEach((handler) => handler());
  });

  expect(screen.getAllByRole("button", { name: /view member \d's profile/i })).toHaveLength(5);
  expect(
    screen.queryByRole("button", { name: /more (person|people) in this area/i })
  ).not.toBeInTheDocument();
});

test("uses a fixed stack of avatars at middle zoom levels", () => {
  render(
    <NearbyMap
      users={CLUSTER_USERS}
      currentUser={CURRENT_USER}
      palIds={new Set()}
      pendingIds={new Set()}
      incomingIds={new Set()}
      sendingIds={new Set()}
      onConnect={jest.fn()}
    />
  );

  expect(screen.getAllByRole("button", { name: /view member \d's profile/i })).toHaveLength(4);

  mockZoom = 9;
  act(() => {
    (mockMapInstance.handlers.zoomend || []).forEach((handler) => handler());
  });

  expect(screen.getAllByRole("button", { name: /view member \d's profile/i })).toHaveLength(3);
  expect(screen.getByRole("button", { name: /2 more people in this area/i })).toHaveTextContent("2");
});

test("replaces avatar markers with a heatmap when zoomed far out", () => {
  render(
    <NearbyMap
      users={CLUSTER_USERS}
      currentUser={CURRENT_USER}
      palIds={new Set()}
      pendingIds={new Set()}
      incomingIds={new Set()}
      sendingIds={new Set()}
      onConnect={jest.fn()}
    />
  );

  mockZoom = 7;
  act(() => {
    (mockMapInstance.handlers.zoomend || []).forEach((handler) => handler());
  });

  expect(screen.queryByRole("button", { name: /view member \d's profile/i })).not.toBeInTheDocument();
  expect(mockAddLayer).toHaveBeenCalledWith(
    expect.objectContaining({ id: "nearby-heat", type: "heatmap" }),
    "place_label"
  );
  expect(mockSetLayoutProperty).toHaveBeenCalledWith("nearby-heat", "visibility", "visible");
  expect(mockHeatData.features).toHaveLength(CLUSTER_USERS.length);
});

test("shows pals, incoming requests, then outgoing requests before non-pals", () => {
  // Deliberately supply a non-pal first so insertion order cannot satisfy the test.
  const priorityUsers = [4, 0, 1, 2, 3].map(makeMember);
  render(
    <NearbyMap
      users={priorityUsers}
      currentUser={CURRENT_USER}
      palIds={new Set(["member-3"])}
      pendingIds={new Set(["member-1"])}
      incomingIds={new Set(["member-2"])}
      sendingIds={new Set()}
      onConnect={jest.fn()}
    />
  );

  for (const index of [1, 2, 3]) {
    expect(
      screen.getByRole("button", { name: new RegExp(`view member ${index}'s profile`, "i") })
    ).toBeInTheDocument();
  }
  expect(
    screen.getByRole("button", { name: /view member 0's profile/i })
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /view member 4's profile/i })
  ).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /1 more person in this area/i })).toHaveTextContent("1");
});
