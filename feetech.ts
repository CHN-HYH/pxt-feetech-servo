/**
 * Feetech serial bus servo blocks.
 */
//% weight=90 color=#1f77b4 icon="\uf085" block="Feetech Servo"
namespace feetechServo {
    const CMD_READ = 0x02
    const CMD_WRITE = 0x03
    const ADDR_ID = 0x05
    const ADDR_GOAL_POSITION = 0x2a
    const ADDR_CURRENT_POSITION = 0x38
    const MIN_POSITION = 96
    const MAX_POSITION = 4000

    let rxData = pins.createBuffer(8)
    let rxIndex = 0
    let rxState = 0
    let received = false

    /**
     * Configure the micro:bit serial pins for Feetech bus servo communication.
     */
    //% blockId=feetech_servo_init
    //% block="Feetech init TX %tx RX %rx baud %baud"
    //% tx.defl=SerialPin.P14 rx.defl=SerialPin.P15 baud.defl=BaudRate.BaudRate115200
    //% weight=100
    export function init(tx: SerialPin, rx: SerialPin, baud: BaudRate): void {
        serial.redirect(tx, rx, baud)
    }

    /**
     * Move a servo to a target position.
     * ID 254 broadcasts to all servos on the bus.
     */
    //% blockId=feetech_servo_move
    //% block="Feetech servo ID %id move to %position time %time"
    //% id.min=1 id.max=254 id.defl=1
    //% position.min=96 position.max=4000 position.defl=1000
    //% time.min=0 time.max=30000 time.defl=1000
    //% weight=90
    export function move(id: number, position: number, time: number): void {
        id = clamp(id, 1, 254)
        position = clamp(position, MIN_POSITION, MAX_POSITION)
        time = clamp(time, 0, 65535)

        const posL = position & 0xff
        const posH = (position >> 8) & 0xff
        const timeL = time & 0xff
        const timeH = (time >> 8) & 0xff

        writePacket([
            0xff, 0xff, id, 0x09, CMD_WRITE, ADDR_GOAL_POSITION,
            posL, posH, 0x00, 0x00, timeL, timeH,
            checksum([id, 0x09, CMD_WRITE, ADDR_GOAL_POSITION, posL, posH, 0x00, 0x00, timeL, timeH])
        ])
    }

    /**
     * Change a servo ID. Only connect one servo when using broadcast ID 254.
     */
    //% blockId=feetech_servo_set_id
    //% block="Feetech set servo current ID %currentId to new ID %newId"
    //% currentId.min=1 currentId.max=254 currentId.defl=254
    //% newId.min=1 newId.max=250 newId.defl=1
    //% weight=80
    export function setId(currentId: number, newId: number): void {
        currentId = clamp(currentId, 1, 254)
        newId = clamp(newId, 1, 250)

        writePacket([
            0xff, 0xff, currentId, 0x04, CMD_WRITE, ADDR_ID, newId,
            checksum([currentId, 0x04, CMD_WRITE, ADDR_ID, newId])
        ])
    }

    /**
     * Send a read-position request.
     */
    //% blockId=feetech_servo_request_position
    //% block="Feetech request position ID %id"
    //% id.min=1 id.max=250 id.defl=1
    //% weight=70
    export function requestPosition(id: number): void {
        id = clamp(id, 1, 250)
        clearReceived()

        writePacket([
            0xff, 0xff, id, 0x04, CMD_READ, ADDR_CURRENT_POSITION, 0x02,
            checksum([id, 0x04, CMD_READ, ADDR_CURRENT_POSITION, 0x02])
        ])
    }

    /**
     * Read the current servo position. Returns 0 when no valid response arrives before timeout.
     */
    //% blockId=feetech_servo_read_position
    //% block="Feetech read position ID %id timeout(ms) %timeout"
    //% id.min=1 id.max=250 id.defl=1
    //% timeout.min=10 timeout.max=1000 timeout.defl=100
    //% weight=60
    export function readPosition(id: number, timeout: number): number {
        requestPosition(id)

        const start = input.runningTime()
        while (input.runningTime() - start < timeout) {
            receiveBytes()
            if (received) {
                const value = getReceivedPosition()
                clearReceived()
                return value
            }
            basic.pause(1)
        }

        return 0
    }

