import type { OperationResult, SceneNode, StepFrame, Visualizer } from "./types";
import {
  heldFrame,
  makeFrame,
  nodeId,
  parseStrictInt,
  randomValue,
  type ParsedInt,
  type QueueModel,
} from "./shared";
import { MANIFEST } from "./manifest";

const { label, short, description, complexity, operations } = MANIFEST.queue;

function queueNodes(values: number[], activeIndex?: number): SceneNode[] {
  const center = (values.length - 1) / 2;
  return values.map((value, index) => ({
    id: nodeId(index),
    label: String(value),
    position: { x: (index - center) * 2.25, y: 0, z: 0 },
    shape: 'box' as const,
    active: activeIndex !== undefined ? index === activeIndex : index === 0,
  }));
}

function executeQueue(model: QueueModel, operation: string, rawInput?: string, randomize = false): OperationResult {
  if (operation === 'peek') {
    if (!model.values.length) {
      return { model, frames: [heldFrame('queue-peek-empty', 'Peek / empty', 'The queue is empty, so there is no front value to inspect.', 'if front > rear: return null', queueNodes([]))] };
    }
    return {
      model,
      frames: [
        makeFrame('queue-peek', 'Peek / inspect', `${model.values[0]} is the front value. Peek only reads it; the queue order is unchanged.`, 'value <- queue[front]', 'O(1)', queueNodes(model.values, 0)),
      ],
    };
  }
  if (operation === 'enqueue') {
    const parsed: ParsedInt = randomize ? { ok: true, value: randomValue() } : parseStrictInt(rawInput);
    if (!parsed.ok) {
      return { model, frames: [heldFrame('queue-enqueue-invalid', 'Enqueue / held', `Invalid input. ${parsed.reason}`, 'require integer in ±100000', queueNodes(model.values))] };
    }
    const numeric = parsed.value;
    const values = [...model.values, numeric];
    return {
      model: { values },
      frames: [
        makeFrame('queue-enqueue-start', 'Enqueue / approach', `Prepare to add ${numeric} at the rear of the queue.`, 'rear <- rear + 1', 'O(1)', queueNodes(model.values, -1)),
        makeFrame('queue-enqueue-end', 'Enqueue / settle', `${numeric} is now the rear value (FIFO); the front remains ready for service.`, 'queue[rear] <- key', 'O(1)', queueNodes(values, values.length - 1)),
      ],
    };
  }
  if (!model.values.length) {
    return { model, frames: [heldFrame('queue-dequeue-empty', 'Dequeue / empty', 'The queue is empty, so there is no front value to remove (underflow).', 'if front > rear: return null', queueNodes([]))] };
  }
  const values = model.values.slice(1);
  return {
    model: { values },
    frames: [
      makeFrame('queue-dequeue-start', 'Dequeue / release', `Select ${model.values[0]} at the front for removal (FIFO).`, 'value <- queue[front]', 'O(1) in a linked queue', queueNodes(model.values, 0)),
      makeFrame('queue-dequeue-end', 'Dequeue / close', values.length
        ? `${values[0]} becomes the front. The display closes the gap without changing the order.`
        : 'The last value has left. The queue is now empty.',
      'front <- front.next', 'O(1) in a linked queue', queueNodes(values, 0)),
    ],
  };
}

export const queueVisualizer: Visualizer<QueueModel> = {
  id: 'queue',
  label,
  short,
  description,
  complexity,
  initialModel() {
    return { values: [4, 8, 15] };
  },
  initialFrames(model): StepFrame[] {
    const values = model.values;
    return [
      makeFrame(
        'queue-overview',
        'Queue / ready',
        'New values enter at rear; service begins at front.',
        'front -> 0    rear -> n - 1',
        queueVisualizer.complexity,
        queueNodes(values),
        [],
        { activeId: nodeId(0), camera: 'default' },
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    return executeQueue(model, operation, input, randomize);
  },
};
