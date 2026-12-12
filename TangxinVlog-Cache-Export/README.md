# 糖心Vlog 缓存视频导出教程（雷电模拟器 + ADB）

把糖心Vlog 在雷电模拟器里缓存的视频导出到 Windows 电脑。换电脑、帮别人弄，照本文从头做即可；需要按自己电脑修改的地方都标了 **[改这里]**。

## 原理（一分钟看懂）

- 缓存的视频是完整 mp4，但存在应用**私有目录**，Windows 资源管理器看不到：
```text
/data/data/com.android.rwls.gqcvst/app_flutter/m3u8_task/*/*.mp4
```
- 私有目录只有应用自己和 ROOT 能读，所以必须：开雷电 ROOT → 用 ADB 的 `su` 把 mp4 复制到共享区 `/sdcard/Download/tangxin/` → `adb pull` 拉到电脑。
- 本目录的 `Export-TangxinCache.bat` 把这三步自动化，双击运行即可。

## 换电脑照着做的顺序（总清单）

1. 从 GitHub 下载本文件夹（见下节）。
2. 安装雷电模拟器 9，记住安装目录。
3. 拖入糖心Vlog APK 安装，登录，在应用内缓存好视频。
4. 开启 ADB 本地连接和 ROOT，各重启一次模拟器（不重启电脑）。
5. 用记事本改脚本开头三行：`ADB` 路径、`DEST` 导出目录、`PKG` 包名。
6. 双击脚本，看到 `Done` 后去 `%DEST%\tangxin\` 取文件。
7. 关回 ROOT。

## 获取本教程文件

在 GitHub 仓库页面点绿色 `Code` 按钮 → `Download ZIP`，解压后进入 `TangxinVlog-Cache-Export` 文件夹，里面就是 `README.md`（本教程）和 `Export-TangxinCache.bat`（导出脚本）。也可以单独点开某个文件，点右上角下载图标保存。把文件夹放到不会被系统还原的盘里。

## 准备

- Windows 10/11 电脑。
- 雷电模拟器 9（安卓 9 内核）。实测 BlueStacks 5 登录闪退，雷电正常，不要用 BlueStacks。
- 糖心Vlog APK 安装包（与手机同一个包即可）。
安装雷电：到雷电官网 `ldmnq.com` 下载雷电模拟器 9 安装包，安装时记住安装目录（后面改脚本要用），取消勾选附加软件。首次启动若提示 VT 虚拟化未开启，按提示进 BIOS 开启 Intel VT-x / AMD SVM 后再打开雷电。安装目录里应能找到 `adb.exe` 和 `dnplayer.exe`。

- 网吧电脑注意：关机还原的机器**不要重启/关机电脑**，本文所有重启都只是重启模拟器；导出文件放不会被还原的盘。

## 第一步：安装应用并调好显示

1. 打开雷电模拟器，等安卓桌面完全加载。
2. 把 APK 文件**拖进雷电窗口**安装（或右侧工具栏“安装APK”选文件）。
3. 设置 → 显示设置：手机版竖屏 `1080×1920`，DPI `320`（窗口太高就用 `720×1280` / DPI `240`）。不要用平板横屏分辨率，否则界面拉伸、底部 UI 被截。
4. 打开糖心Vlog，登录账号，在应用内把要导出的视频**缓存**好（“我的缓存”里能看到才算缓存完成）。

## 第二步：开启 ADB 本地连接

ADB 是电脑控制安卓的命令行工具，雷电自带 `adb.exe`，不用另装。

1. 雷电右侧齿轮 → 设置 → 其他设置。
2. “ADB调试”选**开启本地连接**。
3. 保存设置，按提示重启模拟器。

## 第三步：开启 ROOT

1. 雷电右侧齿轮 → 设置 → 其他设置。
2. “ROOT权限”选**开启**。
3. 保存设置，重启模拟器。
4. 导出完成后建议关回 ROOT（同一开关选关闭、重启模拟器），避免应用检测 ROOT；下次导出再临时开。

运行脚本时模拟器弹出“超级使用者授予了「殼層」”是正常现象，表示 ADB 的 Shell 进程拿到了 ROOT 权限。

## 第四步：按自己电脑修改脚本 [改这里]

用记事本打开 `Export-TangxinCache.bat`，只改开头三行：

| 变量 | 含义 | 作者网吧电脑的值 [改这里] | 一般家用电脑示例 |
|---|---|---|---|
| `ADB` | 雷电安装目录里 `adb.exe` 的完整路径 | `Z:\LDPlayer\LDPlayer9\adb.exe` | `C:\LDPlayer\LDPlayer9\adb.exe` |
| `DEST` | 视频导出到电脑的目录，文件落在 `%DEST%\tangxin\` | `Z:\download\2` | `D:\download` |
| `PKG` | 糖心Vlog 包名，一般不用改 | `com.android.rwls.gqcvst` | 同左 |

找不到雷电目录：桌面右键雷电快捷方式 → 打开文件所在位置，里面有 `adb.exe` 的就是。

包名验证（应用换版本后包名可能变）：在雷电目录打开 CMD，执行
```cmd
adb.exe connect 127.0.0.1:5555
adb.exe -s 127.0.0.1:5555 shell "pm list packages -3"
```
输出的 `package:` 后面就是包名。

端口说明：雷电第 1 个实例 ADB 端口 `5555`，第 2 个 `5557`，依次 +2。用其他实例时把脚本里所有 `5555` 换成对应端口 [改这里]。

### 改代码示例（照着套）

假设你的雷电装在 `D:\LDPlayer\LDPlayer9`，想把视频导出到 `E:\Videos`，脚本开头三行改成：

```bat
set ADB=D:\LDPlayer\LDPlayer9\adb.exe
set DEST=E:\Videos
set PKG=com.android.rwls.gqcvst
```

改完保存（记事本 `Ctrl+S`），文件会导出到 `E:\Videos\tangxin\`。路径里有空格不用加引号，脚本内部已处理。不要改其他行。

### 运行前检查表

- [ ] 雷电开着，糖心Vlog 已登录，视频已缓存完成
- [ ] ROOT 已开启，ADB 本地连接已开启（改完都重启过模拟器）
- [ ] 脚本三行已按自己电脑改好并保存
- [ ] 导出目录所在盘空间足够（单个视频约 1G）

## 第五步：运行脚本导出

1. 保持雷电开着、ROOT 开启、ADB 本地连接开启。
2. 双击 `Export-TangxinCache.bat`。
3. 窗口依次显示 5 步：连接 → 列出缓存 mp4 → 复制到共享区 → 拉取到电脑 → 列出结果。显示 `Done` 即完成。
4. 文件在 `%DEST%\tangxin\`，原文件名保留。用播放器打开验证时长完整。

以后每次缓存完新视频，重复本步双击即可。脚本每次复制前会先清空公开区中转文件夹 `/sdcard/Download/tangxin/`，所以应用里已删的缓存不会重复拉取；但应用里现存的缓存每次仍会重新复制和拉取，导出后建议在应用“我的缓存”里删掉，否则越跑越慢。公开区中转文件也可在模拟器文件管理器的 `Download/tangxin` 里手动查看或删除。

## 手动命令版（不用脚本时）

先说明：正常使用双击 `Export-TangxinCache.bat` 就是一次运行全部命令，不用逐行输入。下面手动版只是不用脚本时的备选。

手动版也不用逐行敲：先在雷电安装目录打开 CMD（在该文件夹地址栏输入 `cmd` 回车，确认当前目录是雷电目录，否则找不到 `adb.exe`），然后把下面 5 行**整段复制粘贴**到 CMD 按回车，会自动一条接一条运行（路径按自己电脑改）：

```cmd
adb.exe connect 127.0.0.1:5555
adb.exe -s 127.0.0.1:5555 shell su -c id
adb.exe -s 127.0.0.1:5555 shell "su -c 'ls -lh /data/data/com.android.rwls.gqcvst/app_flutter/m3u8_task/*/*.mp4'"
adb.exe -s 127.0.0.1:5555 shell "su -c 'rm -rf /sdcard/Download/tangxin; mkdir -p /sdcard/Download/tangxin; cp /data/data/com.android.rwls.gqcvst/app_flutter/m3u8_task/*/*.mp4 /sdcard/Download/tangxin/'"
adb.exe -s 127.0.0.1:5555 pull /sdcard/Download/tangxin "Z:\download\2"
```

要点：
- 每条命令带 `-s 127.0.0.1:5555` 指定设备。雷电同时以 `emulator-5554` 出现，不指定会报 `more than one device/emulator`。
- `pull` 目标路径引号内**不要带末尾反斜杠**，写 `"Z:\download\2"`，不要写 `"Z:\download\2\"`，否则报 `Invalid argument`。
- `su -c id` 输出含 `uid=0(root)` 才说明 ROOT 生效。