    /**
     * Send a custom write command with up to four data bytes.
     */
    //% blockId=feetech_servo_write_register
    //% block="Feetech write ID %id address %address data %data0 %data1 %data2 %data3 length %length"
    //% id.min=1 id.max=254 id.defl=1
    //% address.min=0 address.max=255 address.defl=42
    //% data0.min=0 data0.max=255 data1.min=0 data1.max=255 data2.min=0 data2.max=255 data3.min=0 data3.max=255
    //% length.min=1 length.max=4 length.defl=1
    //% advanced=true weight=20
    export function writeRegister(id: number, address: number, data0: number, data1: number, data2: number, data3: number, length: number): void {
        id = clamp(id, 1, 254)
        address = clamp(address, 0, 255)
        length = clamp(length, 1, 4)

        const data = [data0 & 0xff, data1 & 0xff, data2 & 0xff, data3 & 0xff]
        const packetLength = length + 3
        const sumBytes = [id, packetLength, CMD_WRITE, address]
        const packet = [0xff, 0xff, id, packetLength, CMD_WRITE, address]

        for (let i = 0; i < length; i++) {
            sumBytes.push(data[i])
            packet.push(data[i])
        }

        packet.push(checksum(sumBytes))
        writePacket(packet)
    }

    function writePacket(bytes: number[]): void {
        const buffer = pins.createBuffer(bytes.length)
        for (let i = 0; i < bytes.length; i++) {
            buffer.setNumber(NumberFormat.UInt8LE, i, bytes[i] & 0xff)
        }
        serial.writeBuffer(buffer)
    }

    function checksum(bytes: number[]): number {
        let sum = 0
        for (let i = 0; i < bytes.length; i++) {
            sum += bytes[i]
        }
        return (~sum) & 0xff
    }

    function receiveBytes(): void {
        const buffer = serial.readBuffer(0)
        for (let i = 0; i < buffer.length; i++) {
            receiveByte(buffer.getNumber(NumberFormat.UInt8LE, i))
        }
    }

    function receiveByte(value: number): void {
        value &= 0xff

        if (rxState == 0) {
            if (value == 0xff) {
                rxData.setNumber(NumberFormat.UInt8LE, 0, 0xff)
                rxState = 1
            }
        } else if (rxState == 1) {
            if (value == 0xff) {
                rxData.setNumber(NumberFormat.UInt8LE, 1, 0xff)
                rxState = 2
                rxIndex = 2
            } else {
                rxData.setNumber(NumberFormat.UInt8LE, 1, 0xff)
                rxData.setNumber(NumberFormat.UInt8LE, 2, value)
                rxState = 2
                rxIndex = 3
            }
        } else if (rxState == 2) {
            if (rxIndex >= rxData.length) {
                resetReceiver()
                return
            }

            rxData.setNumber(NumberFormat.UInt8LE, rxIndex, value)
            rxIndex++

            if (rxIndex >= 4) {
                const expectedLength = rxData.getNumber(NumberFormat.UInt8LE, 3) + 4
                if (expectedLength > rxData.length) {
                    resetReceiver()
                    return
                }

                if (rxIndex >= expectedLength) {
                    received = rxData.getNumber(NumberFormat.UInt8LE, 3) == 0x04
                    resetReceiver()
                }
            }
        }
    }

    function getReceivedPosition(): number {
        const id = rxData.getNumber(NumberFormat.UInt8LE, 2)
        const length = rxData.getNumber(NumberFormat.UInt8LE, 3)
        const status = rxData.getNumber(NumberFormat.UInt8LE, 4)
        const low = rxData.getNumber(NumberFormat.UInt8LE, 5)
        const high = rxData.getNumber(NumberFormat.UInt8LE, 6)
        const check = rxData.getNumber(NumberFormat.UInt8LE, 7)

        if (checksum([id, length, status, high, low]) == check) {
            return (high << 8) + low
        }

        return 0
    }

    function clearReceived(): void {
        received = false
        resetReceiver()
    }

    function resetReceiver(): void {
        rxIndex = 0
        rxState = 0
    }

    function clamp(value: number, min: number, max: number): number {
        if (value < min) return min
        if (value > max) return max
        return value
    }
}
