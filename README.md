# bare-pointer

Simulated pointer input for testing Bare apps. It presses, moves and releases a pointer over a view of the platform toolkit, so that what is under it sees the same events a user would cause.

```
npm i bare-pointer
```

## Usage

```js
const Pointer = require('bare-pointer')

const pointer = new Pointer()

await pointer.tap(button)

await pointer.down(view, 10, 10)
await pointer.move(view, 50, 10)
await pointer.up()

pointer.destroy()
```

## Platforms

| Platform | Views          | Input                                                  |
| -------- | -------------- | ------------------------------------------------------ |
| macOS    | `bare-app-kit` | Mouse events sent to the window of the view            |
| iOS      | `bare-ui-kit`  | Touches synthesized through `bare-ui-kit-touch`        |
| Linux    | `bare-gtk`     | XTest through `bare-x11-xtest`, which needs GDK on X11 |
| Android  | `bare-ndk`     | Motion events dispatched to the root of the view       |
| Windows  | `bare-win-ui`  | `SendInput()` through `bare-user32`                    |

Points are in the coordinates of the view, in the units that layouts use on each platform: points on macOS and iOS, logical pixels on Linux, dp on Android, and effective pixels on Windows. On Android they are converted to the pixels that views are laid out in.

A node of <https://github.com/holepunchto/bare-native> can be pressed as it is, in place of the view it wraps. Any object that holds a view under `Symbol.for('bare.native.view')` is read the same way.

On Linux the input goes through the system, so the window of the view has to be the one on top at the point. On Windows it does too, and a window covered at the point is brought to the foreground first. On macOS, a control tracks the mouse until it is released, so press one with `tap()` rather than `down()`.

On macOS, a window that can become key only takes a press while its application is active, and an application launched in the background cannot make itself active while another one is in front. Launch it in the foreground, as `bare-native-test` does.

On Windows, a press that no element marks as handled can leave windows opened after it without pointer input once one of them has closed. Have something take every press, such as the root of each window.

## License

Apache-2.0
