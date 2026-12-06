import { MANIFEST } from "./manifest";
import { makeFrame, nodeId, parseStrictInt, randomValue, type RingBufferModel } from "./shared";
import type { StepFrame, Visualizer } from "./types";

type RingKind = "circular-queue" | "deque";

function wrap(index: number, capacity: number) {
  return (index + capacity) % capacity;
}

function ringFrame(
  model: RingBufferModel,
  id: string,
  title: string,
  narration: string,
  pseudocode: string,
  active?: number,
): StepFrame {
  const { slots, head, size } = model;
  const back = wrap(head + size - 1, slots.length);
  const nodes = slots.map((value, index) => {
    const angle = index * 2 * Math.PI / slots.length;
    const end = size && index === head ? (head === back ? " · front/back" : " · front")
      : size && index === back ? " · back" : "";
    return {
      id: nodeId(index), label: value === null ? "—" : String(value), detail: `slot ${index}${end}`,
      position: { x: 2.45 * Math.sin(angle), y: 2.45 * Math.cos(angle), z: 0 },
      shape: "box" as const, active: index === active,
    };
  });
  return makeFrame(id, title, narration, pseudocode, "O(1) for a fixed-capacity buffer", nodes);
}

export function ringVisualizer(kind: RingKind, seed: RingBufferModel): Visualizer<RingBufferModel> {
  const meta = MANIFEST[kind];
  return {
    id: kind, ...meta,
    initialModel() {
      return { ...seed, slots: [...seed.slots] };
    },
    initialFrames(model) {
      return [ringFrame(model, `${kind}-ready`, "Ring / ready",
        `The buffer has ${model.slots.length} slots and ${model.size} occupied ones. Front and back are logical positions in the ring.`,
        "slot <- index mod capacity", model.size ? model.head : undefined)];
    },
    run(model, operation, input, randomize = false) {
      const { slots, head, size } = model;
      const capacity = slots.length;
      const adding = operation === "enqueue" || operation === "push-front" || operation === "push-back";
      const front = operation === "push-front" || operation === "pop-front" || operation === "dequeue";
      const label = adding ? "Insert" : "Remove";
      const held = (narration: string) => ({
        model,
        frames: [ringFrame(model, `${kind}-held`, `${label} / held`, narration, "leave buffer unchanged")],
      });
      if (adding && size === capacity) return held("The buffer is full. No occupied slot was overwritten.");
      if (!adding && size === 0) return held("The buffer is empty. There is no value to remove.");
      const index = front ? (adding ? wrap(head - 1, capacity) : head)
        : wrap(head + size - (adding ? 0 : 1), capacity);
      const formula = front
        ? (adding ? "(head - 1 + capacity) mod capacity" : "head")
        : adding ? "(head + size) mod capacity" : "(head + size - 1) mod capacity";
      const nextSlots = [...slots];
      let value = slots[index];
      if (adding) {
        const parsed = randomize ? { ok: true as const, value: randomValue() } : parseStrictInt(input);
        if (!parsed.ok) return held("Enter an integer in the allowed range before inserting.");
        value = parsed.value;
      }
      nextSlots[index] = adding ? value : null;
      const next = {
        slots: nextSlots,
        head: front ? (adding ? index : wrap(head + 1, capacity)) : head,
        size: size + (adding ? 1 : -1),
      };
      const changeHead = front ? (adding ? "head <- index; " : "head <- (head + 1) mod capacity; ") : "";
      return {
        model: next,
        frames: [
          ringFrame(model, `${kind}-select`, `${label} / locate slot`,
            `The head is at slot ${head} and the size is ${size}. Compute the physical slot for the ${front ? "front" : "back"} operation.`,
            `index <- ${formula}`),
          ringFrame(next, `${kind}-update`, `${label} / update slot`,
            `${adding ? "Inserted" : "Removed"} ${value} ${adding ? "at" : "from"} slot ${index}. The new head is ${next.head} and the size is ${next.size}.`,
            `${adding ? "slots[index] <- value" : "slots[index] <- empty"}; ${changeHead}size <- size ${adding ? "+ 1" : "- 1"}`, index),
        ],
      };
    },
  };
}
