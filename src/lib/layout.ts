/**
 * Side-by-side layout for overlapping events in a day column.
 * Each event gets a lane index and the number of lanes in its overlap cluster.
 */
export interface Laid<T> {
  item: T;
  lane: number;
  lanes: number;
}

export function layoutDay<T extends { start: number; end: number }>(events: T[]): Laid<T>[] {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Laid<T>[] = [];
  let cluster: { item: T; lane: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;

  const flush = () => {
    for (const c of cluster) out.push({ ...c, lanes: laneEnds.length });
    cluster = [];
    laneEnds = [];
  };

  for (const e of sorted) {
    if (cluster.length && e.start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= e.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(e.end);
    } else {
      laneEnds[lane] = e.end;
    }
    cluster.push({ item: e, lane });
    clusterEnd = Math.max(clusterEnd, e.end);
  }
  flush();
  return out;
}
