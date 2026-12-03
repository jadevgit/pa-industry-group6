import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Onboarding from "./Onboarding";
import api from "../services/api";
import { reversePlace } from "../services/photon";

jest.mock("react-router-dom", () => ({
  useNavigate: () => () => {},
  useLocation: () => ({ state: null }),
}), { virtual: true });
jest.mock("../services/api", () => ({
  __esModule: true,
  default: { get: jest.fn(() => Promise.resolve({ data: [] })), post: jest.fn() },
}));
jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: { displayName: "Ada" }, setUser: jest.fn() }) }));
jest.mock("../services/photon", () => ({ searchPlaces: jest.fn(), reversePlace: jest.fn() }));

function mockGeolocation(impl) {
  Object.defineProperty(navigator, "geolocation", { value: impl, configurable: true });
}

function startOnLocation() {
  render(<Onboarding />);
  fireEvent.click(screen.getByRole("button", { name: /continue/i }));
  fireEvent.click(screen.getByRole("button", { name: /use my approximate location/i }));
}

const locationButton = () => screen.getByRole("button", { name: /use my approximate location/i });
const areaInput = () => screen.getByLabelText(/area \/ town \/ postcode/i);

beforeEach(() => {
  sessionStorage.clear();
  jest.clearAllMocks();
  api.get.mockResolvedValue({ data: [] });
  reversePlace.mockReset();
});

test("granted location fills a verified area and recovers the button", async () => {
  reversePlace.mockResolvedValue({ label: "London", city: "London", region: "England", country: "United Kingdom" });
  mockGeolocation({ getCurrentPosition: (ok) => ok({ coords: { latitude: 51.5, longitude: -0.12 } }) });

  startOnLocation();

  await waitFor(() => expect(areaInput()).toHaveValue("London"));
  expect(screen.getByText(/verified/i)).toBeInTheDocument();
  expect(locationButton()).toBeEnabled();
});

test("denied permission shows a clear message and recovers the button", async () => {
  mockGeolocation({ getCurrentPosition: (_ok, err) => err({ code: 1 }) });

  startOnLocation();

  expect(await screen.findByRole("alert")).toHaveTextContent(/permission was denied/i);
  expect(areaInput()).toHaveValue("");
  expect(locationButton()).toBeEnabled();
});

test("no geolocation provider falls back to a coarse IP lookup", async () => {
  mockGeolocation({ getCurrentPosition: (_ok, err) => err({ code: 2 }) });
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: async () => ({ latitude: 51.5, longitude: -0.12, city: "London", region: "England", country: "United Kingdom" }),
    })
  );

  startOnLocation();

  await waitFor(() => expect(areaInput()).toHaveValue("London, England, United Kingdom"));
  expect(locationButton()).toBeEnabled();
});
