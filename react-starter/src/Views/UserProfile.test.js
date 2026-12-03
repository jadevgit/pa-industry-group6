import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import UserProfile from "./UserProfile";
import api from "../services/api";

jest.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ id: "demo-youth.maya" }),
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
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

beforeEach(() => {
  jest.clearAllMocks();
});

test("renders member profile with avatar, area, needs, interests, and Connect action", async () => {
  api.get.mockImplementation((url) => {
    if (url === "/pals") return Promise.resolve({ data: [] });
    if (url === "/pals/requests") return Promise.resolve({ data: [] });
    return Promise.resolve({
      data: {
        id: "demo-youth.maya",
        username: "youth.maya",
        displayName: "Maya",
        avatar: { skin: "warm", hair: "long", background: "blue" },
        area: { label: "London", city: "London", country: "UK" },
        geo: { hidden: false, label: "London" },
        needs: ["listening", "local-activity"],
        interests: ["reading", "music"],
        contact: { mode: "email_pal", allowPalRequests: true, allowDm: true },
      },
    });
  });
  api.post.mockResolvedValue({ data: {} });

  render(<UserProfile />);

  expect(await screen.findByRole("heading", { name: "Maya" })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /maya avatar/i })).toBeInTheDocument();
  expect(screen.getAllByText(/london/i).length).toBeGreaterThan(0);
  expect(screen.getByText("reading")).toBeInTheDocument();

  const connectBtn = screen.getByRole("button", { name: /connect with maya/i });
  fireEvent.click(connectBtn);

  await waitFor(() => {
    expect(api.post).toHaveBeenCalledWith("/pals/requests", {
      toUser: "demo-youth.maya",
      kind: "email_pal",
      message: "",
    });
  });
  expect(await screen.findByRole("status")).toHaveTextContent(/sent a connection request/i);
});

test("hides Connect button when member disables pal requests", async () => {
  api.get.mockImplementation((url) => {
    if (url === "/pals") return Promise.resolve({ data: [] });
    if (url === "/pals/requests") return Promise.resolve({ data: [] });
    return Promise.resolve({
      data: {
        id: "demo-youth.maya",
        username: "youth.maya",
        displayName: "Maya",
        avatar: {},
        area: { label: "London" },
        geo: { hidden: false, label: "London" },
        needs: [],
        interests: [],
        contact: { mode: "direct_message", allowPalRequests: false, allowDm: true },
      },
    });
  });

  render(<UserProfile />);

  expect(await screen.findByText(/isn't accepting pal requests/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /connect with maya/i })).not.toBeInTheDocument();
});

test("shows Message link when already connected as pals", async () => {
  api.get.mockImplementation((url) => {
    if (url === "/pals") {
      return Promise.resolve({
        data: [{ id: "pal-1", userA: "demo-youth.maya", userB: "me-1", kind: "direct_message" }],
      });
    }
    if (url === "/pals/requests") return Promise.resolve({ data: [] });
    return Promise.resolve({
      data: {
        id: "demo-youth.maya",
        username: "youth.maya",
        displayName: "Maya",
        avatar: {},
        area: { label: "London" },
        geo: { hidden: false, label: "London" },
        needs: [],
        interests: [],
        contact: { mode: "direct_message", allowPalRequests: true, allowDm: true },
      },
    });
  });

  render(<UserProfile />);

  const messageLink = await screen.findByRole("link", { name: /direct message maya/i });
  expect(messageLink).toHaveAttribute("href", "/messages/demo-youth.maya");
});

test("expanded profile hides Message when the peer has DMs turned off", async () => {
  api.get.mockImplementation((url) => {
    if (url === "/pals") {
      return Promise.resolve({
        data: [{ id: "pal-1", userA: "demo-youth.maya", userB: "me-1", kind: "direct_message" }],
      });
    }
    if (url === "/pals/requests") return Promise.resolve({ data: [] });
    return Promise.resolve({
      data: {
        id: "demo-youth.maya",
        username: "youth.maya",
        displayName: "Maya",
        avatar: {},
        area: { label: "London" },
        geo: { hidden: false, label: "London" },
        needs: [],
        interests: [],
        contact: { mode: "direct_message", allowPalRequests: true, allowDm: false },
      },
    });
  });

  render(<UserProfile />);

  expect(await screen.findByRole("link", { name: /view maya in pals/i })).toHaveAttribute("href", "/pals");
  expect(screen.queryByRole("link", { name: /direct message maya/i })).not.toBeInTheDocument();
});

test("expanded profile shows a pending pal request as disabled", async () => {
  api.get.mockImplementation((url) => {
    if (url === "/pals") return Promise.resolve({ data: [] });
    if (url === "/pals/requests") {
      return Promise.resolve({
        data: [
          {
            id: "request-1",
            fromUser: "me-1",
            toUser: "demo-youth.maya",
            status: "pending",
          },
        ],
      });
    }
    return Promise.resolve({
      data: {
        id: "demo-youth.maya",
        displayName: "Maya",
        avatar: {},
        area: { label: "London" },
        geo: { hidden: false, label: "London" },
        needs: [],
        interests: [],
        contact: { mode: "direct_message", allowPalRequests: true, allowDm: true },
      },
    });
  });

  render(<UserProfile />);

  expect(await screen.findByRole("button", { name: /request sent to maya/i })).toBeDisabled();
  expect(screen.queryByRole("button", { name: /connect with maya/i })).not.toBeInTheDocument();
});
