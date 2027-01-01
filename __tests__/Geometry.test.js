const { DEFAULT_ARROW_SIZE } = require('../src/Constants');
const { computeGeometry } = require('../src/Geometry');
const { Placement, Rect, Size } = require('../src/Types');

const vertical = {
  displayArea: new Rect(0, 0, 320, 640),
  requestedContentSize: new Size(200, 100)
};
const horizontal = {
  displayArea: new Rect(0, 0, 640, 320),
  requestedContentSize: new Size(100, 200)
};

function place(layout, [x, y], offset, previousPlacement) {
  const fromRect = new Rect(x, y, 40, 40);
  const displayArea = Rect.clone(layout.displayArea);
  const geometry = computeGeometry({
    displayArea,
    requestedContentSize: layout.requestedContentSize,
    fromRect,
    placement: Placement.AUTO,
    previousPlacement,
    offset,
    arrowSize: DEFAULT_ARROW_SIZE,
    popoverStyle: {},
    debug: () => {}
  });
  expect(fromRect).toEqual(new Rect(x, y, 40, 40));
  expect(displayArea).toEqual(layout.displayArea);
  return geometry;
}

for (const offset of [20, 0]) {
  test.each([
    ['top', 'bottom', vertical, [140, 540], [140, 60], { x: 160, y: 100 + offset }],
    ['bottom', 'top', vertical, [140, 60], [140, 540], { x: 160, y: 540 - offset }],
    ['left', 'right', horizontal, [540, 140], [60, 140], { x: 100 + offset, y: 160 }],
    ['right', 'left', horizontal, [60, 140], [540, 140], { x: 540 - offset, y: 160 }]
  ])(`auto %s to %s with offset ${offset}`, (from, to, layout, start, end, anchor) => {
    const first = place(layout, start, offset);
    expect(first.placement).toBe(from);

    const next = place(layout, end, offset, first.placement);
    expect(next.placement).toBe(to);
    expect(next.anchorPoint).toEqual(anchor);
    expect(next).toEqual(place(layout, end, offset));
  });
}

test('auto ranks fallback sides using the unshifted rectangle', () => {
  const square = {
    displayArea: new Rect(0, 0, 320, 320),
    requestedContentSize: new Size(100, 100)
  };
  const first = place(square, [140, 220], 20);
  expect(first.placement).toBe(Placement.TOP);

  // The right side has 10 more points of space than the bottom.
  const next = place(square, [50, 60], 20, first.placement);
  expect(next.placement).toBe(Placement.RIGHT);
  expect(next.anchorPoint).toEqual({ x: 110, y: 80 });
});

test('auto keeps a previous side that still fits even when another has more space', () => {
  const first = place(vertical, [140, 540], 20);
  const next = place(vertical, [140, 200], 20, first.placement);
  expect(next.placement).toBe(Placement.TOP);
  expect(next.anchorPoint.y).toBe(180);
});

test.each([[Placement.TOP, 340], [Placement.BOTTOM, 60]])(
  'auto stays centered inside the source after leaving %s as horizontal insets change',
  (side, y) => {
    const fromRect = new Rect(0, y, 360, 240);
    const layout = (inset, previousPlacement) => computeGeometry({
      displayArea: new Rect(inset, 0, 360 - 2 * inset, 640),
      requestedContentSize: new Size(310, 100),
      fromRect,
      placement: Placement.AUTO,
      previousPlacement,
      offset: 20,
      arrowSize: DEFAULT_ARROW_SIZE,
      popoverStyle: {},
      debug: () => {}
    });

    const first = layout(0, Placement.AUTO);
    expect(first.placement).toBe(side);
    const centered = layout(20, first.placement);
    const next = layout(21, centered.placement);
    for (const geom of [centered, next]) {
      expect(geom.placement).toBe(Placement.FLOATING);
      expect(geom.popoverOrigin).toEqual({ x: 25, y: y + 70 });
      expect(geom.anchorPoint).toEqual({ x: 180, y: y + 120 });
    }
  }
);
