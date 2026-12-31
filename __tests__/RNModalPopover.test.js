const React = require('react');
const renderer = require('react-test-renderer');

jest.mock('react-native', () => ({ Modal: 'Modal' }));
jest.mock('../src/AdaptivePopover', () => 'AdaptivePopover');
jest.mock('../src/Constants', () => ({ MULTIPLE_POPOVER_WARNING: 'already showing' }));

let RNModalPopover;
const roots = [];

beforeEach(() => {
  jest.isolateModules(() => {
    RNModalPopover = require('../src/RNModalPopover').default;
  });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  roots.splice(0).forEach(root => root.unmount());
  jest.restoreAllMocks();
});

function mount(onCloseStart) {
  const root = renderer.create(React.createElement(RNModalPopover, { isVisible: true, onCloseStart }));
  roots.push(root);
  return {
    modal: root.root.findByType('Modal').props,
    close: root.root.findByType('AdaptivePopover').props.onCloseStart,
    unmount: () => root.unmount()
  };
}

test('unmount after native show releases the guard even without close-start', () => {
  const a = mount();
  a.modal.onShow();
  a.unmount();
  expect(mount().modal.visible).toBe(true);
  expect(console.warn).not.toHaveBeenCalled();
});

test('unmounting a blocked popover leaves the shown one protected', () => {
  mount().modal.onShow();
  const blocked = mount();
  expect(blocked.modal.visible).toBe(false);
  blocked.unmount();
  expect(mount().modal.visible).toBe(false);
  expect(console.warn).toHaveBeenCalledWith('already showing');
});

test('a late close callback cannot release a newer modal', () => {
  const a = mount();
  a.modal.onShow();
  a.unmount();
  const b = mount();
  expect(b.modal.visible).toBe(true);
  b.modal.onShow();
  a.close();
  expect(mount().modal.visible).toBe(false);
});

test('a late native show after unmount cannot block a new modal', () => {
  const a = mount();
  a.unmount();
  a.modal.onShow();
  expect(mount().modal.visible).toBe(true);
});

test('if two shows were pending, closing one leaves the other protected', () => {
  const a = mount();
  const b = mount();
  a.modal.onShow();
  b.modal.onShow();
  b.close();
  expect(mount().modal.visible).toBe(false);
  a.close();
  expect(mount().modal.visible).toBe(true);
});

test('ordinary close-start releases the guard and forwards the callback', () => {
  const onCloseStart = jest.fn();
  const a = mount(onCloseStart);
  a.modal.onShow();
  a.close();
  expect(onCloseStart).toHaveBeenCalledTimes(1);
  expect(mount().modal.visible).toBe(true);
});
