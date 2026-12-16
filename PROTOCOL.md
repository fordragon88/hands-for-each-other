# Hands for Each Other: protocol draft 0.1

This is a first draft. It describes the messages that the simulator prototype in this repository sends today. It is small on purpose: the goal is that any assistive input device can drive any assistive robot through the same few messages.

Protocol id: `h4eo/0.1`

## Two sides

| Side | Who | What runs there |
|---|---|---|
| Arm side | The person being helped | The robot arm (in this prototype: a simulated arm) and the STOP control |
| Operator side | The peer who helps | The input devices: keyboard, mouse or chin joystick, gamepad |

Every message is one JSON object with a type field `t`. The transport only has to deliver messages in order. The prototype uses three transports: inside one page, between two windows of one browser (`BroadcastChannel`), and between two browsers (a WebRTC data channel).

## Operator to arm

| Message | Fields | Meaning |
|---|---|---|
| `hb` | none | Heartbeat. Sent every 400 ms. |
| `move` | `dx`, `dy` from -1 to 1 | Jog: move in this direction. It is valid for 400 ms only, so it must be repeated while the input is held. |
| `goto` | `x`, `y` in table units | Go to this point at the allowed speed. |
| `step` | `dx`, `dy`: -1, 0 or 1 | Move one step (6 units) from the current target. Steps add up on the arm side, so a slow connection cannot lose them. |
| `halt` | none | Stop the current motion. The operator may move again afterwards. |
| `grip` | none | Close the gripper on the object in reach. |
| `release` | none | Open the gripper. |
| `press` | none | Press the button in reach. |
| `act` | none | The obvious action: release if holding, press if at the button, grip otherwise. For one-switch users. |

The table is 100 units wide and 60 units deep. `x` grows to the right and `y` grows towards the viewer.

## Either side to arm

| Message | Fields | Meaning |
|---|---|---|
| `task` | `id`: `handover`, `phone` or `button` | Choose the task. |
| `reset` | `scope`: `task` or `all` | Put the objects back. |
| `speed` | `v`: `1` or `0.5` | Arm speed limit. |
| `assist` | `on`: true or false | Shared autonomy on or off. |

## Arm side only

| Message | Meaning |
|---|---|
| `stop` | Latched stop. Only the person being helped can send it. |
| `stop.clear` | Allows motion again. Only the person being helped can send it. |

In the prototype these two never travel over the network: the STOP control sits on the same device as the arm, so a lost connection cannot disable it.

## Arm to operator

| Message | Fields | Meaning |
|---|---|---|
| `state` | arm position and target, held object, object positions, task, done flags, `stopped`, `linkLost`, `speed`, `assist` | Sent every 100 ms. It is also the heartbeat in this direction. |
| `event` | `e`, `id` | Something happened: `gripped`, `released`, `taskDone`, `stopped`, `linkLost` and so on. Used for spoken and written announcements. |

## Safety rules

1. **Stop wins.** While `stopped` is true the arm ignores every motion command. Only the person being helped can clear it.
2. **Stop on a lost heartbeat.** If the arm side receives no `hb` for 2 seconds, it stops and drops its current target. When the connection returns, the arm stays still until a new command arrives.
3. **Jog commands expire.** A `move` is valid for 400 ms. If the operator's device freezes or the key is released, the arm stops by itself.
4. **Speed is limited on the arm side.** The operator cannot ask for more than the arm side allows.
5. **Motion commands come from the operator only, stop commands from the person being helped only.** The arm side checks the sender of each message.
6. **Recording is off by default.** The prototype records nothing at all. A later version must ask both people before recording, and the recordings belong to them.

## Shared autonomy in this draft

With `assist` on, a `grip` or `press` sent when the gripper is within 16 units of an object makes the arm finish the approach itself and then act. The operator chooses the object by moving near it; the software does the last, fine part. Any new motion command or a stop cancels it.

## Not in this draft yet

- Real robot hardware. The plan is to map these messages to low-cost open arms of the LeRobot SO-101 class.
- Authentication of the two people and encryption beyond what WebRTC provides.
- Consent messages for recording and for learning from recordings.
- Depth (a third axis), wrist rotation and force limits.
- Voice and face-gesture input. They would send the same messages as the inputs above.
