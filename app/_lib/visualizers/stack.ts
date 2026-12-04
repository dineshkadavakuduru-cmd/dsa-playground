import type { OperationDefinition, OperationResult, SceneNode, StepFrame, Visualizer } from "./types";
import {
  heldFrame,
  makeFrame,
  nodeId,
  parseStrictInt,
  randomValue,
  type ParsedInt,
  type StackModel,
} from "./shared";

function stackNodes(values: number[], activeIndex?: number): SceneNode[] {
  return values.map((value, index) => ({
    id: nodeId(index),
    label: String(value),
    position: { x: 0, y: (values.length - 1 - index) * 1.55, z: 0 },
    shape: 'box' as const,
    active: index === activeIndex || (activeIndex === undefined && index === values.length - 1),
  }));
}

function executeStack(model: StackModel, operation: string, rawInput?: string, randomize = false): OperationResult {
  if (operation === 'peek') {
    if (!model.values.length) {
      return { model, frames: [heldFrame('stack-peek-empty', 'Peek / empty', 'The stack is empty, so there is no top value to inspect.', 'if top = -1: return null', stackNodes([]))] };
    }
    const top = model.values[model.values.length - 1];
    return {
      model,
      frames: [
        makeFrame('stack-peek', 'Peek / inspect', `${top} is the top value. Peek only reads it; nothing is added or removed.`, 'value <- stack[top]', 'O(1)', stackNodes(model.values, model.values.length - 1)),
      ],
    };
  }
  if (operation === 'push') {
    const parsed: ParsedInt = randomize ? { ok: true, value: randomValue() } : parseStrictInt(rawInput);
    if (!parsed.ok) {
      return { model, frames: [heldFrame('stack-push-invalid', 'Push / held', `Invalid input. ${parsed.reason}`, 'require integer in ±100000', stackNodes(model.values))] };
    }
    const numeric = parsed.value;
    const values = [...model.values, numeric];
    return {
      model: { values },
      frames: [
        makeFrame('stack-push-start', 'Push / approach', `Read ${numeric} as the incoming value.`, 'newNode.value <- key', 'O(1)', stackNodes(model.values)),
        makeFrame('stack-push-end', 'Push / settle', `${numeric} becomes the new top (LIFO); the previous top is now below it.`, 'top <- top + 1', 'O(1)', stackNodes(values, values.length - 1)),
      ],
    };
  }
  if (!model.values.length) {
    return { model, frames: [heldFrame('stack-pop-empty', 'Pop / empty', 'The stack is empty, so there is no top value to remove (underflow).', 'if top = -1: return null', stackNodes([]))] };
  }
  const values = model.values.slice(0, -1);
  return {
    model: { values },
    frames: [
      makeFrame('stack-pop-start', 'Pop / lift', `The top value ${model.values[model.values.length - 1]} is selected for removal (LIFO).`, 'value <- stack[top]', 'O(1)', stackNodes(model.values, model.values.length - 1)),
      makeFrame('stack-pop-end', 'Pop / close', 'The top block leaves the stage and the new top is exposed.', 'top <- top - 1', 'O(1)', stackNodes(values, values.length - 1)),
    ],
  };
}

const operations: OperationDefinition[] = [
  {
    value: 'push',
    label: 'Push',
    description: 'Place a value on top of the stack.',
    inputLabel: 'Value',
    placeholder: '42',
  },
  {
    value: 'pop',
    label: 'Pop',
    description: 'Remove the most recently added value.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
  {
    value: 'peek',
    label: 'Peek',
    description: 'Inspect the top value without removing it.',
    inputLabel: 'Value',
    placeholder: 'no input needed',
  },
];

export const stackVisualizer: Visualizer<StackModel> = {
  id: 'stack',
  label: 'Stack',
  short: 'LIFO',
  description: 'Last in, first out. The interface exposes only the top and has no arbitrary index access.',
  complexity: 'O(1) push, pop, and peek at top',
  initialModel() {
    return { values: [12, 7, 19] };
  },
  initialFrames(model): StepFrame[] {
    const values = model.values;
    return [
      makeFrame(
        'stack-overview',
        'Stack / ready',
        'The top of the stack is the only end that accepts a push or pop.',
        'top <- n - 1',
        stackVisualizer.complexity,
        stackNodes(values),
        [],
        { activeId: nodeId(values.length - 1), camera: 'default' },
      ),
    ];
  },
  operations,
  run(model, operation, input, randomize = false): OperationResult {
    return executeStack(model, operation, input, randomize);
  },
};
