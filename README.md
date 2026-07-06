# pxt-feetech-servo

这是一个用于 micro:bit 的 MakeCode 扩展，用来控制 Feetech 串行总线舵机。

## 积木

- `Feetech 初始化 TX RX 波特率`：把 micro:bit 串口重定向到舵机总线。
- `Feetech 舵机 ID 移动到 用时`：控制指定舵机移动到目标位置。
- `Feetech 设置舵机当前 ID 为新 ID`：修改舵机 ID。使用广播 ID `254` 时，总线上只能连接一个舵机。
- `Feetech 请求位置 ID`：发送读取当前位置指令。
- `Feetech 读取位置 ID 超时(毫秒)`：请求并等待舵机当前位置。没有收到有效响应时返回 `0`。
- `Feetech 写入 ID 地址 数据 长度`：高级积木，用于直接向指定寄存器写入原始数据。

## 示例

```typescript
feetechServo.init(SerialPin.P14, SerialPin.P15, BaudRate.BaudRate115200)

basic.forever(function () {
    feetechServo.move(1, 1000, 1000)
    basic.pause(2000)
    feetechServo.move(1, 3000, 1000)
    basic.pause(2000)
})
```

## 接线说明

舵机总线默认使用 `115200` 波特率串口通信。请根据舵机驱动板要求，通过正确的电平转换和供电接口，把 micro:bit 的 TX 引脚连接到舵机总线输入端。不要直接用 micro:bit 给舵机供电。
