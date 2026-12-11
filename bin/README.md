# winshot

在 macOS 上截取指定应用当前在屏幕上的普通窗口。按应用截图时取面积最大的窗口。应用名（含本地化名）和 bundle ID 都按完整名称匹配，忽略大小写。

```sh
bin/winshot --list                      # 列出 ID、应用、可用标题和窗口尺寸
bin/winshot --list Finder               # 只列出访达窗口
bin/winshot Finder /tmp/finder.png      # 截取访达面积最大的窗口
bin/winshot com.apple.finder            # 保存到 $TMPDIR/winshot-<应用>-<时间>.png
bin/winshot --id 123 /tmp/window.png    # 用列表里的实际窗口 ID 替换 123
```

成功时打印 PNG 的绝对路径。列表尺寸以点为单位，PNG 尺寸以像素为单位。找不到窗口或缺少屏幕录制权限时，命令会报错并返回非零状态。截图只使用匹配的窗口 ID，保持前台应用和输入焦点。

首次运行和 Swift 源码更新后用系统的 `/usr/bin/swiftc` 编译到 `bin/.build/`，其余运行直接使用编译产物。
