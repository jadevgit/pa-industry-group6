import { render, screen, within, fireEvent } from "@testing-library/react";
import AvatarBuilder from "./AvatarBuilder";
import { AVATAR_OPTIONS, decodeAvatarConfig } from "./Avatar";

const humanise = (value) =>
  value
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const renderBuilder = (value = {}, onChange = () => {}) =>
  render(<AvatarBuilder value={value} onChange={onChange} />);

test("uses no dropdowns", () => {
  const { container } = renderBuilder();
  expect(container.querySelectorAll("select")).toHaveLength(0);
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
});

test("renders one labelled radiogroup per trait", () => {
  renderBuilder();
  const groups = screen.getAllByRole("radiogroup");
  expect(groups).toHaveLength(Object.keys(AVATAR_OPTIONS).length);
  for (const [key, options] of Object.entries(AVATAR_OPTIONS)) {
    const group = screen.getByRole("radiogroup", { name: groupName(key) });
    for (const option of options) {
      expect(within(group).getByRole("radio", { name: humanise(option) })).toBeInTheDocument();
    }
  }
});

// label lookup independent of the component's LABELS map
function groupName(key) {
  const names = {
    skin: "Skin tone",
    faceShape: "Face shape",
    hair: "Hair",
    hairColor: "Hair color",
    brows: "Eyebrows",
    eyes: "Eyes",
    nose: "Nose",
    mouth: "Mouth",
    outfit: "Clothing",
    outfitColor: "Clothing color",
    accessory: "Accessory",
    pose: "Default pose",
    background: "Backdrop",
  };
  return names[key];
}

test("traits are organised into titled sections", () => {
  renderBuilder();
  expect(screen.getByRole("heading", { name: "Face" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Hair" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: /clothing/i })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Vibe" })).toBeInTheDocument();
});

test("choosing a hair style emits a re-packed config with other traits preserved", () => {
  const onChange = jest.fn();
  renderBuilder({}, onChange);
  const group = screen.getByRole("radiogroup", { name: "Hair" });
  fireEvent.click(within(group).getByRole("radio", { name: "Curly" }));
  expect(onChange).toHaveBeenCalledTimes(1);
  const out = onChange.mock.calls[0][0];
  expect(out.hair).toBe("curly");
  expect(out.style).toBe("custom");
  expect(out.accessory.startsWith("v2:")).toBe(true);
  expect(out.expression.startsWith("v2:")).toBe(true);
});

test("choosing a color swatch emits the colour trait", () => {
  const onChange = jest.fn();
  renderBuilder({}, onChange);
  const group = screen.getByRole("radiogroup", { name: "Skin tone" });
  fireEvent.click(within(group).getByRole("radio", { name: "Deep" }));
  expect(onChange.mock.calls[0][0].skin).toBe("deep");

  const bg = screen.getByRole("radiogroup", { name: "Backdrop" });
  fireEvent.click(within(bg).getByRole("radio", { name: "Sage" }));
  expect(onChange.mock.calls[1][0].background).toBe("sage");
});

test("pose appears once and is stored in the packed expression", () => {
  const onChange = jest.fn();
  renderBuilder({}, onChange);
  const poseGroups = screen.getAllByRole("radiogroup", { name: /pose/i });
  expect(poseGroups).toHaveLength(1);
  fireEvent.click(within(poseGroups[0]).getByRole("radio", { name: "Wave" }));
  const out = onChange.mock.calls[0][0];
  expect(out.expression.endsWith(":wave")).toBe(true);
});

test("legacy saved avatars decode onto the right choices", () => {
  renderBuilder({ skin: "dark", background: "green", accessory: "glasses", eyes: "neutral" });
  expect(within(screen.getByRole("radiogroup", { name: "Skin tone" })).getByRole("radio", { name: "Deep" })).toBeChecked();
  expect(within(screen.getByRole("radiogroup", { name: "Backdrop" })).getByRole("radio", { name: "Sage" })).toBeChecked();
  expect(within(screen.getByRole("radiogroup", { name: "Eyes" })).getByRole("radio", { name: "Calm" })).toBeChecked();
  expect(within(screen.getByRole("radiogroup", { name: "Accessory" })).getByRole("radio", { name: "Glasses" })).toBeChecked();
});

test("shuffle emits a complete valid avatar", () => {
  const onChange = jest.fn();
  renderBuilder({}, onChange);
  fireEvent.click(screen.getByRole("button", { name: /shuffle/i }));
  expect(onChange).toHaveBeenCalledTimes(1);
  const decoded = decodeAvatarConfig(onChange.mock.calls[0][0]);
  for (const [key, options] of Object.entries(AVATAR_OPTIONS)) {
    expect(options).toContain(decoded[key]);
  }
});
