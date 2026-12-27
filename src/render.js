import { cleanRemovedNodes } from './handlers.js';
import { runMounts } from './lifecycle.js';

export async function render(parentSelector, content) {
  const element = await content;
  const parent = document.querySelector(parentSelector);
  const previousNodes = Array.from(parent.childNodes);

  parent.replaceChildren(element);
  const errors = [];
  cleanRemovedNodes(previousNodes, errors);
  runMounts(parent, errors);
  if (errors.length === 1) throw errors[0];
  if (errors.length > 1) throw new AggregateError(errors, 'WoodJSX lifecycle callbacks failed');
};
