/**
 * The story reader's page turn: a sheet of paper that swings over the spine, with the page
 * being left on its front and the next page on its back.
 *
 * The book already shows the new pages when this runs. The sheet, and a copy of the old
 * page it has not covered yet, are laid on top in `stage` and removed when it lands.
 */
const DURATION = 760;

const paper = (className) => {
  const element = document.createElement('div');
  element.className = className;
  return element;
};

/**
 * A copy of the story holding only what pages `index` to `through` need, so long stories turn quickly.
 * Everything before the page's first paragraph becomes a spacer that keeps the lines where
 * they are in the real book.
 */
function copyPage(flow, index, through, step) {
  const article = flow.querySelector('.tale__story');
  const body = article?.querySelector('.tale__text');
  if (!body) return { copy: flow.cloneNode(true), shift: index };

  const origin = flow.getBoundingClientRect();
  const items = [...article.children].flatMap((child) => (child === body ? [...body.children] : [child]));
  const starts = items.map((item) => {
    const rect = item.getClientRects()[0];
    return rect ? { column: Math.floor((rect.left - origin.left + 1) / step), top: rect.top - origin.top } : null;
  });
  // The page begins inside the last item that starts at or before its top.
  let first = 0;
  let last = 0;
  starts.forEach((start, i) => {
    if (!start) return;
    if (start.column < index || (start.column === index && start.top < 1)) first = i;
    if (start.column <= through) last = i;
  });
  if (first <= 1) first = 0; // the heading and the drop cap stay together

  const copy = flow.cloneNode(false);
  const articleCopy = article.cloneNode(false);
  const bodyCopy = body.cloneNode(false);
  let shift = index;
  if (first > 0) {
    const spacer = document.createElement('p');
    spacer.style.cssText = `height: ${starts[first].top}px; margin: 0`;
    bodyCopy.append(spacer);
    shift = index - starts[first].column;
  }
  items.slice(first, last + 1).forEach((item, i) => {
    const itemCopy = item.cloneNode(true);
    if (first > 0 && i === 0) itemCopy.style.setProperty('margin-top', '0', 'important');
    if (item.parentElement === body) bodyCopy.append(itemCopy);
    else if (item.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING) articleCopy.append(itemCopy);
    else {
      if (bodyCopy.parentElement !== articleCopy) articleCopy.append(bodyCopy);
      articleCopy.append(itemCopy);
    }
  });
  if (bodyCopy.parentElement !== articleCopy) articleCopy.append(bodyCopy);
  copy.append(articleCopy);
  return { copy, shift };
}

/** One side of a sheet: `half` is 'left' or 'right' (of a spread), or 'full' (a single page). */
function printPage({ book, flow, shell, className, half, index, step }) {
  const face = paper(`${className} tale__face tale__face--${half}`);
  const view = paper('tale__face-view');
  view.style.left = `${book.offsetLeft - (half === 'right' ? shell.clientWidth / 2 : 0)}px`;
  view.style.top = `${book.offsetTop}px`;
  view.style.width = `${book.clientWidth}px`;
  view.style.height = `${book.clientHeight}px`;
  const { copy, shift } = copyPage(flow, index, half === 'right' ? index + 1 : index, step);
  copy.style.transform = `translateX(${-shift * step}px)`;
  view.append(copy);
  face.append(view, paper('tale__face-shade'));
  return face;
}

/** Starts the turn from page `from` to page `to`; returns a function that ends it at once. */
export function turnSheet({ stage, book, flow, shell, from, to, step, spread }) {
  const forward = to > from;
  const page = (className, half, index) => printPage({ book, flow, shell, className, half, index, step });
  const sheet = paper(`tale__sheet tale__sheet--${spread ? (forward ? 'right' : 'left') : 'full'}`);
  let under = null;
  let angles;

  if (spread) {
    // The old page on the far side stays until the sheet comes down on it.
    under = page('tale__under', forward ? 'left' : 'right', from);
    sheet.append(
      page('tale__front', forward ? 'right' : 'left', from),
      page('tale__reverse', forward ? 'left' : 'right', to),
    );
    angles = forward ? [0, -180] : [0, 180];
  } else {
    // One page at a time: it swings off to the left, or back in from there.
    if (!forward) under = page('tale__under', 'full', from);
    sheet.append(page('tale__front', 'full', forward ? from : to), paper('tale__reverse tale__face tale__face--blank'));
    angles = forward ? [0, -180] : [-180, 0];
  }

  stage.replaceChildren(...(under ? [under, sheet] : [sheet]));
  const timing = { duration: DURATION, easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)', fill: 'forwards' };
  const middle = (angles[0] + angles[1]) / 2;
  const animation = sheet.animate(
    [
      { transform: `rotateY(${angles[0]}deg)` },
      // The free edge lifts a little unevenly, the way a finger pulls a corner.
      { transform: `rotateY(${middle}deg) skewY(${angles[1] > angles[0] ? 2.5 : -2.5}deg)`, offset: 0.5 },
      { transform: `rotateY(${angles[1]}deg)` },
    ],
    timing,
  );
  for (const shade of stage.querySelectorAll('.tale__sheet .tale__face-shade')) {
    shade.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], timing);
  }
  const finish = () => {
    animation.onfinish = null;
    stage.replaceChildren();
  };
  animation.onfinish = finish;
  return finish;
}
