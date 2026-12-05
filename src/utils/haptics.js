export const tap = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };
export const buzz = () => { try { navigator.vibrate?.([120, 60, 120]); } catch { /* not supported */ } };