## 常见问题

| 现象 | 原因与处理 |
|---|---|
| 脚本第 1 步失败 | 雷电没开、ADB 本地连接没开、或端口不对（多开实例端口 +2） |
| `su: not found` / 权限拒绝 | ROOT 没开。设置 → 其他设置 → ROOT权限开启，重启模拟器 |
| 第 2 步列不出 mp4 | 应用里还没缓存完成，或包名变了（按上文验证包名），或新版改了缓存路径 |
| `more than one device/emulator` | 命令没带 `-s 127.0.0.1:5555` |
| `failed to create directory... Invalid argument` | `pull` 目标路径末尾多了反斜杠 |
| 雷电卡 30% 报“无效的COM接口” | 点弹窗“尝试修正”；仍不行则关闭雷电，把 `%USERPROFILE%\.LdVirtualBox` 重命名为 `.LdVirtualBox.bak` 后以管理员身份重开。不要卸载、不要删实例，缓存数据在虚拟磁盘里 |
| 登录闪退 | BlueStacks 已知问题，换雷电；雷电里先关 ROOT 再登录，导出时再开 |
| 作品列表比手机少 | 先鼠标按住左键上拖加载更多（滚轮不触发分页）；仍少再核对同一账号/会员、同一安装包与直连/代理 |

## 安全提醒

- APK 来自非官方渠道且页面会要求关闭恶意应用拦截，存在风险：不要用主力账号密码/支付信息，尽量在模拟器隔离环境使用。
- ROOT 开启期间应用与脚本都有最高权限，导出完关回。
- 本教程只导出自己账号缓存的内容。
