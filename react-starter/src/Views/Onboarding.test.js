import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Onboarding from "./Onboarding";
import api from "../services/api";
import { searchPlaces } from "../services/photon";

// Jest 26 (react-scripts 5) can't resolve react-router-dom/axios ESM in tests.
jest.mock("react-router-dom", () => ({
  useNavigate: () => () => {},
  useLocation: () => ({ state: null }),
}), { virtual: true });
jest.mock("../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(() => Promise.resolve({ data: [] })),
    post: jest.fn(),
  },
}));
jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { displayName: "Ada" } }),
}));
jest.mock("../services/photon", () => ({
  searchPlaces: jest.fn(),
  reversePlace: jest.fn(),
}));

beforeEach(() => {
  sessionStorage.clear();
  jest.clearAllMocks();
  api.get.mockResolvedValue({ data: [] });
});

test("cover greets the signed-in user", () => {
  render(<Onboarding />);

  expect(screen.getByRole("heading", { name: /hello, ada/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /continue/i })).toBeInTheDocument();
});

test("step 1 has an accessible area field and rejects an empty area", async () => {
  render(<Onboarding />);

  fireEvent.click(screen.getByRole("button", { name: /continue/i }));

  expect(screen.getByRole("heading", { name: /where are you, roughly/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/area \/ town \/ postcode/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /next/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent(/please enter your area/i);
});

test("rejects an unverified location when Photon finds no matches", async () => {
  searchPlaces.mockResolvedValue([]);
  render(<Onboarding />);

  fireEvent.click(screen.getByRole("button", { name: /continue/i }));
  fireEvent.change(screen.getByLabelText(/area \/ town \/ postcode/i), {
    target: { value: "NotARealPlace999" },
  });
  fireEvent.click(screen.getByRole("button", { name: /next/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't find that location/i);
  expect(screen.getByRole("heading", { name: /where are you, roughly/i })).toBeInTheDocument();
});

test("back keeps the validated area the user entered", async () => {
  searchPlaces.mockResolvedValue([
    {
      id: "1",
      primary: "London, SE1",
      secondary: "England, United Kingdom",
      label: "London, SE1, United Kingdom",
      city: "London",
      region: "England",
      country: "United Kingdom",
      lat: 51.503,
      lon: -0.112,
    },
  ]);

  render(<Onboarding />);

  fireEvent.click(screen.getByRole("button", { name: /continue/i }));
  fireEvent.change(screen.getByLabelText(/area \/ town \/ postcode/i), {
    target: { value: "London, SE1" },
  });
  fireEvent.click(screen.getByRole("button", { name: /next/i }));

  await waitFor(() => {
    expect(screen.getByRole("heading", { name: /what would help right now/i })).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole("button", { name: /back/i }));

  expect(screen.getByLabelText(/area \/ town \/ postcode/i)).toHaveValue("London, SE1, United Kingdom");
});

test("step 4 stays open; only an explicit Join Soul Space submits", async () => {
  searchPlaces.mockResolvedValue([
    {
      id: "1",
      primary: "London",
      secondary: "England, United Kingdom",
      label: "London, England, United Kingdom",
      city: "London",
      region: "England",
      country: "United Kingdom",
      lat: 51.5,
      lon: -0.12,
    },
  ]);

  render(<Onboarding />);

  fireEvent.click(screen.getByRole("button", { name: /continue/i }));
  fireEvent.change(screen.getByLabelText(/area \/ town \/ postcode/i), {
    target: { value: "London" },
  });
  fireEvent.click(screen.getByRole("button", { name: /next/i }));

  await waitFor(() => {
    expect(screen.getByRole("heading", { name: /what would help right now/i })).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(screen.getByRole("heading", { name: /pick a face/i })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(screen.getByRole("heading", { name: /how would you like to connect/i })).toBeInTheDocument();

  const join = screen.getByRole("button", { name: /join soul space/i });
  expect(join).toHaveAttribute("type", "button");
  expect(api.post).not.toHaveBeenCalled();

  fireEvent.click(join);
  await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
});
