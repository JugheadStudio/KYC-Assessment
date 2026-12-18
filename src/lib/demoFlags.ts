/**
 * Demo failure scenarios picked in the UI. Held in memory only, so a reload
 * always starts clean. The `?demo=` URL flag (see device.ts) still works as an
 * explicit override.
 */
let picked: string[] = [];

export const getPickedDemoFlags = () => picked;
export const setPickedDemoFlags = (flags: string[]) => {
  picked = flags;
};
