import { fireEvent, render, screen } from "@testing-library/react";
import ContactActions from "./ContactActions";

jest.mock(
  "react-router-dom",
  () => ({
    Link: ({ to, children, ...rest }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  }),
  { virtual: true }
);

const CURRENT_USER = {
  id: "me-1",
  contact: { mode: "direct_message", allowDm: true, allowPalRequests: true },
};

const PAL = {
  id: "pal-1",
  displayName: "Maya",
  contact: { mode: "direct_message", allowDm: true, allowPalRequests: true },
};

const STRANGER = {
  id: "user-2",
  displayName: "Leo",
  contact: { mode: "email_pal", allowDm: false, allowPalRequests: true },
};

test("shows a real DM link for an accepted pal when both people allow DMs", () => {
  render(<ContactActions user={PAL} currentUser={CURRENT_USER} isPal />);

  const link = screen.getByRole("link", { name: /direct message maya/i });
  expect(link).toHaveAttribute("href", "/messages/pal-1");
  expect(link).toHaveTextContent("Message");
});

test("shows Connect for a non-pal and calls onConnect with the user", () => {
  const onConnect = jest.fn();
  render(
    <ContactActions
      user={STRANGER}
      currentUser={CURRENT_USER}
      onConnect={onConnect}
    />
  );

  const button = screen.getByRole("button", { name: /connect with leo/i });
  expect(button).toHaveTextContent("Connect");
  fireEvent.click(button);
  expect(onConnect).toHaveBeenCalledWith(STRANGER);
});

test("hides the DM link when either person has DMs turned off", () => {
  render(
    <ContactActions
      user={{ ...PAL, contact: { ...PAL.contact, allowDm: false } }}
      currentUser={CURRENT_USER}
      isPal
    />
  );

  expect(screen.queryByRole("link", { name: /direct message/i })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /view maya in pals/i })).toHaveAttribute("href", "/pals");
});

test("shows a disabled request state when a pal request is pending", () => {
  const onConnect = jest.fn();
  render(
    <ContactActions
      user={STRANGER}
      currentUser={CURRENT_USER}
      pending
      onConnect={onConnect}
    />
  );

  const button = screen.getByRole("button", { name: /request sent to leo/i });
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(onConnect).not.toHaveBeenCalled();
});

test("renders nothing when the person does not accept requests", () => {
  const { container } = render(
    <ContactActions
      user={{
        ...STRANGER,
        contact: { mode: "forum_only", allowDm: false, allowPalRequests: false },
      }}
      currentUser={CURRENT_USER}
      onConnect={jest.fn()}
    />
  );

  expect(container).toBeEmptyDOMElement();
});
