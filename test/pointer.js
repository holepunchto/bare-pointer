const { test } = require('bare-tap')
const AnimationFrameProvider = require('bare-animation-frame')
const fixture = require('#fixture')
const Pointer = require('..')

function near(t, actual, expected, message) {
  const close =
    actual.length === expected.length &&
    actual.every(
      ([name, x, y], i) =>
        name === expected[i][0] &&
        Math.abs(x - expected[i][1]) <= fixture.tolerance &&
        Math.abs(y - expected[i][2]) <= fixture.tolerance
    )

  if (close) t.pass(message)
  else t.deepStrictEqual(actual, expected, message)
}

function frame(view) {
  return new AnimationFrameProvider(view).afterAnimationFrame()
}

async function setup(t) {
  const root = await fixture.mount(t)
  const pointer = new Pointer()

  t.teardown(() => pointer.destroy())

  return { root, pointer }
}

test('taps the middle of a view', async (t) => {
  const { root, pointer } = await setup(t)
  const { view, events } = await fixture.box(root, 40, 30, 100, 80)

  await pointer.tap(view)

  near(t, events, [
    ['down', 50, 40],
    ['up', 50, 40]
  ])
})

test('presses a point within a view', async (t) => {
  const { root, pointer } = await setup(t)
  const { view, events } = await fixture.box(root, 40, 30, 100, 80)

  await pointer.down(view, 10, 20)

  t.ok(pointer.pressed, 'pressed')

  await pointer.up()

  t.notOk(pointer.pressed, 'released')

  near(t, events, [
    ['down', 10, 20],
    ['up', 10, 20]
  ])
})

test('drags within a view', async (t) => {
  const { root, pointer } = await setup(t)
  const { view, events } = await fixture.box(root, 40, 30, 100, 80)

  await pointer.down(view, 10, 10)
  await pointer.move(view, 30, 40)
  await pointer.up()

  const moves = events.filter(([name]) => name === 'move')

  t.ok(moves.length > 0, 'moved')
  near(t, moves.slice(-1), [['move', 30, 40]], 'to the point')
  near(t, events.slice(-1), [['up', 30, 40]], 'released there')
})

test('presses the view a node wraps', async (t) => {
  const { root, pointer } = await setup(t)
  const { view, events } = await fixture.box(root, 40, 30, 100, 80)

  const node = { [Symbol.for('bare.native.view')]: view }

  await pointer.tap(node)

  near(t, events.splice(0), [
    ['down', 50, 40],
    ['up', 50, 40]
  ])

  await pointer.down(node, 10, 20)
  await pointer.move(node, 30, 40)
  await pointer.up()

  near(t, events.slice(0, 1), [['down', 10, 20]], 'and drags it')
  near(t, events.slice(-2), [
    ['move', 30, 40],
    ['up', 30, 40]
  ])
})

test('presses the topmost view', async (t) => {
  const { root, pointer } = await setup(t)
  const below = await fixture.box(root, 40, 30, 100, 80)
  const above = await fixture.box(root, 40, 30, 100, 80)

  await pointer.tap(above.view)

  t.equal(above.events.length, 2, 'the view on top')
  t.equal(below.events.length, 0, 'not the one below')
})

test('toggles a switch', async (t) => {
  const { root, pointer } = await setup(t)
  const { view, changes, x, y } = await fixture.toggle(root)

  await pointer.tap(view, x, y)

  // GTK only switches once its animation has finished.
  for (let i = 0; i < 30 && changes.length === 0; i++) await frame(view)

  t.deepStrictEqual(changes, [true])
})

test('tapping a text box focuses it', { skip: fixture.textBox === undefined }, async (t) => {
  const { root, pointer } = await setup(t)
  const { view, events } = await fixture.textBox(root)

  await pointer.tap(view)

  t.deepStrictEqual(events, ['focus'])
})

test('is down only once at a time', async (t) => {
  const { root, pointer } = await setup(t)
  const { view } = await fixture.box(root, 40, 30, 100, 80)

  await t.rejects(() => pointer.up(), /Pointer is not down/, 'cannot release first')
  await t.rejects(() => pointer.move(view), /Pointer is not down/, 'cannot move first')

  await pointer.down(view)

  await t.rejects(() => pointer.down(view), /Pointer is already down/, 'cannot press twice')
  await t.rejects(() => pointer.tap(view), /Pointer is already down/, 'cannot tap while down')

  await pointer.up()
})

// iOS and Android have a single window.
const windows = { skip: fixture.popup === undefined }

test('presses a view in a window shown after another was hidden', windows, async (t) => {
  const { pointer } = await setup(t)

  const first = await fixture.popup(t)
  const before = await fixture.box(first.root, 40, 30, 100, 80)

  await pointer.tap(before.view)

  first.hide()

  const second = await fixture.popup(t)
  const after = await fixture.box(second.root, 40, 30, 100, 80)

  await pointer.tap(after.view)

  t.deepStrictEqual(
    before.events.map(([name]) => name),
    ['down', 'up'],
    'the first window'
  )
  t.deepStrictEqual(
    after.events.map(([name]) => name),
    ['down', 'up'],
    'the second window'
  )
})

test('presses a view in a window behind another', windows, async (t) => {
  const { root, pointer } = await setup(t)
  const { view, events } = await fixture.box(root, 40, 30, 100, 80)

  await fixture.popup(t)

  await pointer.tap(view)

  t.deepStrictEqual(
    events.map(([name]) => name),
    ['down', 'up']
  )
})

test('is not held up by a press that hides its window', windows, async (t) => {
  const { pointer } = await setup(t)

  const popup = await fixture.popup(t)
  const { view, events } = await fixture.box(popup.root, 40, 30, 100, 80, popup.hide)

  await pointer.tap(view)

  t.deepStrictEqual(
    events.map(([name]) => name),
    ['down', 'up']
  )
})

// Windows drops input to a window it has just shown until the system compositor
// routes input to its content.
const shown = { skip: fixture.shown === undefined }

test('presses a view in a window that was just shown', shown, async (t) => {
  const { pointer } = await setup(t)
  const { view, events } = fixture.shown(t)

  await pointer.tap(view)

  t.deepStrictEqual(
    events.map(([name]) => name),
    ['down', 'up']
  )
})
