# Hands for Each Other: simulator prototype

An early, working prototype for the project **Hands for Each Other: Peer-Operated Care Robots**.

The idea of the project: people who need daily physical help operate assistive robots for one another. Care robots will need human operators for years; disabled peers can be those operators, with whatever movement they have.

This repository holds the first small piece: a browser simulator in which one person operates a robot arm for another person, and the person being helped can stop it at any time.

**The arm is simulated. No real robot is connected.**

## What works today

- A simulated arm with a gripper over a table, seen from above.
- Three tasks: hand over a cup, pick up a phone that fell on the floor, press a call button.
- Two roles: the operator, and the person being helped.
- A STOP button for the person being helped. After a stop only they can allow the arm to move again.
- The arm stops by itself when the connection to the operator is lost, and stays still when the connection returns.
- Assist mode (shared autonomy): when the gripper is close to an object, the software finishes the approach.
- Input by keyboard alone or by mouse alone (a chin joystick or a trackball acts as a mouse). Nothing needs dragging or holding. Gamepad input is written but has not been tested with a real gamepad yet.
- Spoken-style text announcements for screen readers, and a text hint that tells where the next target is, in steps.
- English and Russian.
- Three ways to connect the two people:
  1. both on one screen;
  2. two windows of the same browser on one computer;
  3. two devices over the internet (experimental, see below).
- A first draft of the open protocol: [PROTOCOL.md](PROTOCOL.md).

## What is not built yet

- No real robot hardware.
- No voice or face-gesture input in the simulator itself. External tools that turn voice or face gestures into key presses or mouse movement work with it.
- The connection between two devices is experimental. The two people exchange two long codes by hand (for example in a messenger). It uses a direct browser-to-browser connection and may fail on some networks. It was tested between two tabs on one computer only.
- No accounts, no consent screens, no recording. The prototype records nothing.
- No sound.
- Not tested yet: a real gamepad, a real screen reader, touch screens, and two devices on different networks.
- The arm moves in two dimensions only.

## How to try it

Open the page, choose a task, and move the arm.

| Input | Move | Grip | Release | Press | Other |
|---|---|---|---|---|---|
| Keyboard | Arrow keys or W A S D. A short press is one step, holding moves continuously. | G | R | P | Space: the obvious action. T: where is the target. Escape: STOP. |
| Mouse or chin joystick | Click a spot on the table, or use the arrow buttons. | Button on screen | Button on screen | Button on screen | |
| Gamepad | Left stick or D-pad | A (obvious action) | Y | X | B halts the arm. |

To see the safety rules:

- press **STOP** and try to move the arm;
- tick **Safety test: cut the connection** and wait two seconds.

## Run it on your computer

It is plain HTML, CSS and JavaScript with no build step and no dependencies.

```
python -m http.server 8765
```

Then open `http://localhost:8765/`. Opening `index.html` directly from the disk also works for the one-screen mode; the two-window and two-device modes need the page to be served over HTTP.

Keep both windows visible when you use two windows: browsers slow down pages in background tabs.

## Privacy

The page stores one thing in your browser: the chosen language. It sends nothing to any server. In the two-device mode the two browsers connect directly; to find a route they ask a public STUN server (`stun.l.google.com`), which sees the network addresses but none of the content.

## Licence

MIT. See [LICENSE](LICENSE).

## Кратко по-русски

Это ранний рабочий прототип проекта «Hands for Each Other»: браузерный симулятор, в котором один человек управляет роборукой, чтобы помочь другому, а тот, кому помогают, может остановить руку в любой момент.

Рука симулируется, настоящий робот не подключён. Работают три задачи (подать чашку, поднять упавший телефон, нажать кнопку вызова), кнопка СТОП, автоматическая остановка при обрыве связи, помощь при захвате, управление одной клавиатурой или одной мышью (подбородочным джойстиком), русский и английский языки. Управление с геймпада написано, но на настоящем геймпаде ещё не проверено. Связь между двумя устройствами через интернет экспериментальная и проверена только между двумя вкладками на одном компьютере. Прототип ничего не записывает.
