const { afterAnimationFrame } = require('bare-animation-frame')
const { Application, Switch, View, ViewController, Window } = require('bare-ui-kit')

let controller = null

exports.tolerance = 0

exports.mount = async function mount(t) {
  if (controller === null) {
    const window = new Window(Application.sharedApplication.connectedScenes[0])

    controller = new ViewController()

    window.rootViewController = controller
    window.makeKeyAndVisible()
  }

  const root = new View(0, 0, 400, 300)

  controller.view.addSubview(root)

  t.teardown(() => root.removeFromSuperview())

  await afterAnimationFrame()

  return root
}

exports.box = async function box(root, x, y, width, height) {
  const box = new View(x, y, width, height)
  const events = []

  for (const [name, type] of [
    ['touchesBegan', 'down'],
    ['touchesMoved', 'move'],
    ['touchesEnded', 'up']
  ]) {
    box.on(name, (touches) => {
      const { x, y } = touches[0].locationInView(box)

      events.push([type, x, y])
    })
  }

  root.addSubview(box)

  await afterAnimationFrame()

  return { view: box, events }
}

exports.toggle = async function toggle(root) {
  const toggle = new Switch()
  const changes = []

  toggle.sizeToFit()
  toggle.on('change', () => changes.push(toggle.isOn))

  root.addSubview(toggle)

  await afterAnimationFrame()

  return { view: toggle, changes }
}
