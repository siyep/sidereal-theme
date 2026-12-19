# 星汉巡天 · Sidereal 1.2.2

Adam 为 DStatus Theme SDK v1 设计的前台主题，ID 为 `sidereal`。从官方 CLI 的 React 脚手架创建，页面、图形和交互均在本工程实现。要求 DStatus Web ≥ 2.26.12.009。主题没有额外网络接口、字体 CDN 或遥测服务。

全原创星系观测主题：主页银河星尘沿旋臂流动呼吸（非整图旋转）、全页星辰闪烁+流星雨背景、每台节点一个真实星系（64 个真实天体池，名称+编号+距离，全局去重不重复，新节点自动分未用的）、深/浅自由切换。

![深色](screenshots/home-dark.png)

![浅色](screenshots/home-light.png)

## 直接下载使用

下载 [`sidereal-1.2.2.zip`](sidereal-1.2.2.zip)，在 DStatus 面板「主题管理」上传 zip 包即可安装。SHA-256（可选校验）：`0776e5ce99ae999c5a4c084528bbd14ef4b5064c4794744ef8182143176ec025`

后台配套见 `companion/`（壁纸+样式说明）。

## 预览与构建

仅将 `out/sidereal-1.2.2.zip` 交给面板的自制主题上传入口。先预览四页、权限、壁纸和实际数据，再由站长决定是否启用。源码压缩包与后台配套包不能作为主题上传。

使用 Node.js 24，在解压目录执行以下命令。浏览器体检需要本机 Chrome 或 Chromium，可设置 DSTATUS_CHROME_PATH。

```sh
npm ci --ignore-scripts
npm run build
npm run budget
npm run check
npm run check:browser
node scripts/preview.cjs
node scripts/preview.cjs --frames
npm run pack
```

`scripts/preview.cjs` 是本地故障注入测试，使用锁定的 dstatus 1.0.0 包内部沙盒函数，不随前台发布。需指定 DSTATUS_CHROME_PATH。

## 1.2.2 · 全页星幕

四页共用固定于视口的背景，指针穿透，前景保持原有层级。三组错相星辰和流星用合成动画，未新增逐帧脚本。关闭 meteors 可隐藏全页及顶部流星。节能或系统减少动态时保留静态星底，离屏、页面隐藏或静息时暂停。

本地帧差测试使用 1280×800 Chromium，临时隐藏前景，在间隔约 930 ms 的两次截图中统计任一 RGB 通道差值至少为 5 的像素。另分别隐藏星辰或流星验证两个动效，并检查节能、减少动态与离屏状态。Terser 仅在构建时使用。

## 读图

- 视场宽度随窗口变化，高 148 px。下行与上行速率决定流星频次。视场噪声在缩放与换色时才重新生成，目镜进入可见区才烘焙。全部图形来自 Canvas 2D、SVG 和 CSS，像素比最多 1.5。
- SD 编号采用主控节点清单的原始顺序。地区搜索、仅在线筛选和离线后置不重编号，主控重新编排清单会影响序号。天体池收录 64 座真实深空天体（28 旋涡、10 椭圆、14 星团、12 星云），通过 `ds.storage` 做节点级粘性持久化与全局去重：已有节点永不换名，新节点自动从剩余未用天体中确定性分配，首页与详情页严格一致。
- 首页「64 座星图出处」与详情页天体按钮可查图录。名称和编号参照 [OpenNGC](https://github.com/mattiaverga/OpenNGC/blob/master/database_files/NGC.csv)，形态、视长短轴、位置角和距离采用 [Stellarium DSO 3.23](https://github.com/Stellarium/stellarium/blob/master/nebulae/default/catalog.txt) 的星表事实数据。每张目镜采用「主体底片 + 形态活性层」双层一次烘焙 + GPU 错相合成：旋涡星系配旋臂亮结差速滑移与双瓣扫光，椭圆星系零旋转配暖金银晕潮汐呼吸（M87 含冰蓝喷流脉冲），星团零旋转配双相位十字星芒闪烁，星云零旋转配电离气幔涌动飘移与冷暖气浪起伏。
- 银河系采用分层合成：深空星幕 + 静态四旋臂主盘 + 旋臂明暗呼吸光层 + 顶部唯一 30fps 节流实时星流层（135 颗星尘沿对数螺线旋臂流动、6 团主旋臂呼吸光波、84 颗三层视差闪烁星辰）+ 置顶可见的吞吐量流星雨。结构参考 [Reid 等 2019](https://doi.org/10.3847/1538-4357/ab4a11)。离屏、切后台、45 秒静息、节能或减少动态模式下自动停止 RAF 与动画。
- CPU 为 16 段，内存和磁盘为 12 段。到期日来自 SDK 的 expiry，剩余 14、7、3 天内依次以金色、琥珀和红色强调。今日和逾期归入红色。
- 三网直接呈现 network.isps 的主控结果，保留缺测、无响应与线路信息，不自行计算运营商或求平均。悬停查看线路和丢包，节点网络质量页可查看三网走势。图表缺测留空。
- 默认深浅偏好读取 SDK 的 system、dark、light，自动档跟随面板。右上角叶片图标切换节能，再按恢复站点默认。15 秒无操作或切到后台时停止动效，首页节点及吞吐更新合并到最多 10 秒一次，交互时立即刷新。权限仓拒绝和错误不延迟。
- settings.schema.json 提供 eco、meteors、glass、plates 和 expiry 五项公开外观设置。节能模式保留静态星图，禁用动态流星、脉动和磨砂。系统要求减少动态时也会禁用动画。
- 详情、网络、服务共用 records.js。加载失败后提供重试，新尝试更换模块 URL，避免复用失败的模块缓存。

## 后台配套

见 companion/README.md。前台 SDK 没有写入管理后台的权限。独立样式仅用于管理员自行维护的后台定制入口。

## 许可

主题设计及自编代码 © Adam，MIT。依赖和 SDK 的版权与许可各自保留，见 THIRD-PARTY.txt 与官方 SDK 包。
