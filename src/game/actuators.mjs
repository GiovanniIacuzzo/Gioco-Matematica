export function createActuators({ inletGate, drain, fields }) {
  const structures = {
    gate: inletGate?.delayS ?? 0,
    drain: drain?.delayS ?? 0,
    field: fields?.delayS ?? 0
  };
  const state = { gate: true, release: false, irrigation: -1 };
  const pending = new Map(), expires = new Map(), fired = new Set();

  function available(tool, now) {
    if (pending.has(tool)) return false;
    if (tool === "gate") return Boolean(inletGate);
    if (tool === "drain") return Boolean(drain?.openPerS && !(drain.maxOpenS && fired.has(tool)));
    return Boolean(fields && now <= (fields.acceptUntilS ?? Infinity) && !(fields.maxOpenS && fired.has(tool)));
  }

  function request(tool, value, now) {
    if (!available(tool, now)) return false;
    pending.set(tool, { at: now + structures[tool], value });
    return true;
  }

  function advance(now) {
    const events = [];
    for (const [tool, at] of expires) {
      if (now < at - 1e-10) continue;
      if (tool === "drain") state.release = false;
      if (tool === "field") state.irrigation = -1;
      expires.delete(tool);
      events.push({ tool, active: false });
    }
    for (const [tool, command] of pending) {
      if (now < command.at - 1e-10) continue;
      pending.delete(tool);
      if (tool === "gate") {
        state.gate = !state.gate;
        events.push({ tool, active: state.gate });
      }
      if (tool === "drain") {
        state.release = !state.release;
        events.push({ tool, active: state.release });
        if (state.release && drain.maxOpenS) expires.set(tool, now + drain.maxOpenS);
      }
      if (tool === "field") {
        state.irrigation = state.irrigation === command.value ? -1 : command.value;
        events.push({ tool, active: state.irrigation >= 0 });
        if (state.irrigation >= 0 && fields.maxOpenS) expires.set(tool, now + fields.maxOpenS);
      }
      fired.add(tool);
    }
    return events;
  }

  function readings(now) {
    return Object.fromEntries([...pending].map(([tool, value]) => [tool, Math.max(0, value.at - now)]));
  }

  return { state, request, advance, readings, available };
}
