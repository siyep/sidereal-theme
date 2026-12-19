# Sidereal · 可选后台外观

本目录独立于前台 SDK 包，不会自动生效。仅在有权限且宿主支持自定义管理界面时使用。将 carbon.webp、ivory.webp 和 admin-companion.css 放在同一静态目录，或将 CSS 里的相对路径改为对应的自托管 URL。

将 data-sidereal-admin 属性放在管理外壳，深色使用同元素 data-color-mode="dark" 或 .dark。玻璃样式匹配 .card、.panel、.sidebar 或自选的 data-sidereal-glass 元素。若后台只有 CSS 编辑器，请将作用域改为实际后台根选择器再使用。模糊半径 12 px。先在预览环境核对实际选择器、文字对比度和资源权限。删除配套样式即可撤销。
