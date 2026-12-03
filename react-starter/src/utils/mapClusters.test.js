import {
  MAX_CLUSTER_AVATARS,
  groupByScreenDistance,
  formatClusterCount,
  clusterLayout,
} from "./mapClusters";

const point = (id, x, y) => ({ id, x, y });

describe("groupByScreenDistance", () => {
  test("merges people who are close together on screen", () => {
    const groups = groupByScreenDistance(
      [point("a", 0, 0), point("b", 40, 0), point("c", 0, 30)],
      64
    );

    expect(groups).toHaveLength(1);
    expect(groups[0].map((p) => p.id)).toEqual(["a", "b", "c"]);
  });

  test("keeps people who are far apart on screen in separate groups", () => {
    const groups = groupByScreenDistance(
      [point("a", 0, 0), point("b", 40, 0), point("c", 200, 0)],
      64
    );

    expect(groups).toHaveLength(2);
    expect(groups[0].map((p) => p.id)).toEqual(["a", "b"]);
    expect(groups[1].map((p) => p.id)).toEqual(["c"]);
  });

  test("returns an empty list when there is nothing to show", () => {
    expect(groupByScreenDistance([], 64)).toEqual([]);
  });
});

describe("formatClusterCount", () => {
  test("shows the exact number up to the cap", () => {
    expect(formatClusterCount(0)).toBe("0");
    expect(formatClusterCount(37)).toBe("37");
    expect(formatClusterCount(99)).toBe("99");
  });

  test("caps very large groups at 99+", () => {
    expect(formatClusterCount(100)).toBe("99+");
    expect(formatClusterCount(1204)).toBe("99+");
  });
});

describe("clusterLayout", () => {
  test("shows every avatar when four or fewer people are grouped", () => {
    for (let size = 1; size <= MAX_CLUSTER_AVATARS; size += 1) {
      const layout = clusterLayout(size);
      expect(layout.visibleCount).toBe(size);
      expect(layout.hiddenCount).toBe(0);
      expect(layout.badge).toBe("");
      expect(layout.positions).toHaveLength(size);
    }
  });

  test("shows four avatars plus a hidden-count badge for larger groups", () => {
    const layout = clusterLayout(8);
    expect(layout.visibleCount).toBe(4);
    expect(layout.hiddenCount).toBe(4);
    expect(layout.badge).toBe("4");
    expect(layout.positions).toHaveLength(4);
  });

  test("caps the badge for very large groups", () => {
    expect(clusterLayout(104).badge).toBe("99+");
  });

  test("places a single avatar exactly at the group centre", () => {
    expect(clusterLayout(1).positions).toEqual([{ x: 0, y: 0 }]);
  });
});
