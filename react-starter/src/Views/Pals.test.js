import { render, screen, fireEvent } from "@testing-library/react";
import Pals from "./Pals";
import api from "../services/api";

const mockNavigate = jest.fn();
let mockSearchParams;

jest.mock(
  "react-router-dom",
  () => ({
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
    Navigate: ({ to }) => <div data-testid="navigate" data-to={to} />,
    useNavigate: () => mockNavigate,
    useSearchParams: () => mockSearchParams,
  }),
  { virtual: true }
);

jest.mock("../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "me-1", displayName: "Ada", contact: { allowDm: true } } }),
}));

const PALS = [{ id: "pal-1", userA: "me-1", userB: "u2", kind: "direct_message" }];
const PEOPLE = { u2: { id: "u2", username: "maya", displayName: "Maya", contact: { allowDm: true } } };

function mockApi() {
  api.get.mockImplementation((url) => {
    if (url === "/pals") return Promise.resolve({ data: PALS });
    if (url === "/pals/requests") return Promise.resolve({ data: [] });
    if (url === "/messages/threads") return Promise.resolve({ data: [] });
    if (url.startsWith("/users/")) {
      const id = decodeURIComponent(url.slice("/users/".length));
      return Promise.resolve({ data: PEOPLE[id] || { id } });
    }
    if (url.startsWith("/pals/")) return Promise.resolve({ data: null });
    return Promise.resolve({ data: [] });
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSearchParams = [new URLSearchParams(), jest.fn()];
  mockApi();
});

test("redirects legacy /pals?chat=<id> to the new DM page", async () => {
  mockSearchParams = [new URLSearchParams("chat=u2"), jest.fn()];

  render(<Pals />);

  const nav = await screen.findByTestId("navigate");
  expect(nav).toHaveAttribute("data-to", "/messages/u2");
});

test("no longer renders a DM panel at the bottom of the Pals page", async () => {
  const { container } = render(<Pals />);

  expect(await screen.findByText("Maya")).toBeInTheDocument();
  expect(container.querySelector(".dm-panel")).toBeNull();
});

test("Message opens the new DM page for that pal", async () => {
  render(<Pals />);

  fireEvent.click(await screen.findByRole("button", { name: /message/i }));

  expect(mockNavigate).toHaveBeenCalledWith("/messages/u2");
});
