feetechServo.init(SerialPin.P14, SerialPin.P15, BaudRate.BaudRate115200)

basic.forever(function () {
    feetechServo.move(1, 1000, 1000)
    basic.pause(2000)
    feetechServo.move(1, 3000, 1000)
    basic.pause(2000)
})
