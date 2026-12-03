import { render, screen, waitFor, within } from "@testing-library/react";
import Messages from "./Messages";
import api from "../services/api";

let mockPeerId;

jest.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ peerId: mockPeerId }),
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
    Navigate: () => null,
  }),
  { virtual: true }
);

jest.mock("../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "me-1", displayName: "Ada", contact: { allowDm: true } } }),
}));

const ME = "me-1";

const THREADS = [
  {
    palId: "pal-1",
    otherUserId: "u2",
    kind: "direct_message",
    canMessage: true,
    lastMessage: { body: "See you Saturday", senderId: "u2", createdAt: "2026-12-01T10:00:00Z" },
  },
  {
    palId: "pal-2",
    otherUserId: "u3",
    kind: "direct_message",
    canMessage: true,
    lastMessage: { body: "Thanks!", senderId: "me-1", createdAt: "2026-11-30T10:00:00Z" },
  },
];

const PALS = [
  { id: "pal-1", userA: ME, userB: "u2", kind: "direct_message" },
  { id: "pal-2", userA: ME, userB: "u3", kind: "direct_message" },
];

const PEOPLE = {
  u2: { id: "u2", username: "maya", displayName: "Maya", contact: { allowDm: true } },
  u3: { id: "u3", username: "leo", displayName: "Leo", contact: { allowDm: true } },
};

function mockApi({ threads = THREADS, pals = PALS, messages = [] } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/pals") return Promise.resolve({ data: pals });
    if (url === "/messages/threads") return Promise.resolve({ data: threads });
    if (url.startsWith("/users/")) {
      const id = decodeURIComponent(url.slice("/users/".length));
      return Promise.resolve({ data: PEOPLE[id] || { id } });
    }
    if (url.startsWith("/messages/")) return Promise.resolve({ data: messages });
    return Promise.resolve({ data: [] });
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPeerId = undefined;
});

test("lists open conversations in the sidebar with last message and active state", async () => {
  mockPeerId = "u2";
  mockApi();

  render(<Messages />);

  const sidebar = await screen.findByRole("complementary", { name: /open direct messages/i });
  expect(within(sidebar).getByText("Maya")).toBeInTheDocument();
  expect(within(sidebar).getByText("Leo")).toBeInTheDocument();
  expect(within(sidebar).getByText(/see you saturday/i)).toBeInTheDocument();

  const active = within(sidebar).getByRole("link", { name: /maya/i });
  expect(active).toHaveAttribute("aria-current", "page");
  expect(active).toHaveAttribute("href", "/messages/u2");
  expect(within(sidebar).getByRole("link", { name: /leo/i })).not.toHaveAttribute("aria-current");
});

test("opens the conversation for the :peerId route param", async () => {
  mockPeerId = "u3";
  mockApi();

  render(<Messages />);

  await waitFor(() => {
    expect(api.get).toHaveBeenCalledWith(expect.stringMatching(/^\/messages\/u3\?/));
  });
  expect(await screen.findByText(/message leo/i)).toBeInTheDocument();
  const sidebar = screen.getByRole("complementary", { name: /open direct messages/i });
  expect(within(sidebar).getByRole("link", { name: /leo/i })).toHaveAttribute("aria-current", "page");
});

test("renders sidebar plus an empty-state pane on bare /messages", async () => {
  mockPeerId = undefined;
  mockApi();

  render(<Messages />);

  expect(await screen.findByText("Maya")).toBeInTheDocument();
  expect(screen.getByText(/pick a conversation/i)).toBeInTheDocument();
  expect(
    api.get.mock.calls.filter(([url]) => url.startsWith("/messages/u") || url.startsWith("/messages/me"))
  ).toHaveLength(0);
});

test("shows an empty sidebar when there are no open conversations", async () => {
  mockPeerId = undefined;
  mockApi({ threads: [], pals: [] });

  render(<Messages />);

  expect(await screen.findByText(/no conversations yet/i)).toBeInTheDocument();
  expect(screen.getByText(/pick a conversation/i)).toBeInTheDocument();
});

test("switching conversations never loads messages for the previous peer", async () => {
  mockPeerId = "u2";
  mockApi();

  const { rerender } = render(<Messages />);
  await waitFor(() => {
    expect(api.get).toHaveBeenCalledWith(expect.stringMatching(/^\/messages\/u2\?/));
  });

  api.get.mockClear();
  mockPeerId = "u3";
  rerender(<Messages />);

  await screen.findByText(/message leo/i);
  const messageCalls = api.get.mock.calls.map(([url]) => url).filter((url) => url.startsWith("/messages/u"));
  expect(messageCalls.every((url) => url.startsWith("/messages/u3"))).toBe(true);
});

test("disables the composer when messaging is turned off for a conversation", async () => {
  mockPeerId = "u2";
  mockApi({
    threads: [{ ...THREADS[0], canMessage: false }],
  });

  render(<Messages />);

  expect(await screen.findByText(/direct messaging is turned off/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^send$/i })).not.toBeInTheDocument();
});
