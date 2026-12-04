import {
  HEATMAP_ZOOM,
  MAX_CLUSTER_AVATARS,
  MAX_STACKED_AVATARS,
  RELATION_RANK,
  STACK_ZOOM,
  clusterDisplayMode,
  groupByScreenDistance,
  formatClusterCount,
  clusterLayout,
  relationshipRank,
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

  test("uses a compact, fixed footprint in stacked mode", () => {
    const small = clusterLayout(4, "stacked");
    const large = clusterLayout(80, "stacked");

    expect(small.visibleCount).toBe(MAX_STACKED_AVATARS);
    expect(large.visibleCount).toBe(MAX_STACKED_AVATARS);
    expect(large.positions).toEqual(small.positions);
    expect(large.hiddenCount).toBe(80 - MAX_STACKED_AVATARS);
    expect(large.badge).toBe("77");
    for (const position of large.positions) {
      expect(Math.abs(position.x)).toBeLessThanOrEqual(10);
      expect(Math.abs(position.y)).toBeLessThanOrEqual(10);
    }
  });
});

describe("clusterDisplayMode", () => {
  test("uses the ring when zoomed in", () => {
    expect(clusterDisplayMode(14)).toBe("ring");
    expect(clusterDisplayMode(STACK_ZOOM)).toBe("ring");
  });

  test("uses stacked icons in the middle zoom range", () => {
    expect(clusterDisplayMode(STACK_ZOOM - 0.1)).toBe("stacked");
    expect(clusterDisplayMode(HEATMAP_ZOOM)).toBe("stacked");
  });

  test("uses a heatmap when zoomed far out", () => {
    expect(clusterDisplayMode(HEATMAP_ZOOM - 0.1)).toBe("heatmap");
    expect(clusterDisplayMode(5)).toBe("heatmap");
  });

  test("falls back to the ring when the zoom is unknown", () => {
    expect(clusterDisplayMode(undefined)).toBe("ring");
    expect(clusterDisplayMode(Number.NaN)).toBe("ring");
  });
});

describe("relationshipRank", () => {
  const sets = {
    palIds: new Set(["pal"]),
    incomingIds: new Set(["incoming"]),
    outgoingIds: new Set(["outgoing"]),
  };

  test("orders pals before requests and non-pals", () => {
    expect(relationshipRank("pal", sets)).toBe(RELATION_RANK.pal);
    expect(relationshipRank("incoming", sets)).toBe(RELATION_RANK.incoming);
    expect(relationshipRank("outgoing", sets)).toBe(RELATION_RANK.outgoing);
    expect(relationshipRank("stranger", sets)).toBe(RELATION_RANK.none);
  });

  test("gives pals priority over any pending request", () => {
    expect(
      relationshipRank("pal", {
        ...sets,
        incomingIds: new Set(["pal"]),
        outgoingIds: new Set(["pal"]),
      })
    ).toBe(RELATION_RANK.pal);
  });

  test("treats missing sets as having no relationships", () => {
    expect(relationshipRank("anyone")).toBe(RELATION_RANK.none);
  });
});
