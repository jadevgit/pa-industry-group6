// Screen-space helpers for the nearby map.
//
// Distances are measured in CSS pixels after MapLibre projects each person to
// the current viewport. That means the same geographic spread collapses into a
// group when the map is zoomed out, then splits apart as the user zooms in.

export const CLUSTER_DISTANCE_PX = 64;
export const MAX_CLUSTER_AVATARS = 4;
export const CLUSTER_COUNT_CAP = 99;
export const CLUSTER_RING_RADIUS_PX = 34;

const RING_ANGLES = {
  1: [0],
  2: [180, 0],
  3: [-90, 30, 150],
  4: [-90, 0, 90, 180],
};

const screenDistance = (a, b) =>
  Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0));

/**
 * Group projected points using single-linkage clustering.
 * Each point must have numeric `x` and `y` screen coordinates.
 */
export function groupByScreenDistance(points, radius = CLUSTER_DISTANCE_PX) {
  const list = Array.isArray(points) ? points : [];
  const groupFor = new Array(list.length).fill(-1);
  const groups = [];

  for (let start = 0; start < list.length; start += 1) {
    if (groupFor[start] !== -1) continue;

    const groupIndex = groups.length;
    const members = [];
    const queue = [start];
    groupFor[start] = groupIndex;

    while (queue.length > 0) {
      const index = queue.shift();
      members.push(index);

      for (let other = 0; other < list.length; other += 1) {
        if (groupFor[other] !== -1) continue;
        if (screenDistance(list[index], list[other]) <= radius) {
          groupFor[other] = groupIndex;
          queue.push(other);
        }
      }
    }

    groups.push(
      members
        .sort((a, b) => a - b)
        .map((index) => list[index])
    );
  }

  return groups;
}

/** The badge only counts people who are not represented by an avatar. */
export function clusterLayout(size) {
  const total = Math.max(0, Math.floor(Number(size) || 0));
  const visibleCount = Math.min(total, MAX_CLUSTER_AVATARS);
  const hiddenCount = Math.max(0, total - visibleCount);
  const angles = visibleCount === 1 ? [] : RING_ANGLES[visibleCount] || [];

  return {
    visibleCount,
    hiddenCount,
    badge: hiddenCount > 0 ? formatClusterCount(hiddenCount) : "",
    positions:
      visibleCount === 1
        ? [{ x: 0, y: 0 }]
        : angles.map((angle) => {
            const radians = (angle * Math.PI) / 180;
            return {
              x: Math.round(Math.cos(radians) * CLUSTER_RING_RADIUS_PX),
              y: Math.round(Math.sin(radians) * CLUSTER_RING_RADIUS_PX),
            };
          }),
  };
}

export function formatClusterCount(value) {
  const count = Math.max(0, Math.floor(Number(value) || 0));
  return count > CLUSTER_COUNT_CAP ? `${CLUSTER_COUNT_CAP}+` : String(count);
}
