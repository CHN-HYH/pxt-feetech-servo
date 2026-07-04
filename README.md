# pxt-feetech-servo

MakeCode extension for Feetech serial bus servos on micro:bit.

## Blocks

- `Feetech init TX RX baud`: redirect micro:bit serial to the servo bus.
- `Feetech servo ID move to time`: move a servo to a target position.
- `Feetech set servo current ID to new ID`: change a servo ID. Only connect one servo when using broadcast ID `254`.
- `Feetech request position ID`: send a read-position command.
- `Feetech read position ID timeout(ms)`: request and wait for the current position. Returns `0` if no valid response arrives.
- `Feetech write ID address data length`: advanced raw register write block.

## Example

```typescript
feetechServo.init(SerialPin.P14, SerialPin.P15, BaudRate.BaudRate115200)

basic.forever(function () {
    feetechServo.move(1, 1000, 1000)
    basic.pause(2000)
    feetechServo.move(1, 3000, 1000)
    basic.pause(2000)
})
```

## Wiring Notes

The servo bus uses serial communication at `115200` baud. Connect the micro:bit TX pin to the servo bus input through the correct level/power interface for your servo driver board. Do not power servos directly from the micro:bit.
=======
# pxt-feetech-servo
